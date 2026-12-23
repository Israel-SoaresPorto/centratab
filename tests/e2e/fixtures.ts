import path from "node:path";
import { test as base, chromium, type BrowserContext, type Page } from "@playwright/test";

export const test = base.extend<{
  context: BrowserContext;
  extensionId: string;
  newtabPage: Page;
}>({
  context: async ({}, use) => {
    const extensionPath = path.resolve(".output/chrome-mv3");
    const context = await chromium.launchPersistentContext("", {
      channel: "chromium",
      args: [
        `--disable-extensions-except=${extensionPath}`,
        `--load-extension=${extensionPath}`,
      ],
    });

    await use(context);
    await context.close();
  },

  newtabPage: async ({ context }, use) => {
    const page = await context.newPage();

    // Opcional: falhar automaticamente se houver erro não tratado na página
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("chrome://newtab");
    await use(page);

    if (errors.length > 0) {
      throw new Error(`Erros de runtime na nova aba:\n${errors.join("\n")}`);
    }
  },

  extensionId: async ({ newtabPage }, use) => {
    const origin = await newtabPage.evaluate(() => window.location.origin);
    // origin será "chrome-extension://<id>"
    const extensionId = new URL(origin).host;
    await use(extensionId);
  },
});

export { expect } from "@playwright/test";