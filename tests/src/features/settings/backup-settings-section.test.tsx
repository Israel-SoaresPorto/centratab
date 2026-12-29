import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { serializeSettingsForExport } from "@/app/settings/backup";
import {
  SETTINGS_SCHEMA_VERSION,
  type UserSettings,
} from "@/app/settings/schema";
import { BackupSettingsSection } from "@/features/settings/backup-settings-section";
import { SettingsProvider } from "@/features/settings/settings-context";
import { loadSettings, saveSettings } from "@/platform/storage";
import * as fileDownload from "@/shared/utils/file-download";

function createSavedSettings(): UserSettings {
  return {
    version: SETTINGS_SCHEMA_VERSION,
    features: {
      clock: false,
    },
    shortcutGroups: [{ id: "dev", title: "Desenvolvimento" }],
    shortcuts: [
      {
        id: "gh",
        title: "GitHub",
        url: "https://github.com",
        groupId: "dev",
      },
    ],
    appearance: {
      theme: "dracula",
      colorMode: "dark",
      fontFamily: "mono",
      fontScale: "lg",
      density: "compact",
      hasBackgroundImage: true,
    },
  };
}

function renderBackupSection() {
  return render(
    <SettingsProvider>
      <BackupSettingsSection />
    </SettingsProvider>,
  );
}

describe("features/settings/BackupSettingsSection", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("exporta as configurações atuais em JSON sem hasBackgroundImage", async () => {
    const saved = createSavedSettings();
    await saveSettings(saved);

    const downloadSpy = vi
      .spyOn(fileDownload, "downloadTextFile")
      .mockImplementation(() => {});

    const user = userEvent.setup();
    renderBackupSection();

    // Aguarda a hidratação do SettingsProvider antes de exportar
    await waitFor(async () => {
      expect((await loadSettings()).appearance.theme).toBe("dracula");
    });

    await user.click(screen.getByRole("button", { name: /Exportar JSON/i }));

    expect(downloadSpy).toHaveBeenCalledTimes(1);
    const [content = "", filename = ""] = downloadSpy.mock.calls[0] ?? [];
    expect(filename).toMatch(/^centratab-config-\d{4}-\d{2}-\d{2}\.json$/);
    expect(JSON.parse(content)).toEqual(
      JSON.parse(serializeSettingsForExport(saved)),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      /exportadas com sucesso/i,
    );
  });

  it("exibe erro claro ao importar JSON malformado sem abrir modal nem alterar dados", async () => {
    const saved = createSavedSettings();
    await saveSettings(saved);

    renderBackupSection();

    const fileInput = screen.getByLabelText(
      "Importar arquivo de configurações JSON",
    );
    const malformedFile = new File(["{ json quebrado"], "quebrado.json", {
      type: "application/json",
    });

    fireEvent.change(fileInput, { target: { files: [malformedFile] } });

    expect(await screen.findByRole("alert")).toHaveTextContent(/JSON válido/i);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(await loadSettings()).toEqual(saved);
  });

  it("exibe erro claro ao importar campos inválidos sem corromper os dados salvos", async () => {
    const saved = createSavedSettings();
    await saveSettings(saved);

    renderBackupSection();

    const fileInput = screen.getByLabelText(
      "Importar arquivo de configurações JSON",
    );
    const invalidPayload = JSON.stringify({
      version: 1,
      features: { clock: true },
      shortcutGroups: [],
      shortcuts: [
        {
          id: "xss",
          title: "Malicioso",
          url: "javascript:alert(1)",
          groupId: null,
        },
      ],
      appearance: {
        theme: "clean-minimal",
        colorMode: "system",
        fontFamily: "sans",
        fontScale: "md",
        density: "spacious",
      },
    });
    const invalidFile = new File([invalidPayload], "invalido.json", {
      type: "application/json",
    });

    fireEvent.change(fileInput, { target: { files: [invalidFile] } });

    expect(await screen.findByRole("alert")).toHaveTextContent(/URL inválida/i);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(await loadSettings()).toEqual(saved);
  });

  it("permite cancelar a confirmação sem sobrescrever as configurações atuais", async () => {
    const current = createSavedSettings();
    await saveSettings(current);

    const user = userEvent.setup();
    renderBackupSection();

    const backupToImport: UserSettings = {
      version: 1,
      features: { clock: true },
      shortcutGroups: [],
      shortcuts: [],
      appearance: {
        theme: "soft-paper",
        colorMode: "light",
        fontFamily: "serif",
        fontScale: "sm",
        density: "spacious",
        hasBackgroundImage: false,
      },
    };
    const validFile = new File(
      [serializeSettingsForExport(backupToImport)],
      "backup.json",
      { type: "application/json" },
    );

    const fileInput = screen.getByLabelText(
      "Importar arquivo de configurações JSON",
    );
    fireEvent.change(fileInput, { target: { files: [validFile] } });

    expect(
      await screen.findByRole("alertdialog", {
        name: "Substituir configurações atuais?",
      }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });
    expect(await loadSettings()).toEqual(current);
  });

  it("restaura todas as configurações após confirmar e preserva hasBackgroundImage local", async () => {
    const original = createSavedSettings();
    const exportedJson = serializeSettingsForExport(original);

    // Simula alteração posterior mantendo imagem de fundo local ativa
    const modified: UserSettings = {
      version: 1,
      features: { clock: true },
      shortcutGroups: [],
      shortcuts: [],
      appearance: {
        theme: "clean-minimal",
        colorMode: "light",
        fontFamily: "sans",
        fontScale: "md",
        density: "spacious",
        hasBackgroundImage: true,
      },
    };
    await saveSettings(modified);

    const user = userEvent.setup();
    renderBackupSection();

    const fileInput = screen.getByLabelText(
      "Importar arquivo de configurações JSON",
    );
    const backupFile = new File([exportedJson], "centratab-config.json", {
      type: "application/json",
    });

    fireEvent.change(fileInput, { target: { files: [backupFile] } });

    expect(
      await screen.findByRole("alertdialog", {
        name: "Substituir configurações atuais?",
      }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Substituir" }));

    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      /importadas com sucesso/i,
    );

    const persisted = await loadSettings();
    expect(persisted).toEqual({
      ...original,
      appearance: {
        ...original.appearance,
        hasBackgroundImage: true,
      },
    });
  });
});
