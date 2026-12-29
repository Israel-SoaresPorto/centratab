import { expect, test } from "./fixtures";

test.describe("Pesquisa na nova aba", () => {
  test.beforeEach(async ({ context }) => {
    await context.route("https://www.google.*/**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/html",
        body: "<html><body><h1>Resultados da pesquisa</h1></body></html>",
      });
    });

    await context.route("https://duckduckgo.com/**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/html",
        body: "<html><body><h1>Resultados da pesquisa DuckDuckGo</h1></body></html>",
      });
    });
  });

  test("pesquisa com o provedor padrão", async ({ searchBar, newtabPage }) => {
    // Digitar uma consulta de pesquisa
    await searchBar.search("Testes e2e em extensões de navegador");

    // Verificar se a URL mudou para o provedor de pesquisa padrão com a consulta
    await expect(newtabPage).toHaveURL(
      (url) =>
        url.hostname === "www.google.com" &&
        url.pathname === "/search" &&
        url.searchParams.get("q") === "Testes e2e em extensões de navegador",
    );
  });

  test("pesquisa com um provedor alternativo", async ({
    searchBar,
    newtabPage,
  }) => {
    // Alterar o provedor de pesquisa para um alternativo (exemplo: DuckDuckGo)
    await searchBar.selectProvider("DuckDuckGo");

    // Digitar uma consulta de pesquisa
    await searchBar.search("Playwright");

    // Verificar se a URL mudou para o provedor de pesquisa alternativo com a consulta
    await expect(newtabPage).toHaveURL(
      (url) =>
        url.hostname === "duckduckgo.com" &&
        url.pathname === "/" &&
        url.searchParams.get("q") === "Playwright",
    );
  });

  test("pesquisa abrindo em uma nova aba", async ({ searchBar }) => {
    const newPage = await searchBar.searchInNewTab("Nova aba de pesquisa");

    // Verificar se a nova aba foi aberta com a URL correta do provedor de pesquisa padrão
    await expect(newPage).toHaveURL(
      (url) =>
        url.hostname === "www.google.com" &&
        url.pathname === "/search" &&
        url.searchParams.get("q") === "Nova aba de pesquisa",
    );
  });
});
