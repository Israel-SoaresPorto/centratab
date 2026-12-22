import { browser } from "wxt/browser";
import { parseSafeHttpUrl } from "@/shared/utils/url";

export const DEFAULT_FAVICON_SIZE = 32;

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
