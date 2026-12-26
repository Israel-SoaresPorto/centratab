import { expect, test } from "./fixtures";
import type { ExtensionGlobal } from "./helpers/types";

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

    // Verificar se o relógio foi desativado nas configurações
    await expect
      .poll(() =>
        newtabPage.evaluate(async () => {
          const result = await (
            globalThis as unknown as ExtensionGlobal
          ).chrome.storage.local.get("centratab:settings");

          return result["centratab:settings"]?.features?.clock;
        }),
      )
      .toBe(false);

    // Refresh a página
    await newtabPage.reload();

    await expect(settingsPanel.triggerButton).toBeVisible();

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
