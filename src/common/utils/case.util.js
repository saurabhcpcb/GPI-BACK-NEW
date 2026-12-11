/**
 * Converts a camelCase string to snake_case.
 *   fName -> f_name, userRoleId -> user_role_id, createdAt -> created_at
 */
function toSnakeCase(key) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1_$2')
    .toLowerCase();
}
/**
 * Recursively converts all object keys to snake_case.
 * Arrays, nested objects are handled; Date / Buffer / primitives are kept as-is.
 */
function keysToSnakeCase(value) {
  if (Array.isArray(value)) {
    return value.map((v) => keysToSnakeCase(v));
  }
  if (
    value !== null &&
    typeof value === 'object' &&
    !(value instanceof Date) &&
    !Buffer.isBuffer(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[toSnakeCase(k)] = keysToSnakeCase(v);
    }
    return out;
  }
  return value;
}

module.exports = { toSnakeCase, keysToSnakeCase };
