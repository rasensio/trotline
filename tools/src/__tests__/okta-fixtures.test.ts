import { describe, expect, it } from "vitest";
import { BlockList, isIP } from "node:net";
import { EVENT_TYPES } from "../okta/event-types.js";
import { read } from "./imports.js";

const FOLDER = "tools/src/__tests__/fixtures/okta-system-log";
const events = read(`${FOLDER}/events.jsonl`);
const unusable = read(`${FOLDER}/unusable.jsonl`);
const lines = (text: string) => text.trimEnd().split("\n");

/** The one invented event type, which the normalizer must report as unknown. */
const UNKNOWN_TYPE = "example.unknown.event";
const TYPES = [...EVENT_TYPES.keys()].sort();

const documentation = new BlockList();
documentation.addSubnet("192.0.2.0", 24);
documentation.addSubnet("198.51.100.0", 24);
documentation.addSubnet("203.0.113.0", 24);
documentation.addSubnet("2001:db8::", 32, "ipv6");

// These read the text and not the parsed records, so that broken lines are checked too.

const addresses = (text: string) => text.split(/[^0-9a-fA-F:.]+/).filter((part) => isIP(part));
const realAddresses = (text: string) =>
  addresses(text).filter((ip) => !documentation.check(ip, isIP(ip) === 6 ? "ipv6" : "ipv4"));

/** Anything written like a domain, except event types, which have dots too. */
const domains = (text: string) =>
  text.replace(/"(?:eventType|legacyEventType)":"[^"]*"/g, "").match(/[a-z0-9_-]+(?:\.[a-z0-9_-]+)*\.[a-z][a-z0-9-]*[a-z]\b/gi) ?? [];
const realDomains = (text: string) => domains(text).filter((domain) => !/^(?:.+\.)?example\.(?:com|net|org)$/i.test(domain));

/** The ID of a token, which is no secret. `realIds` checks that it is invented. */
const TOKEN_ID = "requestApiTokenId";
const secretFields = (text: string) =>
  [...text.matchAll(/"([^"]+)"\s*:/g)]
    .map(([, name]) => name)
    .filter((name) => name !== TOKEN_ID && /passw|passc|passphrase|pwd|token|secret|key|cookie|jwt|credentials?$/i.test(name));

const realIds = (text: string) =>
  [...text.matchAll(/"(?:id|uuid|externalSessionId|requestApiTokenId)":"([^"]*)"/g)].map(([, id]) => id).filter((id) => !id.startsWith("example-"));

describe("the Okta fixtures", () => {
  it("cover every event type, with a failed and a successful sign-in (20261227-normalizer-interface/AC-9, 20261227-okta-source/AC-19)", () => {
    const records = lines(events).map((line) => JSON.parse(line));
    expect([...new Set(records.map(({ eventType }) => eventType))].sort()).toEqual(TYPES);
    const signIns = records.filter(({ eventType }) => eventType === "user.session.start");
    const results = signIns.map(({ outcome }) => outcome.result);
    expect(results).toContain("SUCCESS");
    expect(results).toContain("FAILURE");
  });

  it("hold the records that the normalizer must not convert (20261227-normalizer-interface/AC-14)", () => {
    const [broken, list, unknown, badTime, ...rest] = lines(unusable);
    expect(rest).toEqual([]);
    expect(() => JSON.parse(broken)).toThrow();
    expect(JSON.parse(list)).toBeInstanceOf(Array);
    expect(JSON.parse(unknown).eventType).toBe(UNKNOWN_TYPE);
    expect(TYPES).toContain(JSON.parse(badTime).eventType);
    expect(Date.parse(JSON.parse(badTime).published)).toBeNaN();
  });

  it.each([
    ["events.jsonl", events],
    ["unusable.jsonl", unusable],
  ])("hold only fictional identifiers and no secret in %s (20261227-normalizer-interface/AC-10, 20261227-okta-source/AC-19)", (_name, text) => {
    // Guards against passing because nothing was found.
    expect(addresses(text)).not.toEqual([]);
    expect(domains(text)).not.toEqual([]);
    expect(realAddresses(text)).toEqual([]);
    expect(realDomains(text)).toEqual([]);
    expect(realIds(text)).toEqual([]);
    expect(secretFields(text)).toEqual([]);
    for (const [, type] of text.matchAll(/"eventType":"([^"]*)"/g)) expect([...TYPES, UNKNOWN_TYPE]).toContain(type);
  });
});

describe("the checks of the fixtures", () => {
  it.each(['"8.8.8.8"', "from 10.0.0.1 to", '"2606:4700::1111"', "192.0.3.1"])("refuse the address in %s", (text) => {
    expect(realAddresses(text)).toHaveLength(1);
  });

  it.each(['"alex@contoso.com"', "https://dev-1.okta.com/app", '"example.com.contoso.io"', '"notexample.com"'])(
    "refuse the domain in %s",
    (text) => {
      expect(realDomains(text)).toHaveLength(1);
    },
  );

  it.each(["password", "sessionToken", "apiKey", "client_secret", "credential"])("refuse the field %s", (name) => {
    expect(secretFields(`{"${name}":"x"}`)).toEqual([name]);
  });

  it("refuse an ID that does not look invented", () => {
    expect(realIds('{"id":"00u1abcd"}')).toEqual(["00u1abcd"]);
    expect(realIds('{"requestApiTokenId":"00T1abcd"}')).toEqual(["00T1abcd"]);
  });

  it("accept times, versions and reserved domains", () => {
    const text = '{"at":"2026-01-15T10:00:00.000Z","agent":"example-browser/1.0","mail":"alex@mail.example.com"}';
    expect([realAddresses(text), realDomains(text), secretFields(text)]).toEqual([[], [], []]);
  });
});
