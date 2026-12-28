/**
 * Local-bundle evidence backend.
 *
 * Reads an evidence bundle (the bundled sample, or logs you export yourself) and
 * answers investigation queries entirely offline. It requires no AWS
 * credentials and makes no network calls.
 *
 * Expected bundle layout (paths relative to the bundle root):
 *   cloudtrail-mgmt.jsonl    one CloudTrail management event per line
 *   cloudtrail-data.jsonl    one CloudTrail data event per line       (optional)
 *   findings.json            array of GuardDuty-style findings          (optional)
 *   account-state.json       resource/identity snapshot                 (optional)
 *   dns-queries.jsonl        Route 53 Resolver query-log records        (optional)
 *   flow-logs.jsonl          VPC Flow Log records                       (optional)
 *   s3-access.jsonl          S3 server access log records               (optional)
 *
 * JSONL records are the raw JSON that AWS writes. Every record becomes an OCSF event, and
 * filters, groups and order read the events. Answers are written back in the AWS shape.
 */

import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import type {
  AggregationBucket,
  AggregationMode,
  CloudTrailEvent,
  DnsQuery,
  EventQuery,
  EvidenceBackend,
  FlowLog,
  LogQuery,
  ResourceRecord,
  S3AccessLog,
  SecurityFinding,
} from "../types.js";
import { resolveWindow, inWindow, type TimeWindow } from "../time-window.js";
import { CLOUDTRAIL, loadLines, type LoadedRecord } from "./aws-records.js";
import { toCloudTrailEvent } from "./aws-shape.js";
import {
  accountOf,
  callerOf,
  errorCodeOf,
  operationOf,
  readOnlyOf,
  regionOf,
  serviceOf,
  sourceAddressOf,
  userAgentOf,
} from "./event-values.js";

function matches(r: LoadedRecord, q: EventQuery, w: TimeWindow): boolean {
  if (!inWindow(r.time, w)) return false;
  if (q.eventName && operationOf(r) !== q.eventName) return false;
  if (q.eventSource && serviceOf(r) !== q.eventSource) return false;
  if (q.region && regionOf(r) !== q.region) return false;
  if (q.sourceIP && sourceAddressOf(r) !== q.sourceIP) return false;
  if (q.principal && !callerOf(r).toLowerCase().includes(q.principal.toLowerCase())) return false;
  // An event that does not say whether it only reads is kept for both values.
  if (q.mutatingOnly === true && readOnlyOf(r) === true) return false;
  if (q.mutatingOnly === false && readOnlyOf(r) === false) return false;
  if (q.errorsOnly === true && !errorCodeOf(r)) return false;
  if (q.contains) {
    const hay = `${operationOf(r)} ${callerOf(r)} ${userAgentOf(r)} ${sourceAddressOf(r)}`.toLowerCase();
    if (!hay.includes(q.contains.toLowerCase())) return false;
  }
  return true;
}

const GROUP_KEYS: Record<AggregationMode, (r: LoadedRecord) => string> = {
  eventName: operationOf,
  principal: callerOf,
  sourceIP: sourceAddressOf,
  region: regionOf,
  eventSource: serviceOf,
};

export class LocalBundleBackend implements EvidenceBackend {
  readonly name: string;
  private events: LoadedRecord[] | null = null;
  private findings: SecurityFinding[] | null = null;
  private state: Record<string, unknown> | null = null;

  constructor(private readonly bundleRoot: string) {
    this.name = `local-bundle:${bundleRoot}`;
  }

  private loadEvents(): LoadedRecord[] {
    this.events ??= ["cloudtrail-mgmt.jsonl", "cloudtrail-data.jsonl"]
      .flatMap((file) => loadLines(join(this.bundleRoot, file), CLOUDTRAIL))
      // By the text of the time, so that the order stays the same for times with an offset.
      .sort((a, b) => a.timeText.localeCompare(b.timeText));
    return this.events;
  }

  /** The most common account across the bundle's events, or "unknown". */
  async account(): Promise<string> {
    const counts = new Map<string, number>();
    for (const e of this.loadEvents()) {
      const a = accountOf(e);
      if (a) counts.set(a, (counts.get(a) ?? 0) + 1);
    }
    let best = "unknown";
    let max = 0;
    for (const [a, n] of counts) if (n > max) [best, max] = [a, n];
    return best;
  }

