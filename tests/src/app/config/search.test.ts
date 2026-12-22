import { describe, expect, it } from "vitest";
import {
  DEFAULT_SEARCH_PROVIDER_ID,
  getAdjacentSearchProviderId,
  getSearchProviderById,
  SEARCH_PROVIDERS,
  SEARCH_QUERY_PLACEHOLDER,
  type SearchProviderId,
} from "@/app/config/search";

describe("app/config/search", () => {
  it("define os 7 provedores iniciais com o Padrão do navegador como padrão", () => {
    expect(DEFAULT_SEARCH_PROVIDER_ID).toBe("browser-default");
    expect(SEARCH_PROVIDERS.map((provider) => provider.id)).toEqual([
      "browser-default",
      "google",
      "bing",
      "duckduckgo",
      "youtube",
      "github",
      "wikipedia-pt",
    ]);
  });

  it("garante que todos os provedores por URL usam HTTPS e contêm o placeholder de consulta", () => {
    const urlProviders = SEARCH_PROVIDERS.filter(
      (provider) => provider.kind === "url",
    );

    expect(urlProviders.length).toBe(6);

    for (const provider of urlProviders) {
      expect(provider.urlTemplate.startsWith("https://")).toBe(true);
      expect(provider.urlTemplate).toContain(SEARCH_QUERY_PLACEHOLDER);
    }
  });

  it("retorna o provedor por ID e aplica fallback seguro para o padrão", () => {
    expect(getSearchProviderById("github").name).toBe("GitHub");
    expect(getSearchProviderById("inexistente" as SearchProviderId).id).toBe(
      DEFAULT_SEARCH_PROVIDER_ID,
    );
  });

  it("alterna provedores de forma circular para frente e para trás", () => {
    expect(getAdjacentSearchProviderId("browser-default", "next")).toBe(
      "google",
    );
    expect(getAdjacentSearchProviderId("wikipedia-pt", "next")).toBe(
      "browser-default",
    );
    expect(getAdjacentSearchProviderId("browser-default", "previous")).toBe(
      "wikipedia-pt",
    );
    expect(getAdjacentSearchProviderId("google", "previous")).toBe(
      "browser-default",
    );
  });
});
