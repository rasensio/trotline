/** Lists what the numbers in an event mean, from the OCSF schema copy. Only tests use this. */

import type { OcsfEvent } from "../../ocsf/types.js";
import type { OcsfSchema, Shape } from "./build-schema.js";
import { storedSchema } from "./validate.js";

/** Stands where the schema copy has no name. No official name looks like this. */
export const NO_NAME = "(no name in the schema copy)";

/** Look up by own name only, so that "constructor" is not found on every object. */
function own<T>(record: Record<string, T> | undefined, name: string): T | undefined {
  return record && Object.hasOwn(record, name) ? record[name] : undefined;
}

/**
 * The official name of each number in an event that has a list of allowed values, by path:
 * { "activity_id": "Logon", "auth_factors[0].factor_type_id": "OTP" }.
 * Leaves out category_uid and type_uid, which follow from the class and the activity, and
 * fields that the schema does not know, which the validator reports.
 */
export function namesIn(event: OcsfEvent, schema: OcsfSchema = storedSchema()): Record<string, string> {
  const eventClass = own(schema.classes, String(event.class_uid));
  if (!eventClass) return { class_uid: NO_NAME };
  const found: Record<string, string> = {};

  function visit(value: object, shape: Shape, path: string): void {
    for (const [name, content] of Object.entries(value)) {
      const attribute = own(shape.attributes, name);
      const at = path ? `${path}.${name}` : name;
      if (!attribute || at === "category_uid" || at === "type_uid") continue;
      const inner = own(schema.objects, attribute.type);
      const items: [string, unknown][] = Array.isArray(content)
        ? content.map((item, i) => [`${at}[${i}]`, item])
        : [[at, content]];
      for (const [itemPath, item] of items) {
        if (attribute.enum && typeof item === "number") found[itemPath] = own(attribute.names, String(item)) ?? NO_NAME;
        else if (inner && typeof item === "object" && item !== null) visit(item, inner, itemPath);
      }
    }
  }

  visit(event, eventClass, "");
  return found;
}
