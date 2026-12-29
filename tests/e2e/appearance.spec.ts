import type { Locator } from "@playwright/test";
import { expect, test } from "./fixtures";
import {
  expectDensity,
  expectFontFamily,
  expectFontScale,
  expectTheme,
  expectThemeMode,
} from "./helpers/appearance";

test.describe("Configurações de Aparência", () => {
  let html: Locator;

  test.beforeEach(async ({ newtabPage }) => {
    html = newtabPage.locator("html");
  });

  test("altera o tema da nova aba", async ({
    appearanceSettings,
    newtabPage,
  }) => {
    // Verifica se o tema padrão é "Clean Minimal"
    await expect(html).toHaveAttribute("data-theme", "clean-minimal");
    await expect(html).toHaveAttribute("data-font-family", "sans");
    await expect(html).toHaveAttribute("data-density", "spacious");

    // Abre o painel de configurações
    await appearanceSettings.open();
    await expect(appearanceSettings.dialog).toBeVisible();

    // Verifica se o tema "Clean Minimal" está selecionado
    const cleanMinimalOption =
      await appearanceSettings.themeSelect("Clean Minimal");
    await expect(cleanMinimalOption).toHaveAttribute("aria-pressed", "true");

    // Verifica se o tema foi alterado para "Dracula"
    const draculaOption = await appearanceSettings.themeSelect("Dracula");
    await draculaOption.click();
    await expect(draculaOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-theme", "dracula");
    await expect(html).toHaveAttribute("data-font-family", "mono");
    await expect(html).toHaveAttribute("data-density", "compact");
    await expectTheme(newtabPage, "dracula");

    // Verifica se o tema foi alterado para "Soft Paper"
    const softPaperOption = await appearanceSettings.themeSelect("Soft Paper");
    await softPaperOption.click();
    await expect(softPaperOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-theme", "soft-paper");
    await expect(html).toHaveAttribute("data-font-family", "serif");
    await expect(html).toHaveAttribute("data-density", "spacious");
    await expectTheme(newtabPage, "soft-paper");

    // Verifica se o tema foi alterado para "Nord"
    const nordOption = await appearanceSettings.themeSelect("Nord");
    await nordOption.click();
    await expect(nordOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-theme", "nord");
    await expect(html).toHaveAttribute("data-font-family", "sans");
    await expect(html).toHaveAttribute("data-density", "spacious");
    await expectTheme(newtabPage, "nord");

    // Verifica se o tema foi alterado para "Sage Nature"
    const sageNatureOption =
      await appearanceSettings.themeSelect("Sage & Nature");
    await sageNatureOption.click();
    await expect(sageNatureOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-theme", "sage-nature");
    await expectTheme(newtabPage, "sage-nature");

    // Verifica se o tema foi alterado para "Midnight"
    const midnightOption = await appearanceSettings.themeSelect("Midnight");
    await midnightOption.click();
    await expect(midnightOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-theme", "midnight");
    await expect(html).toHaveAttribute("data-font-family", "mono");
    await expect(html).toHaveAttribute("data-density", "compact");
    await expectTheme(newtabPage, "midnight");

    // Verifica se o tema foi alterado para "Clean Minimal"
    await cleanMinimalOption.click();
    await expect(cleanMinimalOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-theme", "clean-minimal");
    await expectTheme(newtabPage, "clean-minimal");
  });

  test("altera o modo de cor", async ({ appearanceSettings, newtabPage }) => {
    // Verifica se o modo de cor padrão é "light" (sistema)
    await expect(html).toHaveAttribute("data-color-mode", "light");

    // Abre o painel de configurações
    await appearanceSettings.open();
    await expect(appearanceSettings.dialog).toBeVisible();

    // Verifica se o tema do sistema está selecionado
    const systemThemeOption =
      await appearanceSettings.themeModeSelect("Sistema");
    await expect(systemThemeOption).toHaveAttribute("aria-pressed", "true");

    // Altera o tema para o modo claro e verifica se o tema da nova aba é alterado para "light"
    const lightOption = await appearanceSettings.themeModeSelect("Claro");
    await lightOption.click();
    await expect(lightOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-color-mode", "light");
    await expectThemeMode(newtabPage, "light");

    // Altera o tema para o modo escuro e verifica se o tema da nova aba é alterado para "dark"
    const darkOption = await appearanceSettings.themeModeSelect("Escuro");
    await darkOption.click();
    await expect(darkOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-color-mode", "dark");
    await expectThemeMode(newtabPage, "dark");

    // Altera o tema do sistema para escuro
    await newtabPage.emulateMedia({ colorScheme: "dark" });

    // Verifica se o tema da nova aba é alterado para "system" quando o modo do sistema é alterado para escuro
    await systemThemeOption.click();
    await expect(systemThemeOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-color-mode", "dark");
    await expectThemeMode(newtabPage, "system");
  });

  test("tema com modo sempre escuro sempre prevalece sobre o tema do sistema/claro", async ({
    appearanceSettings,
    newtabPage,
  }) => {
    // Abre o painel de configurações
    await appearanceSettings.open();
    await expect(appearanceSettings.dialog).toBeVisible();

    //Altera o tema para Dracula (sempre escuro)
    const draculaOption = await appearanceSettings.themeSelect("Dracula");
    await draculaOption.click();
    await expect(draculaOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-theme", "dracula");
    await expect(html).toHaveAttribute("data-color-mode", "dark");
    await expectTheme(newtabPage, "dracula");

    // Altera o modo de cor para claro e verifica se o tema da nova aba continua sendo "escuro" mesmo com o modo do sistema alterado para claro
    const lightOption = await appearanceSettings.themeModeSelect("Claro");
    await lightOption.click();
    await expect(lightOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-color-mode", "dark");
    await expectThemeMode(newtabPage, "light");

    // Altera o modo de cor para sistema e verifica se o tema da nova aba continua sendo "escuro" mesmo com o modo do sistema sendo claro
    await newtabPage.emulateMedia({ colorScheme: "light" });

    const systemOption = await appearanceSettings.themeModeSelect("Sistema");
    await systemOption.click();
    await expect(systemOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-color-mode", "dark");
    await expectThemeMode(newtabPage, "system");
  });

  test("altera a tipografia da nova aba, sobrescrevendo o do tema", async ({
    appearanceSettings,
    newtabPage,
  }) => {
    // Verifica se a tipografia padrão é "Sans-Serif/Inter" (Tema Clean Minimal)
    await expect(html).toHaveAttribute("data-font-family", "sans");
    await expect(html).toHaveAttribute("data-theme", "clean-minimal");

    // Abre o painel de configurações
    await appearanceSettings.open();
    await expect(appearanceSettings.dialog).toBeVisible();

    // Verifica se a tipografia "Sans-Serif/Inter" está selecionada
    const sansOption = await appearanceSettings.fontFamilySelect("Sans-Serif");
    await expect(sansOption).toHaveAttribute("aria-pressed", "true");

    //Altera o tema para "Dracula" e verifica se a tipografia foi trocada para "Mono/Jetbrains Mono" (tipografia do tema Dracula)
    const draculaOption = await appearanceSettings.themeSelect("Dracula");
    const monoOption = await appearanceSettings.fontFamilySelect("Monospace");
    await draculaOption.click();
    await expect(draculaOption).toHaveAttribute("aria-pressed", "true");
    await expect(monoOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-theme", "dracula");
    await expect(html).toHaveAttribute("data-font-family", "mono");
    await expectFontFamily(newtabPage, "mono");

    // Altera a tipografia para "Serif/Merriweather" e verifica se a tipografia da nova aba é alterada para "serif"
    const serifOption = await appearanceSettings.fontFamilySelect("Serif");
    await serifOption.click();
    await expect(serifOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-font-family", "serif");
    await expectFontFamily(newtabPage, "serif");

    // Altera a tipografia para "Sans-Serif/Inter" e verifica se a tipografia da nova aba é alterada para "sans"
    await sansOption.click();
    await expect(sansOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-font-family", "sans");
    await expectFontFamily(newtabPage, "sans");
  });

  test("altera o tamanho de fonte", async ({
    appearanceSettings,
    newtabPage,
  }) => {
    // Verifica se o tamanho de fonte padrão é "Médio"
    await expect(html).toHaveAttribute("data-font-scale", "md");

    // Abre o painel de configurações
    await appearanceSettings.open();
    await expect(appearanceSettings.dialog).toBeVisible();

    // Verifica se o tamanho de fonte "Médio" está selecionado
    const mediumOption = await appearanceSettings.fontScaleSelect("Médio");
    await expect(mediumOption).toHaveAttribute("aria-pressed", "true");

    // Altera o tamanho de fonte para "Pequeno" e verifica se o tamanho de fonte da nova aba é alterado para "small"
    const smallOption = await appearanceSettings.fontScaleSelect("Pequeno");
    await smallOption.click();
    await expect(smallOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-font-scale", "sm");
    await expectFontScale(newtabPage, "sm");

    // Altera o tamanho de fonte para "Grande" e verifica se o tamanho de fonte da nova aba é alterado para "large"
    const largeOption = await appearanceSettings.fontScaleSelect("Grande");
    await largeOption.click();
    await expect(largeOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-font-scale", "lg");
    await expectFontScale(newtabPage, "lg");

    // Altera o tamanho de fonte para "Médio" e verifica se o tamanho de fonte da nova aba é alterado para "medium"
    await mediumOption.click();
    await expect(mediumOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-font-scale", "md");
    await expectFontScale(newtabPage, "md");
  });

  test("altera a densidade da grade, sobrepondo o do tema", async ({
    appearanceSettings,
    newtabPage,
  }) => {
    // Verifica se a densidade padrão é "Espaçoso" (Tema Clean Minimal)
    await expect(html).toHaveAttribute("data-density", "spacious");

    // Abre o painel de configurações
    await appearanceSettings.open();
    await expect(appearanceSettings.dialog).toBeVisible();

    // Verifica se a densidade "Espaçoso" está selecionada
    const spaciousOption = await appearanceSettings.densitySelect("Espaçado");
    await expect(spaciousOption).toHaveAttribute("aria-pressed", "true");

    //Altera o tema para "Midnight" e verifica se a densidade foi trocada para "Compacto" (densidade do tema Midnight)
    const midnightOption = await appearanceSettings.themeSelect("Midnight");
    const compactOption = await appearanceSettings.densitySelect("Compacto");
    await midnightOption.click();
    await expect(midnightOption).toHaveAttribute("aria-pressed", "true");
    await expect(compactOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-theme", "midnight");
    await expect(html).toHaveAttribute("data-density", "compact");
    await expectDensity(newtabPage, "compact");

    // Altera a densidade para "Espaçoso" e verifica se a densidade da nova aba é alterada para "spacious"
    await spaciousOption.click();
    await expect(spaciousOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-density", "spacious");
    await expectDensity(newtabPage, "spacious");

    // Altera a densidade para "Compacto" e verifica se a densidade da nova aba é alterada para "compact"
    await compactOption.click();
    await expect(compactOption).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-density", "compact");
    await expectDensity(newtabPage, "compact");
  });

  test("adiciona, altera e remove uma imagem de fundo", async ({
    appearanceSettings,
    newtabPage,
  }) => {
    // Abre o painel de configurações
    await appearanceSettings.open();
    await expect(appearanceSettings.dialog).toBeVisible();

    const fileInput = await appearanceSettings.backgroundImageInput();

    const image = {
      name: "background-image.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSu",
        "base64",
      ),
    };
    // Clica no botão de adicionar imagem de fundo e seleciona uma imagem
    await fileInput.setInputFiles(image);

    // Verifica se a imagem de fundo foi adicionada
    await expect(html).toHaveAttribute("data-has-background", "true");
    const backgroundLayer = newtabPage.locator(
      "[data-slot='background-layer']",
    );
    await expect(backgroundLayer).toHaveCount(1);

    const backgroundImageSelect =
      await appearanceSettings.backgroundImageSelect();
    const backgroundImageChange =
      await appearanceSettings.backgroundImageChange();
    const backgroundImageRemove =
      await appearanceSettings.backgroundImageRemove();
    await expect(backgroundImageSelect).not.toBeVisible();
    await expect(backgroundImageChange).toBeVisible();
    await expect(backgroundImageRemove).toBeVisible();

    // Clica no botão de alterar imagem de fundo e seleciona uma nova imagem
    await fileInput.setInputFiles({ ...image, name: "background-image-2.png" });

    // Verifica se a imagem de fundo foi alterada
    await expect(html).toHaveAttribute("data-has-background", "true");
    await expect(backgroundLayer).toHaveCount(1);

    // Clica no botão de remover imagem
    await backgroundImageRemove.click();

    // Verifica se a imagem de fundo foi removida
    await expect(backgroundImageRemove).not.toBeVisible();
    await expect(backgroundImageChange).not.toBeVisible();
    await expect(fileInput).toBeVisible();

    await expect(html).toHaveAttribute("data-has-background", "false");
    await expect(backgroundLayer).toHaveCount(0);
    await expect(backgroundImageSelect).toBeVisible();
    await expect(backgroundImageChange).not.toBeVisible();
    await expect(backgroundImageRemove).not.toBeVisible();
  });
});
