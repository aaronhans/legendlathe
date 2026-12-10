/**
 * A value held against a JSON Schema: only the few keywords our own schema uses (type, required,
 * properties, items, enum, const, minimum, maxLength, $ref into $defs). Pure: the schema is handed in.
 */

/**
 * What is wrong with a value by the schema. Keys the schema does not name pass.
 * @param {unknown} value @param {any} rule @param {any} schema the whole schema, for $ref @param {string} [at]
 * @returns {string[]}
 */
export function wrong(value, rule, schema, at = '$') {
  if (rule.$ref) return wrong(value, schema.$defs[rule.$ref.split('/').pop()], schema, at);
  if ('const' in rule) return value === rule.const ? [] : [`${at} is not ${rule.const}`];
  if (rule.enum) return rule.enum.includes(value) ? [] : [`${at}: ${value} is not one of ${rule.enum}`];
  const type = value === null ? 'null' : Array.isArray(value) ? 'array' : Number.isInteger(value) ? 'integer' : typeof value;
  if (rule.type && rule.type !== type) return [`${at} is ${type}, not ${rule.type}`];
  if ('minimum' in rule && /** @type {number} */ (value) < rule.minimum) return [`${at} is less than ${rule.minimum}`];
  if ('maxLength' in rule && /** @type {string} */ (value).length > rule.maxLength) return [`${at} is longer than ${rule.maxLength}`];
  if (type === 'array') return /** @type {unknown[]} */ (value).flatMap((item, i) => wrong(item, rule.items ?? {}, schema, `${at}[${i}]`));
  if (type !== 'object') return [];
  return [
    ...(rule.required ?? []).filter((/** @type {string} */ key) => !Object.hasOwn(/** @type {object} */ (value), key)).map((/** @type {string} */ key) => `${at}.${key} is missing`),
    ...Object.entries(rule.properties ?? {}).flatMap(([key, sub]) => (Object.hasOwn(/** @type {object} */ (value), key) ? wrong(/** @type {any} */ (value)[key], sub, schema, `${at}.${key}`) : [])),
  ];
}

/** The most of each thing that is kept: a string's letters (a description's apart), a list's items, the entries of an object the schema does not spell out. */
export const MOST = { text: 200, description: 10_000, items: 200, entries: 60 };

/**
 * A copy holding only what the schema names: a key it does not name is left behind, a string is cut to
 * length, a list to its most. Where the schema says only "an object", what is kept is its plain values.
 * For a value already found to have nothing wrong by `wrong`.
 * @param {any} value @param {any} rule @param {any} schema @param {string} [key] the key the value is under
 * @returns {any}
 */
export function only(value, rule, schema, key = '') {
  if (rule.$ref) return only(value, schema.$defs[rule.$ref.split('/').pop()], schema, key);
  if (typeof value === 'string') return value.slice(0, rule.maxLength ?? (key === 'description' ? MOST.description : MOST.text));
  if (Array.isArray(value)) return value.slice(0, MOST.items).map((item) => only(item, rule.items ?? {}, schema, key));
  if (typeof value !== 'object' || value === null) return value;
  if (rule.properties) return Object.fromEntries(Object.keys(rule.properties).filter((k) => Object.hasOwn(value, k)).map((k) => [k, only(value[k], rule.properties[k], schema, k)]));
  return Object.fromEntries(Object.entries(value).filter(([k, v]) => k.length <= MOST.entries && (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean'))
    .slice(0, MOST.entries).map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 600) : v]));
}
