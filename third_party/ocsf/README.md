# OCSF schema copy

This folder holds a reduced copy of the
[Open Cybersecurity Schema Framework](https://github.com/ocsf/ocsf-schema) (OCSF) schema.
Tests check events against it. The running server does not load it.

| | |
|---|---|
| Source | `https://github.com/ocsf/ocsf-schema` |
| Version | 1.10.0 (tag `1.10`) |
| Commit | `2d209039d9c476ab76e83fb58b6f99374d40a994` |
| Licence | Apache 2.0, in [LICENSE](./LICENSE). It covers this folder and `tools/src/ocsf/types.ts`, not the rest of the project. |

The attribution is in the project's [NOTICE](../../NOTICE).

## What was changed

`schema.json` is not an original OCSF file. It was made from the source like this:

- Only eight event classes are kept, with the objects and data types they use.
- Inheritance, profiles and dictionary defaults are already applied, so each class and
  object lists all its fields.
- The names (captions) of enumeration values, classes and categories are kept, in `names`
  beside `enum`. All other captions, and all descriptions, references and deprecation
  notes, are removed.
- The names of `type_uid` are put together by the build script, as OCSF defines them: the
  name of the class, `: `, and the name of the activity, such as `Authentication: Logon`.
- The `<name>_dt` fields that the `datetime` profile adds are written out.
- The values of `observable.type_id` are collected from the whole core schema. Those other
  than 0 and 99 have no name in the copy.
- The Windows, Linux and macOS extensions are left out. An event that uses one of their
  fields is refused as having an unknown field.

## Rebuild it

Do not edit `schema.json` or `tools/src/ocsf/types.ts` by hand. One command writes both.
Run this from the root of this repository. The clone needs a network connection; the
rebuild does not.

```bash
git clone https://github.com/ocsf/ocsf-schema.git ../ocsf-schema
git -C ../ocsf-schema checkout 2d209039d9c476ab76e83fb58b6f99374d40a994
npm run ocsf:update -- ../ocsf-schema
```

A rebuild from the same commit gives the same files.

## Move to a new OCSF version

1. Change `OCSF_VERSION` in `tools/src/ocsf/version.ts`.
2. Check out the matching commit of the OCSF source, and run the command above.
3. Read the differences with `git diff`, and fix what `npm run build` and `npm test` report.
4. Update the version and the commit in this file, in `NOTICE` and in
   `docs/ocsf-aws-mapping.md`.
