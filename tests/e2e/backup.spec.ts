import type { Locator } from "@playwright/test";
import { DEFAULT_SHORTCUTS } from "@/app/config/shortcuts";
import type { ExportableUserSettings } from "@/app/settings/backup";
import {
  DEFAULT_APPEARANCE_SETTINGS,
  DEFAULT_FEATURES_SETTINGS,
} from "@/app/settings/schema";
import { expect, test } from "./fixtures";
import {
  expectDensity,
  expectFontFamily,
  expectFontScale,
  expectTheme,
  expectThemeMode,
} from "./helpers/appearance";
import { expectFeature } from "./helpers/features";

test.describe("Backup e Importação", () => {
  let html: Locator;

  test.beforeEach(async ({ newtabPage }) => {
    html = newtabPage.locator("html");
  });

  test("Exportar configurações para JSON", async ({
    appearanceSettings,
    featuresSettings,
    backupSettings,
    newtabPage,
  }) => {
    await backupSettings.open();

    // Configurar algumas opções para testar a exportação
    await (await appearanceSettings.themeSelect("Dracula")).click();
    await (await appearanceSettings.fontScaleSelect("Grande")).click();
    await featuresSettings.toggleClock();

    await expectTheme(newtabPage, "dracula");
    await expectFontScale(newtabPage, "lg");
    await expectFeature(newtabPage, "clock", false);

    // Exportar as configurações para JSON
    const backupData = await backupSettings.exportConfig();

    // Verificar se o arquivo exportado contém os dados corretos
    await expect(backupSettings.statusMessage).toBeVisible();
    expect(backupData.filename).toMatch(
      /^centratab-config-\d{4}-\d{2}-\d{2}\.json$/,
    );
    expect(() => JSON.parse(backupData.rawJson)).not.toThrow();
    const parsedData = JSON.parse(backupData.rawJson);
    expect(parsedData).toHaveProperty("version", 1);
    expect(parsedData).toHaveProperty("appearance.theme", "dracula");
    expect(parsedData).toHaveProperty("appearance.fontScale", "lg");
    expect(parsedData).toHaveProperty("features.clock", false);

    expect(backupData.filePath).toBeDefined();
    expect(backupData.rawJson).toBeDefined();
  });

  test("Importar configurações de JSON", async ({
    appearanceSettings,
    featuresSettings,
    backupSettings,
    shortcuts,
    newtabPage,
  }) => {
    await backupSettings.open();

    // Criar um objeto de configuração para importar
    const groupId = crypto.randomUUID();

    const importData: ExportableUserSettings = {
      version: 1,
      appearance: {
        theme: "dracula",
        fontScale: "lg",
        colorMode: "light",
        density: "compact",
        fontFamily: "mono",
      },
      features: {
        clock: false,
      },
      shortcuts: [
        ...DEFAULT_SHORTCUTS,
        {
          id: crypto.randomUUID(),
          title: "Google",
          url: "https://www.google.com",
          groupId,
        },
      ],
      shortcutGroups: [
        {
          id: groupId,
          title: "Favoritos",
        },
      ],
    };

    // Importar as configurações do JSON
    await backupSettings.selectImportJson(JSON.stringify(importData));

    await expect(backupSettings.confirmDialog).toBeVisible();
    await expect(
      backupSettings.confirmDialog.getByRole("heading", {
        name: "Substituir configurações atuais?",
      }),
    ).toBeVisible();
    await expect(backupSettings.confirmDialog).toContainText(
      `7 atalhos e 1 grupo`,
    );

    await backupSettings.confirmImport();

    //Verificar se a mensagem de status indica sucesso
    await expect(backupSettings.statusMessage).toBeVisible();
    await expect(backupSettings.statusMessage).toHaveText(
      /Configurações importadas com sucesso/,
    );

    // Verificar se as configurações importadas foram aplicadas imediatamente
    await expect(
      appearanceSettings.themeSelection.getByRole("button", {
        name: "Dracula",
      }),
    ).toHaveAttribute("aria-pressed", "true");

    await expect(
      appearanceSettings.fontFamilySelection.getByRole("button", {
        name: "Monospace",
      }),
    ).toHaveAttribute("aria-pressed", "true");

    await expect(
      appearanceSettings.fontSizeSelection.getByRole("button", {
        name: "Grande",
      }),
    ).toHaveAttribute("aria-pressed", "true");

    await expect(
      appearanceSettings.densitySelection.getByRole("button", {
        name: "Compacto",
      }),
    ).toHaveAttribute("aria-pressed", "true");

    await expect(featuresSettings.clockSwitch).not.toBeChecked();

    await backupSettings.close();

    await expect(
      newtabPage.getByRole("region", { name: /Relógio/ }),
    ).not.toBeVisible();

    await expect(
      shortcuts.getShortcutGroupItemByName("Favoritos"),
    ).toBeVisible();

    await shortcuts.goToShortcutGroupByName("Favoritos");
    await expect(shortcuts.getShortcutItemByName("Google")).toBeVisible();

    // Verificar se as configurações foram persistidas
    await expectTheme(newtabPage, "dracula");
    await expectFontScale(newtabPage, "lg");
    await expectFeature(newtabPage, "clock", false);

    await newtabPage.reload();

    await expect(html).toHaveAttribute("data-theme", "dracula");
    await expect(html).toHaveAttribute("data-font-scale", "lg");

    await expect(
      newtabPage.getByRole("region", { name: /Relógio/ }),
    ).not.toBeVisible();

    await expect(
      shortcuts.getShortcutGroupItemByName("Favoritos"),
    ).toBeVisible();

    await shortcuts.goToShortcutGroupByName("Favoritos");
    await expect(shortcuts.getShortcutItemByName("Google")).toBeVisible();
  });

  test("Bloqueia importação de JSON com erros", async ({
    appearanceSettings,
    backupSettings,
    newtabPage,
  }) => {
    await backupSettings.open();

    //Alterar algumas configurações para verificar se elas permanecem inalteradas após as tentativas de importação inválidas
    await (await appearanceSettings.themeSelect("Nord")).click();
    await expectTheme(newtabPage, "nord");

    // Tentar importar um JSON inválido
    const invalidJson = "{ invalid json }";
    await backupSettings.selectImportJson(invalidJson);

    await expect(backupSettings.errorMessage).toBeVisible();
    await expect(backupSettings.errorMessage).toHaveText(
      "O arquivo não contém um JSON válido.",
    );

    //tenta importar um JSON válido, mas com versão incompatível
    const incompatibleJson = JSON.stringify({
      version: 999,
      appearance: {},
      features: {},
      shortcuts: [],
      shortcutGroups: [],
    });
    await backupSettings.selectImportJson(incompatibleJson);

    await expect(backupSettings.errorMessage).toBeVisible();
    await expect(backupSettings.errorMessage).toHaveText(
      "Versão de configurações não suportada: 999 (suportada: 1).",
    );

    //Tentar importar um JSON válido, mas com atalho inválido
    const invalidShortcutJson = JSON.stringify({
      version: 1,
      appearance: { ...DEFAULT_APPEARANCE_SETTINGS },
      features: { ...DEFAULT_FEATURES_SETTINGS },
      shortcuts: [
        {
          id: "invalid-id",
          title: "Invalid Shortcut",
          url: "javascript:alert(1)",
          groupId: null,
        },
      ],
      shortcutGroups: [],
    });

    await backupSettings.selectImportJson(invalidShortcutJson);
    await expect(backupSettings.errorMessage).toBeVisible();
    await expect(backupSettings.errorMessage).toHaveText(
      'O atalho "Invalid Shortcut" possui uma URL inválida ou não permitida.',
    );

    // Tenta importar um arquivo vazio
    const emptyJson = Buffer.from("").toString("utf-8");
    await backupSettings.selectImportJson(emptyJson);
    await expect(backupSettings.errorMessage).toBeVisible();
    await expect(backupSettings.errorMessage).toHaveText(
      "O arquivo selecionado está vazio.",
    );

    //Verifica se s configurações atuais não foram alteradas após as tentativas de importação inválidas
    await expectTheme(newtabPage, "nord");
    await expectThemeMode(newtabPage, DEFAULT_APPEARANCE_SETTINGS.colorMode);
    await expectFontFamily(newtabPage, DEFAULT_APPEARANCE_SETTINGS.fontFamily);
    await expectFontScale(newtabPage, DEFAULT_APPEARANCE_SETTINGS.fontScale);
    await expectDensity(newtabPage, DEFAULT_APPEARANCE_SETTINGS.density);
    await expectFeature(newtabPage, "clock", DEFAULT_FEATURES_SETTINGS.clock);
  });

  test("Cancelar importação de JSON preserva as configurações atuais", async ({
    appearanceSettings,
    backupSettings,
  }) => {
    await backupSettings.open();

    // Alterar algumas configurações para verificar se elas permanecem inalteradas após cancelar a importação
    await (await appearanceSettings.themeSelect("Nord")).click();
    await expectTheme(backupSettings.page, "nord");

    // Tentar importar um JSON válido
    const validJson = JSON.stringify({
      version: 1,
      appearance: {
        theme: "dracula",
        fontScale: "lg",
        colorMode: "light",
        density: "compact",
        fontFamily: "mono",
      },
      features: { clock: false },
      shortcuts: [...DEFAULT_SHORTCUTS],
      shortcutGroups: [],
    });

    await backupSettings.selectImportJson(validJson);

    await expect(backupSettings.confirmDialog).toBeVisible();
    await backupSettings.cancelImport();

    await expect(backupSettings.confirmDialog).toBeHidden();

    // Verificar se as configurações atuais não foram alteradas após cancelar a importação
    await expectTheme(backupSettings.page, "nord");
    await expectThemeMode(
      backupSettings.page,
      DEFAULT_APPEARANCE_SETTINGS.colorMode,
    );
    await expectFontFamily(
      backupSettings.page,
      DEFAULT_APPEARANCE_SETTINGS.fontFamily,
    );
    await expectFontScale(
      backupSettings.page,
      DEFAULT_APPEARANCE_SETTINGS.fontScale,
    );
    await expectDensity(
      backupSettings.page,
      DEFAULT_APPEARANCE_SETTINGS.density,
    );
    await expectFeature(
      backupSettings.page,
      "clock",
      DEFAULT_FEATURES_SETTINGS.clock,
    );
  });

  test("Preserva imagem de fundo ao importar", async ({
    appearanceSettings,
    backupSettings,
    newtabPage,
  }) => {
    await backupSettings.open();

    const image = {
      name: "background-image.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSu",
        "base64",
      ),
    };
    const fileInput = await appearanceSettings.backgroundImageInput();
    await fileInput.setInputFiles(image);

    const html = newtabPage.locator("html");
    const backgroundLayer = newtabPage.locator(
      "[data-slot='background-layer']",
    );
    const backgroundImage = backgroundLayer.locator("img");
    await expect(html).toHaveAttribute("data-has-background", "true");
    await expect(backgroundLayer).toHaveCount(1);
    await expect(backgroundImage).toHaveAttribute("src", /^blob:/);
    const backgroundImageUrl = await backgroundImage.getAttribute("src");
    if (!backgroundImageUrl) {
      throw new Error("A imagem de fundo não foi carregada.");
    }

    // Criar um objeto de configuração para importar sem alterar a imagem de fundo
    const importData: ExportableUserSettings = {
      version: 1,
      appearance: {
        theme: "dracula",
        fontScale: "lg",
        colorMode: "light",
        density: "compact",
        fontFamily: "mono",
      },
      features: {
        clock: false,
      },
      shortcuts: [...DEFAULT_SHORTCUTS],
      shortcutGroups: [],
    };

    // Importar as configurações do JSON
    await backupSettings.selectImportJson(JSON.stringify(importData));
    await backupSettings.confirmImport();

    await expect(backupSettings.statusMessage).toHaveText(
      /Configurações importadas com sucesso/,
    );

    // Verificar se a imagem de fundo permanece inalterada após a importação
    await expect(html).toHaveAttribute("data-has-background", "true");
    await expect(backgroundLayer).toHaveCount(1);
    await expect(backgroundImage).toHaveAttribute("src", backgroundImageUrl);
  });
});
