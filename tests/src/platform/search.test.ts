import { afterEach, describe, expect, it, vi } from "vitest";
import { browser } from "wxt/browser";
import {
  getSearchProviderById,
  type UrlSearchProvider,
} from "@/app/config/search";
import { buildProviderSearchUrl, executeSearch } from "@/platform/search";

describe("platform/search", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe("buildProviderSearchUrl", () => {
    it("codifica corretamente termos com espaços, acentos e caracteres especiais", () => {
      const google = getSearchProviderById("google") as UrlSearchProvider;

      expect(buildProviderSearchUrl(google, "  react & vite: ação?  ")).toBe(
        "https://www.google.com/search?q=react%20%26%20vite%3A%20a%C3%A7%C3%A3o%3F",
      );
    });

    it("retorna null para consulta vazia, template sem placeholder ou protocolo inseguro", () => {
      const google = getSearchProviderById("google") as UrlSearchProvider;
      expect(buildProviderSearchUrl(google, "   ")).toBeNull();

      const withoutPlaceholder: UrlSearchProvider = {
        ...google,
        urlTemplate: "https://www.google.com/search",
      };
      expect(buildProviderSearchUrl(withoutPlaceholder, "teste")).toBeNull();

      const unsafeProvider: UrlSearchProvider = {
        ...google,
        urlTemplate: "javascript:alert({query})",
      };
      expect(buildProviderSearchUrl(unsafeProvider, "1")).toBeNull();
    });
  });

  describe("executeSearch", () => {
    it("não executa busca quando o termo está vazio", async () => {
      const queryMock = vi.fn();
      vi.stubGlobal("open", vi.fn());
      Object.defineProperty(browser, "search", {
        value: { query: queryMock },
        configurable: true,
        writable: true,
      });

      const result = await executeSearch({
        query: "   ",
        provider: getSearchProviderById("browser-default"),
      });

      expect(result).toBe(false);
      expect(queryMock).not.toHaveBeenCalled();
    });

    it("usa browser.search.query para o Padrão do navegador na aba atual e em nova aba", async () => {
      const queryMock = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(browser, "search", {
        value: { query: queryMock },
        configurable: true,
        writable: true,
      });

      const defaultProvider = getSearchProviderById("browser-default");

      await expect(
        executeSearch({
          query: "centratab",
          provider: defaultProvider,
          disposition: "current-tab",
        }),
      ).resolves.toBe(true);

      expect(queryMock).toHaveBeenCalledWith({
        text: "centratab",
        disposition: "CURRENT_TAB",
      });

      await expect(
        executeSearch({
          query: "centratab",
          provider: defaultProvider,
          disposition: "new-tab",
        }),
      ).resolves.toBe(true);

      expect(queryMock).toHaveBeenCalledWith({
        text: "centratab",
        disposition: "NEW_TAB",
      });
    });

    it("navega na aba atual ou abre nova aba para provedores específicos", async () => {
      const assignMock = vi.fn();
      const openMock = vi.fn();

      vi.stubGlobal("location", {
        ...window.location,
        assign: assignMock,
      });
      vi.stubGlobal("open", openMock);

      const github = getSearchProviderById("github");

      await expect(
        executeSearch({
          query: "wxt react",
          provider: github,
          disposition: "current-tab",
        }),
      ).resolves.toBe(true);

      expect(assignMock).toHaveBeenCalledWith(
        "https://github.com/search?q=wxt%20react",
      );

      await expect(
        executeSearch({
          query: "wxt react",
          provider: github,
          disposition: "new-tab",
        }),
      ).resolves.toBe(true);

      expect(openMock).toHaveBeenCalledWith(
        "https://github.com/search?q=wxt%20react",
        "_blank",
        "noopener,noreferrer",
      );
    });
  });
});