  async searchEvents(query: EventQuery): Promise<CloudTrailEvent[]> {
    const w = resolveWindow(query);
    const all = this.loadEvents().filter((e) => matches(e, query, w));
    const limit = query.limit ?? 100;
    return all.slice(0, limit).map(toCloudTrailEvent);
  }

  async aggregateEvents(
    mode: AggregationMode,
    query: EventQuery,
  ): Promise<AggregationBucket[]> {
    const w = resolveWindow(query);
    const filtered = this.loadEvents().filter((e) => matches(e, query, w));
    const counts = new Map<string, number>();
    for (const e of filtered) {
      const key = GROUP_KEYS[mode](e);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count);
  }

  async listFindings(region?: string): Promise<SecurityFinding[]> {
    if (this.findings === null) {
      const p = join(this.bundleRoot, "findings.json");
      const raw = existsSync(p) ? (JSON.parse(readFileSync(p, "utf-8")) as unknown[]) : [];
      this.findings = raw.map(normalizeFinding);
    }
    return region ? this.findings.filter((f) => f.region === region) : this.findings;
  }

  private loadState(): Record<string, unknown> {
    if (this.state) return this.state;
    const p = join(this.bundleRoot, "account-state.json");
    this.state = existsSync(p)
      ? (JSON.parse(readFileSync(p, "utf-8")) as Record<string, unknown>)
      : {};
    return this.state;
  }

  async queryState(
    kind: string,
    selector?: string,
    _region?: string,
  ): Promise<ResourceRecord[]> {
    const state = this.loadState();
    // account-state.json is expected to be keyed by resource family, each an
    // array of { id, region?, attributes... } or a plain object map.
    const raw = state[kind];
    if (!raw) return [];
    const list: ResourceRecord[] = [];
    const items = Array.isArray(raw) ? raw : Object.entries(raw).map(([id, v]) => ({ id, ...(v as object) }));
    for (const item of items as Record<string, unknown>[]) {
      const id = String(item.id ?? item.name ?? "");
      if (selector && id !== selector) continue;
      list.push({
        kind,
        id,
        region: (item.region as string) ?? null,
        attributes: item,
      });
    }
    return list;
  }

  private dns: DnsQuery[] | null = null;
  private flows: FlowLog[] | null = null;
  private s3access: S3AccessLog[] | null = null;

  async searchDnsQueries(query: LogQuery): Promise<DnsQuery[]> {
    if (this.dns === null) {
      this.dns = readJsonlRaw(join(this.bundleRoot, "dns-queries.jsonl")).map(normalizeDns);
    }
    const w = resolveWindow(query);
    const out = this.dns.filter(
      (d) =>
        inWindow(d.queryTimestamp, w) &&
        (!query.sourceIP || d.srcAddr === query.sourceIP || d.srcInstance === query.sourceIP) &&
        (!query.contains || d.queryName.toLowerCase().includes(query.contains.toLowerCase())),
    );
    return out.slice(0, query.limit ?? 100);
  }

  async searchFlowLogs(query: LogQuery): Promise<FlowLog[]> {
    if (this.flows === null) {
      this.flows = readJsonlRaw(join(this.bundleRoot, "flow-logs.jsonl")).map(normalizeFlow);
    }
    const w = resolveWindow(query);
    const needle = query.contains?.toLowerCase();
    const out = this.flows.filter(
      (f) =>
        inWindow(f.start, w) &&
        (!query.sourceIP || f.srcAddr === query.sourceIP || f.dstAddr === query.sourceIP) &&
        (!query.action || f.action.toUpperCase() === query.action.toUpperCase()) &&
        (!needle || `${f.srcAddr} ${f.dstAddr} ${f.dstPort}`.toLowerCase().includes(needle)),
    );
    return out.slice(0, query.limit ?? 100);
  }

  async searchS3AccessLogs(query: LogQuery): Promise<S3AccessLog[]> {
    if (this.s3access === null) {
      this.s3access = readJsonlRaw(join(this.bundleRoot, "s3-access.jsonl")).map(normalizeS3Access);
    }
    const w = resolveWindow(query);
    const needle = query.contains?.toLowerCase();
    const out = this.s3access.filter(
      (s) =>
        inWindow(s.time, w) &&
        (!query.sourceIP || s.remoteIp === query.sourceIP) &&
        (!query.errorsOnly || (!!s.errorCode && s.errorCode !== "-")) &&
        (!needle || `${s.bucket} ${s.key} ${s.operation}`.toLowerCase().includes(needle)),
    );
    return out.slice(0, query.limit ?? 100);
  }
}

