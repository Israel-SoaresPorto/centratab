import type { Locator, Page } from "@playwright/test";
import { SettingsPanelPage } from "./settings-panel.page";

export class FeaturesSettingsPage extends SettingsPanelPage {
  readonly clockSwitch: Locator;

  constructor(page: Page) {
    super(page);
    this.clockSwitch = this.dialog.getByRole("switch", { name: /Relógio/i });
  }

  async toggleClock(): Promise<void> {
    await this.clockSwitch.click();
  }
}
