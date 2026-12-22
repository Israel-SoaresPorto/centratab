/**
 * Função utilitária para analisar uma URL e garantir que seja segura (HTTP ou HTTPS).
 * Retorna a URL analisada se for válida, caso contrário retorna null.
 */
export function parseSafeHttpUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
