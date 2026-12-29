import fs from "node:fs/promises";
import type { Locator, Page } from "@playwright/test";
import { SettingsPanelPage } from "./settings-panel.page";

export interface ExportedConfigDownload {
  filename: string;
  filePath: string;
  rawJson: string;
}

export class BackupSettingsPage extends SettingsPanelPage {
  readonly section: Locator;
  readonly exportButton: Locator;
  readonly importButton: Locator;
  readonly fileInput: Locator;
  readonly statusMessage: Locator;
  readonly errorMessage: Locator;
  readonly confirmDialog: Locator;
  readonly confirmButton: Locator;
  readonly cancelButton: Locator;

  constructor(page: Page) {
    super(page);
    this.section = this.dialog.getByRole("region", { name: "Backup" });
    this.exportButton = this.section.getByRole("button", {
      name: "Exportar JSON",
    });
    this.importButton = this.section.getByRole("button", {
      name: "Importar JSON",
    });
    this.fileInput = this.section.getByLabel(
      "Importar arquivo de configurações JSON",
    );
    this.statusMessage = this.section.getByRole("status");
    this.errorMessage = this.section.getByRole("alert");
    this.confirmDialog = page.getByRole("alertdialog", {
      name: "Substituir configurações atuais?",
    });
    this.confirmButton = this.confirmDialog.getByRole("button", {
      name: "Substituir",
    });
    this.cancelButton = this.confirmDialog.getByRole("button", {
      name: "Cancelar",
    });
  }

  async exportConfig(): Promise<ExportedConfigDownload> {
    const [download] = await Promise.all([
      this.page.waitForEvent("download"),
      this.exportButton.click(),
    ]);

    const filePath = await download.path();
    if (!filePath) {
      throw new Error("Não foi possível obter o caminho do arquivo exportado.");
    }

    const rawJson = await fs.readFile(filePath, "utf-8");

    return {
      filename: download.suggestedFilename(),
      filePath,
      rawJson,
    };
  }

  async selectImportJson(
    rawJson: string,
    filename = "backup.json",
  ): Promise<void> {
    await this.fileInput.setInputFiles({
      name: filename,
      mimeType: "application/json",
      buffer: Buffer.from(rawJson, "utf-8"),
    });
  }

  async confirmImport(): Promise<void> {
    await this.confirmButton.click();
    await this.confirmDialog.waitFor({ state: "hidden" });
  }

  async cancelImport(): Promise<void> {
    await this.cancelButton.click();
    await this.confirmDialog.waitFor({ state: "hidden" });
  }
}
