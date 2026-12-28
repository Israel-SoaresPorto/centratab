import type { Locator, Page } from "@playwright/test";

export class SettingsPanelPage {
  readonly triggerButton: Locator;
  readonly dialog: Locator;

  constructor(private readonly page: Page) {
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
