import type { ResultWithCode } from "./types";

const HTTP_PROTOCOL_REGEX = /^https?:\/\//i;
const EXPLICIT_SCHEME_REGEX = /^[a-zA-Z][a-zA-Z\d+\-.]*:/i;
const HOST_WITH_PORT_REGEX =
  /^(?:localhost|(?:[a-zA-Z\d-]+\.)+(?:[a-zA-Z]{2,}|xn--[a-zA-Z\d-]+)):\d{1,5}(?:[/?#].*)?$/i;
const IPV4_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const DOMAIN_LABEL_REGEX = /^[a-zA-Z\d](?:[a-zA-Z\d-]*[a-zA-Z\d])?$/;
const TLD_REGEX = /^(?:[a-zA-Z]{2,}|xn--[a-zA-Z\d-]+)$/i;

export type HttpUrlErrorCode =
  "empty" | "whitespace" | "unsupported_protocol" | "invalid_url";

export type HttpUrlValidationResult = ResultWithCode<string, HttpUrlErrorCode>;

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

/**
 * Verifica se o hostname fornecido é um endereço IPv4 válido.
 */
export function isValidIpv4(hostname: string): boolean {
  const match = IPV4_REGEX.exec(hostname);
  if (!match) return false;

  return match.slice(1).every((octet) => {
    const num = Number(octet);
    return Number.isInteger(num) && num >= 0 && num <= 255;
  });
}

/**
 * Verifica se o hostname fornecido é um endereço IPv6 válido entre colchetes.
 */
function isValidBracketedIpv6(hostname: string): boolean {
  if (
    !hostname.startsWith("[") ||
    !hostname.endsWith("]") ||
    hostname.length <= 2 ||
    /[\s/?#@]/.test(hostname)
  ) {
    return false;
  }

  try {
    return new URL(`http://${hostname}`).hostname.startsWith("[");
  } catch {
    return false;
  }
}

/**
 * Verifica se o hostname fornecido é válido de acordo com as regras de nomes de domínio.
 * Aceita domínios, endereços IPv4 e endereços IPv6 entre colchetes.
 */
export function isValidHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (!lower) return false;
  if (lower === "localhost") return true;
  if (lower.startsWith("[") || lower.endsWith("]")) {
    return isValidBracketedIpv6(lower);
  }
  if (IPV4_REGEX.test(lower)) {
    return isValidIpv4(lower);
  }

  if (lower.startsWith(".") || lower.endsWith(".") || !lower.includes(".")) {
    return false;
  }

  const labels = lower.split(".");
  if (
    labels.some(
      (label) => label.length === 0 || !DOMAIN_LABEL_REGEX.test(label),
    )
  ) {
    return false;
  }

  const tld = labels[labels.length - 1];
  return tld !== undefined && TLD_REGEX.test(tld);
}

/**
 * Extrai o host bruto de uma URL candidata, removendo protocolo, porta e credenciais.
 */
function extractRawHost(candidate: string): string {
  const withoutProtocol = candidate.replace(HTTP_PROTOCOL_REGEX, "");
  const authority = withoutProtocol.split(/[/?#]/, 1)[0] ?? "";
  const hostPort = authority.includes("@")
    ? authority.slice(authority.lastIndexOf("@") + 1)
    : authority;

  if (hostPort.startsWith("[")) {
    const closingBracket = hostPort.indexOf("]");
    return closingBracket === -1
      ? hostPort
      : hostPort.slice(0, closingBracket + 1);
  }

  return hostPort.replace(/:\d+$/, "");
}

/**
 * Normaliza e valida uma URL digitada pelo usuário.
 * Aceita domínios sem protocolo (prefixando `https://`) e bloqueia qualquer
 * esquema diferente de `http:` / `https:` (ex.: `javascript:`, `data:`, `file:`).
 */
export function normalizeHttpUrlInput(
  rawInput: string,
): HttpUrlValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, code: "empty" };
  }

  if (/\s/.test(trimmed)) {
    return { ok: false, code: "whitespace" };
  }

  if (trimmed.startsWith("//") || trimmed.startsWith(":")) {
    return { ok: false, code: "invalid_url" };
  }

  const hasHttpProtocol = HTTP_PROTOCOL_REGEX.test(trimmed);
  const hasExplicitScheme = EXPLICIT_SCHEME_REGEX.test(trimmed);
  const isHostWithPort = HOST_WITH_PORT_REGEX.test(trimmed);

  if (!hasHttpProtocol && hasExplicitScheme && !isHostWithPort) {
    return { ok: false, code: "unsupported_protocol" };
  }

  const candidate = hasHttpProtocol ? trimmed : `https://${trimmed}`;
  const parsed = parseSafeHttpUrl(candidate);

  if (!parsed || !isValidHostname(parsed.hostname)) {
    return { ok: false, code: "invalid_url" };
  }

  // Evita que entradas como "123", "1.2.3" ou "0x7f000001" virem IPv4 via new URL()
  if (
    IPV4_REGEX.test(parsed.hostname) &&
    extractRawHost(candidate) !== parsed.hostname
  ) {
    return { ok: false, code: "invalid_url" };
  }

  return { ok: true, value: parsed.href };
}
