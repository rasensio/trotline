# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and checked its statements about today in the code.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. All three sample bundles must load unchanged — all-sample-bundles

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "Both bundles under `evidence/` still load without a manifest."
**Decided:** the criterion covers `northgate-incident` too, which was added after the item was written.
**Type:** interpretation
**Why:** the item's success says "today's bundles load unchanged". To switch, name only two bundles in AC-23.

## 3. The manifest gives a scope only to records that name none — manifest-scope-fills-gaps

**Source:** `roadmap-item.md`, acceptance criterion 1; `.aidlc/specs/evidence-access.md`, "Report the scope of every piece of evidence"
**Instruction:** "A documented manifest names each file, its source and its scope."
**Decided:** the scope in the manifest is used when a record names none. The scope of a record always wins. `list_sources` names the files whose scope the manifest states. This changes the current rule that such a record is unknown, so the spec delta modifies it.
**Type:** interpretation
**Why:** a scope in the manifest without an effect would be useless, and the normalizer interface already defines this order. The manifest cannot say what belongs to the case, so `SEC_SCOPES` still decides. To switch, drop AC-8 and AC-10 and only show the stated scope.

## 4. A wrong manifest stops the start, a missing file does not — wrong-manifest-stops

**Source:** `roadmap-item.md`, acceptance criterion 4
**Instruction:** "A manifest cannot name a file outside its bundle folder, and a missing file is reported as a gap."
**Decided:** a path outside the folder, or any other mistake in the manifest, stops the start with a message. A missing file is a gap in `list_sources`, and the rest loads.
**Type:** interpretation
**Why:** a wrong `SEC_SCOPES` entry already stops the start. Falling back to the fixed names would load other evidence than the person described. To switch, report the wrong entry as a failed source.

## 5. A known file that the manifest leaves out is reported — unlisted-file-reported

**Source:** a situation that no listed stop covers; `roadmap-item.md`, "What success looks like"
**Instruction:** "A mixed bundle loads from its manifest"
**Decided:** only listed files load. A file with one of today's fixed names that is there and not listed is named in `list_sources`.
**Type:** interpretation
**Why:** adding a manifest to an AWS bundle could otherwise drop a log without a word. Only the fixed names are checked, so no file name from outside gets into an answer this way. To switch, drop AC-7.

## 6. One event of another version refuses the whole file — other-version-refuses-file

**Source:** `roadmap-item.md`, acceptance criterion 3 and `## Decisions`
**Instruction:** "refuse them with a clear message at first; convert one when someone needs it"
**Decided:** the file is refused as a whole when any event states another version than 1.10.0, also a newer one. An event that states no version is counted as not parsed, and does not refuse the file.
**Type:** interpretation
**Why:** loading a part of a file would look complete, and a newer version is just as unknown to the code as an older one. To switch, count such events in place of refusing the file, in AC-14.

## 7. Names and forms of the files — manifest-and-ocsf-form

**Source:** `roadmap-item.md`, acceptance criteria 1 and 3
**Instruction:** "A documented manifest names each file, its source and its scope."
**Decided:** the manifest is `bundle-manifest.json`, in JSON. Its source names are those of `SEC_ACCEPT_UNKNOWN_SCOPE`, plus `ocsf`. An OCSF file has one event per line.
**Type:** interpretation
**Why:** JSON needs no new package. A plain `manifest.json` could already be in someone's folder and would then stop a bundle that works today. One event per line is how every log in a bundle is stored. To switch, change the name in AC-1 or allow a JSON list in AC-12.
