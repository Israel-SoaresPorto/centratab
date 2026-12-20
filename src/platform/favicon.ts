import { browser } from "wxt/browser";

export const DEFAULT_FAVICON_SIZE = 32;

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

export function getFaviconUrl(
  pageUrl: string,
  size: number = DEFAULT_FAVICON_SIZE,
): string | null {
  const parsedPageUrl = parseSafeHttpUrl(pageUrl);
  if (!parsedPageUrl) return null;

  const normalizedSize =
    Number.isFinite(size) && size >= 16
      ? Math.round(size)
      : DEFAULT_FAVICON_SIZE;

  try {
    const extensionRootUrl = browser.runtime.getURL("/");
    const faviconUrl = new URL("_favicon/", extensionRootUrl);
    faviconUrl.searchParams.set("pageUrl", parsedPageUrl.href);
    faviconUrl.searchParams.set("size", String(normalizedSize));
    return faviconUrl.toString();
  } catch {
    return null;
  }
}