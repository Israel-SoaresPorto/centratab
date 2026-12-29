import { afterEach, describe, expect, it, vi } from "vitest";
import { browser } from "wxt/browser";
import { DEFAULT_FAVICON_SIZE, getFaviconUrl } from "@/platform/favicon";

describe("platform/favicon", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("monta a URL interna /_favicon/ usando browser.runtime.getURL", () => {
    const faviconUrl = getFaviconUrl("https://github.com", 64);

    expect(faviconUrl).not.toBeNull();
    if (!faviconUrl) {
      throw new Error("Esperada URL de favicon válida.");
    }
    const parsed = new URL(faviconUrl);
    expect(parsed.pathname).toBe("/_favicon/");
    expect(parsed.searchParams.get("pageUrl")).toBe("https://github.com/");
    expect(parsed.searchParams.get("size")).toBe("64");
  });

  it("usa o tamanho padrão quando size é inválido ou menor que 16", () => {
    const faviconUrl = getFaviconUrl("https://github.com", 4);
    expect(faviconUrl).not.toBeNull();
    if (!faviconUrl) {
      throw new Error("Esperada URL de favicon válida.");
    }
    const parsed = new URL(faviconUrl);

    expect(parsed.searchParams.get("size")).toBe(String(DEFAULT_FAVICON_SIZE));
  });

  it("retorna null para URLs inválidas ou quando runtime.getURL falha", () => {
    expect(getFaviconUrl("javascript:alert(1)")).toBeNull();

    vi.spyOn(browser.runtime, "getURL").mockImplementation(() => {
      throw new Error("runtime indisponível");
    });

    expect(getFaviconUrl("https://github.com")).toBeNull();
  });
});
