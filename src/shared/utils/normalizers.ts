/**
 * Normaliza uma string, removendo espaços em branco no início e no fim.
 * Retorna `null` se a string for vazia após a normalização.
 */
export function normalizeNonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}
