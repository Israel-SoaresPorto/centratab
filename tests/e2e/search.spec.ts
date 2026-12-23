import { expect, test } from "./fixtures";

test.beforeEach(async ({ newtabPage }) => {
  await newtabPage.route("https://www.google.com/**", (route) => {
    route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<html><body><h1>Resultados da pesquisa</h1></body></html>",
    });
  });
});

test("pesquisa com o provedor padrão", async ({ searchBar, newtabPage }) => {
  // Digitar uma consulta de pesquisa
  await searchBar.fill("Testes e2e em extensões de navegador");

  // Pressionar Enter para iniciar a pesquisa
  await searchBar.pressEnter();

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
  await searchBar.changeProvider("DuckDuckGo");

  // Digitar uma consulta de pesquisa
  await searchBar.fill("Playwright");

  // Pressionar Enter para iniciar a pesquisa
  await searchBar.pressEnter();

  // Verificar se a URL mudou para o provedor de pesquisa alternativo com a consulta
  await expect(newtabPage).toHaveURL(/.*duckduckgo\.com\/\?q=Playwright/);
});

test("pesquisa abrindo em uma nova aba", async ({ searchBar, context }) => {
  const newPage = await searchBar.searchInNewTab(
    context,
    "Nova aba de pesquisa",
  );

  // Verificar se a nova aba foi aberta com a URL correta do provedor de pesquisa padrão
  await expect(newPage).toHaveURL(
    (url) =>
      url.hostname === "www.google.com" &&
      url.pathname === "/search" &&
      url.searchParams.get("q") === "Nova aba de pesquisa",
  );
});
