export type SearchProviderId =
  | "browser-default"
  | "google"
  | "bing"
  | "duckduckgo"
  | "youtube"
  | "github"
  | "wikipedia-pt";

interface SearchProviderBase {
  id: SearchProviderId;
  name: string;
  placeholder: string;
}

export interface BrowserDefaultSearchProvider extends SearchProviderBase {
  kind: "browser-default";
}

export interface UrlSearchProvider extends SearchProviderBase {
  kind: "url";
  urlTemplate: string;
}

export type SearchProvider = BrowserDefaultSearchProvider | UrlSearchProvider;

export const DEFAULT_SEARCH_PROVIDER_ID: SearchProviderId = "browser-default";

export const SEARCH_QUERY_PLACEHOLDER = "{query}";

const DEFAULT_SEARCH_PROVIDER: BrowserDefaultSearchProvider = {
  id: DEFAULT_SEARCH_PROVIDER_ID,
  name: "Padrão do navegador",
  placeholder: "Pesquisar na web...",
  kind: "browser-default",
};

export const SEARCH_PROVIDERS: readonly SearchProvider[] = [
  DEFAULT_SEARCH_PROVIDER,
  {
    id: "google",
    name: "Google",
    placeholder: "Pesquisar no Google...",
    kind: "url",
    urlTemplate: `https://www.google.com/search?q=${SEARCH_QUERY_PLACEHOLDER}`,
  },
  {
    id: "bing",
    name: "Bing",
    placeholder: "Pesquisar no Bing...",
    kind: "url",
    urlTemplate: `https://www.bing.com/search?q=${SEARCH_QUERY_PLACEHOLDER}`,
  },
  {
    id: "duckduckgo",
    name: "DuckDuckGo",
    placeholder: "Pesquisar no DuckDuckGo...",
    kind: "url",
    urlTemplate: `https://duckduckgo.com/?q=${SEARCH_QUERY_PLACEHOLDER}`,
  },
  {
    id: "youtube",
    name: "YouTube",
    placeholder: "Pesquisar no YouTube...",
    kind: "url",
    urlTemplate: `https://www.youtube.com/results?search_query=${SEARCH_QUERY_PLACEHOLDER}`,
  },
  {
    id: "github",
    name: "GitHub",
    placeholder: "Pesquisar no GitHub...",
    kind: "url",
    urlTemplate: `https://github.com/search?q=${SEARCH_QUERY_PLACEHOLDER}`,
  },
  {
    id: "wikipedia-pt",
    name: "Wikipedia (PT)",
    placeholder: "Pesquisar na Wikipedia (PT)...",
    kind: "url",
    urlTemplate: `https://pt.wikipedia.org/w/index.php?search=${SEARCH_QUERY_PLACEHOLDER}`,
  },
];

/**
 * Retorna a configuração do provedor pelo ID, com fallback seguro para o provedor padrão.
 */
export function getSearchProviderById(id: SearchProviderId): SearchProvider {
  const provider = SEARCH_PROVIDERS.find((provider) => provider.id === id);

  return provider ?? DEFAULT_SEARCH_PROVIDER;
}

/**
 * Retorna o ID do provedor anterior ou próximo de forma circular (usado em Alt + ↑ / Alt + ↓).
 */
export function getAdjacentSearchProviderId(
  currentId: SearchProviderId,
  direction: "previous" | "next",
): SearchProviderId {
  const currentIndex = SEARCH_PROVIDERS.findIndex(
    (provider) => provider.id === currentId,
  );
  const safeIndex = currentIndex === -1 ? 0 : currentIndex;
  const offset = direction === "next" ? 1 : -1;
  const nextIndex =
    (safeIndex + offset + SEARCH_PROVIDERS.length) % SEARCH_PROVIDERS.length;

  return SEARCH_PROVIDERS[nextIndex]?.id ?? DEFAULT_SEARCH_PROVIDER_ID;
}
