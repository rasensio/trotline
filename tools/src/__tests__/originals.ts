/** Looks up the originals of returned events, for tests that compare an event with its record. */

import type { Client } from "@modelcontextprotocol/sdk/client/index.js";
import type { EvidenceBackend } from "../types.js";
import type { Json } from "./aws-convert.js";

/** Adds to each event of an answer, as `record`, the record that `get_original` returns for it. */
export async function withRecords(client: Client, answer: Json): Promise<Json> {
  for (const event of [answer.events, answer.findings, answer.records].flatMap((list) => list ?? []) as Json[]) {
    if (!event.original) continue;
    const { content } = await client.callTool({ name: "get_original", arguments: { id: event.original.id } });
    event.record = JSON.parse(JSON.parse((content as { text: string }[])[0].text).original);
  }
  return answer;
}

/** The records behind these events, in their order. */
export async function recordsOf(backend: EvidenceBackend, events: { original: { id: string } }[]): Promise<Json[]> {
  return Promise.all(events.map(async ({ original }) => JSON.parse((await backend.getOriginal(original.id))!.original) as Json));
}
