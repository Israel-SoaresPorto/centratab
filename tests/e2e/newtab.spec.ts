import { expect, test } from "./fixtures";

test.describe("Nova aba", () => {
  test("exibe a extensão na nova aba", async ({ newtabPage, extensionId }) => {
    await expect(newtabPage).toHaveTitle("Nova aba - CentraTab");

    await expect(newtabPage).toHaveURL(
      `chrome-extension://${extensionId}/newtab.html`,
    );

    // Verificar se o conteúdo da página contém elementos específicos da extensão
    await expect(
      newtabPage.getByRole("region", { name: /Relógio/ }),
    ).toBeVisible();

    await expect(
      newtabPage.getByRole("region", { name: /Atalhos/ }),
    ).toBeVisible();

    await expect(
      newtabPage.getByRole("search", { name: /Pesquisa na web/ }),
    ).toBeVisible();
  });

  test("ao clicar em um atalho, a página correspondente é aberta", async ({
    newtabPage,
  }) => {
    await newtabPage.route("https://github.com/**", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/html",
        body: "<html><head><title>GitHub</title></head><body><h1>GitHub</h1></body></html>",
      });
    });

    await newtabPage.getByRole("link", { name: "GitHub" }).click();
    await expect(newtabPage).toHaveURL("https://github.com/");
  });

  test("ao clicar no botão de configurações, modal de configurações é exibido", async ({
    settingsPanel,
  }) => {
    await settingsPanel.open();

    await expect(settingsPanel.dialog).toBeVisible();
  });
});
