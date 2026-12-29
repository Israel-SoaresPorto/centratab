import type { Locator, Page } from "@playwright/test";

export class SettingsPanelPage {
  readonly page: Page;
  readonly triggerButton: Locator;
  readonly dialog: Locator;

  constructor(page: Page) {
    this.page = page;
    this.triggerButton = page.getByRole("button", { name: "Configurações" });
    this.dialog = page.getByRole("dialog", { name: "Configurações" });
  }

  async open(): Promise<void> {
    await this.triggerButton.click();
    await this.dialog.waitFor({ state: "visible" });
  }

  async close(): Promise<void> {
    await this.page.keyboard.press("Escape");
    await this.dialog.waitFor({ state: "hidden" });
  }
}
