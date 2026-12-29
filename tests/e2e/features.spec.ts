import { expect, test } from "./fixtures";
import type { ExtensionGlobal } from "./helpers/types";

test.describe("Recursos da extensão", () => {
  test("desabilita/habilita o relógio na aba", async ({
    featuresSettings,
    newtabPage,
  }) => {
    const clockElement = newtabPage.getByRole("region", {
      name: "Relógio e data",
    });
    await expect(clockElement).toBeVisible();

    // Desabilitar o relógio
    await featuresSettings.open();
    await featuresSettings.toggleClock();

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

    await expect(featuresSettings.triggerButton).toBeVisible();

    // Verificar se o relógio foi removido
    await expect(clockElement).not.toBeVisible();

    // Habilitar o relógio
    await featuresSettings.open();
    await featuresSettings.toggleClock();
    await featuresSettings.close();

    // Verificar se o relógio foi reativado
    await expect(clockElement).toBeVisible();
  });
});
