export type Result<T, E = string> =
  { ok: true; value: T } | { ok: false; error: E };

export type ResultWithCode<T, E = string> =
  { ok: true; value: T } | { ok: false; code: E };

/**
 * Verifica se o valor fornecido é um registro (um objeto com chaves de string e valores desconhecidos).
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Verifica se o valor fornecido é um dos valores permitidos em uma lista de strings.
 */
export function isOneOf<const T extends readonly string[]>(
  value: unknown,
  allowed: T,
): value is T[number] {
  return typeof value === "string" && allowed.includes(value);
}
