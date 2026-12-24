import { expect, test } from "./fixtures";

test.describe("Nova aba", () => {
  test("exibe a extensão na nova aba", async ({ newtabPage }) => {
    await expect(newtabPage).toHaveTitle("Nova aba - CentraTab");
  });

  test("ao clicar em um atalho, a página correspondente é aberta", async ({
    newtabPage,
  }) => {
    await newtabPage.route("https://github.com/**", (route) => {
      route.fulfill({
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
