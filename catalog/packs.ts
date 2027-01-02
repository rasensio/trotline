/**
 * The mapping packs that are loaded, by file name in catalog/packs/. A new pack needs one line here.
 * When its events have no service before them, it also needs an entry in `SERVICES` in load.ts.
 */
export const PACKS: string[] = [
  "aws.json",
  "okta.json",
];