/** Read a JSONL file into raw objects (skips blank/malformed lines). */
function readJsonlRaw(path: string): Record<string, unknown>[] {
  if (!existsSync(path)) return [];
  const out: Record<string, unknown>[] = [];
  for (const line of readFileSync(path, "utf-8").split("\n")) {
    const t = line.trim();
    if (!t) continue;
    try {
      out.push(JSON.parse(t) as Record<string, unknown>);
    } catch {
      // skip malformed lines
    }
  }
  return out;
}

/** Normalize a finding: accept both the normalized shape and raw GuardDuty JSON. */
function normalizeFinding(r: unknown): SecurityFinding {
  const f = r as Record<string, unknown>;
  const res = (f.Resource as Record<string, unknown>) ?? {};
  return {
    id: String(f.id ?? f.Id ?? ""),
    type: String(f.type ?? f.Type ?? ""),
    severity: Number(f.severity ?? f.Severity ?? 0),
    title: String(f.title ?? f.Title ?? ""),
    description: String(f.description ?? f.Description ?? ""),
    region: String(f.region ?? f.Region ?? ""),
    resource: (f.resource as string) ?? (res.ResourceType as string) ?? null,
    createdAt: (f.createdAt as string) ?? (f.CreatedAt as string) ?? null,
    raw: f,
  };
}

function normalizeDns(r: Record<string, unknown>): DnsQuery {
  const srcids = (r.srcids as Record<string, unknown>) ?? {};
  return {
    queryTimestamp: String(r.query_timestamp ?? ""),
    queryName: String(r.query_name ?? "").replace(/\.$/, ""),
    queryType: String(r.query_type ?? ""),
    rcode: String(r.rcode ?? ""),
    srcAddr: String(r.srcaddr ?? ""),
    srcInstance: (srcids.instance as string) ?? null,
    region: String(r.region ?? ""),
    raw: r,
  };
}

function toIso(epochSeconds: unknown): string {
  const n = Number(epochSeconds);
  return Number.isFinite(n) ? new Date(n * 1000).toISOString() : String(epochSeconds ?? "");
}

function normalizeFlow(r: Record<string, unknown>): FlowLog {
  const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : null);
  return {
    start: toIso(r.start),
    end: toIso(r.end),
    interfaceId: String(r["interface-id"] ?? ""),
    srcAddr: String(r.srcaddr ?? ""),
    dstAddr: String(r.dstaddr ?? ""),
    srcPort: num(r.srcport),
    dstPort: num(r.dstport),
    protocol: String(r.protocol ?? ""),
    packets: num(r.packets),
    bytes: num(r.bytes),
    action: String(r.action ?? ""),
    logStatus: String(r["log-status"] ?? ""),
    raw: r,
  };
}

/** Parse S3 access-log time "[28/Aug/2026:16:11:22 +0000]" to ISO 8601. */
function s3TimeToIso(t: string): string {
  const m = /\[(\d{2})\/(\w{3})\/(\d{4}):(\d{2}):(\d{2}):(\d{2})\s/.exec(t ?? "");
  if (!m) return t ?? "";
  const months: Record<string, string> = {
    Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06",
    Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12",
  };
  const mm = months[m[2]] ?? "01";
  return `${m[3]}-${mm}-${m[1]}T${m[4]}:${m[5]}:${m[6]}Z`;
}

function normalizeS3Access(r: Record<string, unknown>): S3AccessLog {
  const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : null);
  const err = String(r.error_code ?? "");
  return {
    time: s3TimeToIso(String(r.time ?? "")),
    bucket: String(r.bucket ?? "").replace(/-$/, ""),
    remoteIp: String(r.remote_ip ?? ""),
    requester: String(r.requester ?? ""),
    operation: String(r.operation ?? ""),
    key: String(r.key ?? ""),
    httpStatus: String(r.http_status ?? ""),
    errorCode: err && err !== "-" ? err : null,
    bytesSent: num(r.bytes_sent),
    userAgent: String(r.user_agent ?? ""),
    raw: r,
  };
}
