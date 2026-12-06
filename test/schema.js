/**
 * What is wrong with a value by a JSON Schema: only the few keywords our schema uses
 * (type, required, properties, items, enum, const, $ref into $defs). Unknown keys pass.
 * @param {unknown} value @param {any} rule @param {any} schema the whole schema, for $ref @param {string} [at]
 * @returns {string[]}
 */
export function wrong(value, rule, schema, at = '$') {
  if (rule.$ref) return wrong(value, schema.$defs[rule.$ref.split('/').pop()], schema, at);
  if ('const' in rule) return value === rule.const ? [] : [`${at} is not ${rule.const}`];
  if (rule.enum) return rule.enum.includes(value) ? [] : [`${at}: ${value} is not one of ${rule.enum}`];
  const type = Array.isArray(value) ? 'array' : Number.isInteger(value) ? 'integer' : typeof value;
  if (rule.type && rule.type !== type) return [`${at} is ${type}, not ${rule.type}`];
  if (type === 'array') return /** @type {unknown[]} */ (value).flatMap((item, i) => wrong(item, rule.items ?? {}, schema, `${at}[${i}]`));
  if (type !== 'object' || value === null) return [];
  return [
    ...(rule.required ?? []).filter((/** @type {string} */ key) => !(key in /** @type {object} */ (value))).map((/** @type {string} */ key) => `${at}.${key} is missing`),
    ...Object.entries(rule.properties ?? {}).flatMap(([key, sub]) => (key in /** @type {object} */ (value) ? wrong(/** @type {any} */ (value)[key], sub, schema, `${at}.${key}`) : [])),
  ];
}
