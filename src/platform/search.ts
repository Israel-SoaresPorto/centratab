import { browser } from "wxt/browser";
import {
  SEARCH_QUERY_PLACEHOLDER,
  type SearchProvider,
  type UrlSearchProvider,
} from "@/app/config/search";
import { parseSafeHttpUrl } from "@/shared/utils/url";

export type SearchDisposition = "current-tab" | "new-tab";

export interface ExecuteSearchParams {
  query: string;
  provider: SearchProvider;
  disposition?: SearchDisposition;
}

/**
 * Monta e valida a URL de busca para provedores baseados em template.
 * Retorna `null` se o termo estiver vazio ou se a URL gerada não for segura (`http:`/`https:`).
 */
export function buildProviderSearchUrl(
  provider: UrlSearchProvider,
  rawQuery: string,
): string | null {
  const normalizedQuery = rawQuery.trim();
  if (!normalizedQuery) return null;

  if (!provider.urlTemplate.includes(SEARCH_QUERY_PLACEHOLDER)) {
    return null;
  }

  const encodedQuery = encodeURIComponent(normalizedQuery);
  const candidateUrl = provider.urlTemplate.replace(
    SEARCH_QUERY_PLACEHOLDER,
    encodedQuery,
  );

  const safeUrl = parseSafeHttpUrl(candidateUrl);
  return safeUrl ? safeUrl.toString() : null;
}

function navigateToSearchUrl(
  url: string,
  disposition: SearchDisposition,
): void {
  if (disposition === "new-tab") {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }

  window.location.assign(url);
}

/**
 * Executa a pesquisa usando a API `browser.search.query` (provedor padrão do navegador)
 * ou navegando para a URL codificada do provedor selecionado.
 */
export async function executeSearch({
  query,
  provider,
  disposition = "current-tab",
}: ExecuteSearchParams): Promise<boolean> {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) return false;

  if (provider.kind === "browser-default") {
    await browser.search.query({
      text: normalizedQuery,
      disposition: disposition === "new-tab" ? "NEW_TAB" : "CURRENT_TAB",
    });
    return true;
  }

  const searchUrl = buildProviderSearchUrl(provider, normalizedQuery);
  if (!searchUrl) return false;

  navigateToSearchUrl(searchUrl, disposition);
  return true;
}
