import fs from "node:fs";
import path from "node:path";
import {
  type BrowserContext,
  test as base,
  chromium,
  type Page,
} from "@playwright/test";
import { AppearanceSettingsPage } from "./pages/appearance.page";
import { BackupSettingsPage } from "./pages/backup-settings.page";
import { FeaturesSettingsPage } from "./pages/features-settings.page";
import { SearchBarPage } from "./pages/search-bar.page";
import { SettingsPanelPage } from "./pages/settings-panel.page";
import { ShortcutsPage } from "./pages/shortcuts.page";

const EXTENSION_PATH = path.resolve(
  import.meta.dirname,
  "../../.output/chrome-mv3",
);

export interface NewTabContext {
  context: BrowserContext;
  extensionId: string;
  newtabPage: Page;
  settingsPanel: SettingsPanelPage;
  featuresSettings: FeaturesSettingsPage;
  appearanceSettings: AppearanceSettingsPage;
  backupSettings: BackupSettingsPage;
  searchBar: SearchBarPage;
  shortcuts: ShortcutsPage;
}

export const test = base.extend<NewTabContext>({
  context: async (
    { headless, viewport, userAgent, deviceScaleFactor, colorScheme, locale },
    use,
  ) => {
    const manifestPath = path.join(EXTENSION_PATH, "manifest.json");

    if (!fs.existsSync(manifestPath)) {
      throw new Error(
        `Manifesto da extensão não encontrado em ${manifestPath}. Certifique-se de que a extensão foi construída antes de executar os testes E2E.`,
      );
    }

    const context = await chromium.launchPersistentContext("", {
      channel: "chromium",
      headless,
      viewport,
      userAgent,
      deviceScaleFactor,
      colorScheme,
      locale,
      args: [
        `--disable-extensions-except=${EXTENSION_PATH}`,
        `--load-extension=${EXTENSION_PATH}`,
      ],
    });

    try {
      await use(context);
    } finally {
      await context.close();
    }
  },

  newtabPage: async ({ context }, use) => {
    const page = context.pages()[0] ?? (await context.newPage());

    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.stack ?? err.message));

    await page.goto("chrome://newtab");
    await use(page);

    if (errors.length > 0) {
      throw new Error(`Erros de runtime na nova aba:\n${errors.join("\n")}`);
    }
  },

  extensionId: async ({ newtabPage }, use) => {
    const origin = await newtabPage.evaluate(() => window.location.origin);

    if (!origin.startsWith("chrome-extension://")) {
      throw new Error(
        `A página não está sendo servida a partir de uma extensão. origin atual: ${origin}.`,
      );
    }
    // origin será "chrome-extension://<id>"
    const extensionId = new URL(origin).host;
    await use(extensionId);
  },

  settingsPanel: async ({ newtabPage }, use) => {
    const settingsPanel = new SettingsPanelPage(newtabPage);
    await use(settingsPanel);
  },

  appearanceSettings: async ({ newtabPage }, use) => {
    const appearanceSettings = new AppearanceSettingsPage(newtabPage);
    await use(appearanceSettings);
  },

  featuresSettings: async ({ newtabPage }, use) => {
    const settingsPanel = new FeaturesSettingsPage(newtabPage);
    await use(settingsPanel);
  },

  backupSettings: async ({ newtabPage }, use) => {
    const backupSettings = new BackupSettingsPage(newtabPage);
    await use(backupSettings);
  },

  searchBar: async ({ newtabPage }, use) => {
    const searchBar = new SearchBarPage(newtabPage);
    await use(searchBar);
  },

  shortcuts: async ({ newtabPage }, use) => {
    const shortcuts = new ShortcutsPage(newtabPage);
    await use(shortcuts);
  },
});

export { expect } from "@playwright/test";
