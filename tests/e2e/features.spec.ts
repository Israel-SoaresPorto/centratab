import { expect, test } from "./fixtures";

test.describe("Recursos da extensão", () => {
  test("desabilita/habilita o relógio na aba", async ({
    settingsPanel,
    newtabPage,
  }) => {
    const clockElement = newtabPage.getByRole("region", {
      name: "Relógio e data",
    });
    await expect(clockElement).toBeVisible();

    // Desabilitar o relógio
    await settingsPanel.open();
    await settingsPanel.toggleClock();

    // Refresh a página
    await newtabPage.reload();

    // Verificar se o relógio foi removido
    await expect(clockElement).not.toBeVisible();

    // Habilitar o relógio
    await settingsPanel.open();
    await settingsPanel.toggleClock();
    await settingsPanel.close();

    // Verificar se o relógio foi reativado
    await expect(clockElement).toBeVisible();
  });
});
