import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import * as appearanceHook from "@/features/appearance/use-appearance";
import { SettingsProvider } from "@/features/settings/settings-context";
import { SettingsPanel } from "@/features/settings/settings-panel";
import * as backgroundStorage from "@/platform/background-storage";
import { loadSettings } from "@/platform/storage";
import { PanelProvider } from "@/shared/components/expandable-panel/panel-context";
import { TooltipProvider } from "@/shared/components/ui/tooltip";

function renderSettingsPanel() {
  return render(
    <SettingsProvider>
      <PanelProvider>
        <TooltipProvider>
          <SettingsPanel />
        </TooltipProvider>
      </PanelProvider>
    </SettingsProvider>,
  );
}

async function openSettingsSheet(user: ReturnType<typeof userEvent.setup>) {
  const trigger = screen.getByRole("button", { name: "Configurações" });
  await user.click(trigger);

  const dialog = await screen.findByRole("dialog", {
    name: "Configurações",
  });
  return dialog;
}

describe("features/settings/SettingsPanel", () => {
  it("abre o painel lateral (Sheet) e alterna features.clock persistindo a preferência no storage", async () => {
    const user = userEvent.setup();
    renderSettingsPanel();

    const dialog = await openSettingsSheet(user);
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute("data-slot", "sheet-content");

    const clockSwitch = await screen.findByRole("switch", { name: "Relógio" });
    expect(screen.getByText("Relógio")).toHaveAttribute(
      "for",
      "settings-clock-switch",
    );
    expect(
      document.getElementById("settings-clock-switch"),
    ).toBeInTheDocument();
    expect(clockSwitch).toHaveAccessibleDescription(
      "Exibe a hora e a data na tela inicial.",
    );
    expect(clockSwitch).toBeChecked();

    await user.click(clockSwitch);

    await waitFor(() => {
      expect(clockSwitch).not.toBeChecked();
    });
    expect((await loadSettings()).features.clock).toBe(false);

    await user.click(clockSwitch);

    await waitFor(() => {
      expect(clockSwitch).toBeChecked();
    });
    expect((await loadSettings()).features.clock).toBe(true);
  });

  it("aplica presets de tipografia e densidade ao trocar tema e permite ajuste manual posterior", async () => {
    const user = userEvent.setup();
    renderSettingsPanel();

    await openSettingsSheet(user);

    expect(
      await screen.findByText(
        "Dracula e Midnight permanecem sempre no modo escuro.",
      ),
    ).toBeInTheDocument();

    // Seleciona Dracula -> aplica preset mono + compact
    await user.click(screen.getByRole("button", { name: /Dracula/i }));

    await waitFor(async () => {
      const saved = await loadSettings();
      expect(saved.appearance.theme).toBe("dracula");
      expect(saved.appearance.fontFamily).toBe("mono");
      expect(saved.appearance.density).toBe("compact");
    });

    // Seleciona Soft Paper -> aplica preset serif + spacious
    await user.click(screen.getByRole("button", { name: /Soft Paper/i }));

    await waitFor(async () => {
      const saved = await loadSettings();
      expect(saved.appearance.theme).toBe("soft-paper");
      expect(saved.appearance.fontFamily).toBe("serif");
      expect(saved.appearance.density).toBe("spacious");
    });

    // Usuário sobrescreve manualmente modo de cor, tipografia, escala e densidade
    await user.click(screen.getByRole("button", { name: "Claro" }));
    await user.click(screen.getByRole("button", { name: /Sans-Serif/i }));
    await user.click(screen.getByRole("button", { name: "Grande" }));
    await user.click(screen.getByRole("button", { name: "Compacto" }));

    await waitFor(async () => {
      const saved = await loadSettings();
      expect(saved.appearance).toEqual({
        theme: "soft-paper",
        colorMode: "light",
        fontFamily: "sans",
        fontScale: "lg",
        density: "compact",
        hasBackgroundImage: false,
      });
    });
  });

  it("permite definir e remover imagem de fundo local e exibe erro para arquivo inválido", async () => {
    const saveBgSpy = vi
      .spyOn(backgroundStorage, "saveBackgroundImage")
      .mockResolvedValue();
    const deleteBgSpy = vi
      .spyOn(backgroundStorage, "deleteBackgroundImage")
      .mockResolvedValue();
    const notifySpy = vi
      .spyOn(appearanceHook, "notifyBackgroundImageChanged")
      .mockImplementation(() => {});

    const user = userEvent.setup();
    renderSettingsPanel();

    await openSettingsSheet(user);

    const fileInput = await screen.findByLabelText(
      "Selecionar imagem de fundo",
    );

    // Arquivo inválido exibe alerta e não tenta salvar
    const invalidFile = new File(["<svg></svg>"], "vector.svg", {
      type: "image/svg+xml",
    });
    fireEvent.change(fileInput, { target: { files: [invalidFile] } });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /Formato de imagem não suportado/i,
    );
    expect(saveBgSpy).not.toHaveBeenCalled();
    expect((await loadSettings()).appearance.hasBackgroundImage).toBe(false);

    // Arquivo válido persiste no IndexedDB e atualiza settings
    const validFile = new File(["png-bytes"], "wallpaper.png", {
      type: "image/png",
    });
    fireEvent.change(fileInput, { target: { files: [validFile] } });

    await waitFor(() => {
      expect(saveBgSpy).toHaveBeenCalledWith(validFile);
      expect(notifySpy).toHaveBeenCalledTimes(1);
    });

    await waitFor(async () => {
      expect((await loadSettings()).appearance.hasBackgroundImage).toBe(true);
    });

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    const removeButton = await screen.findByRole("button", {
      name: "Remover imagem",
    });
    await user.click(removeButton);

    await waitFor(() => {
      expect(deleteBgSpy).toHaveBeenCalledTimes(1);
      expect(notifySpy).toHaveBeenCalledTimes(2);
    });

    await waitFor(async () => {
      expect((await loadSettings()).appearance.hasBackgroundImage).toBe(false);
    });

    expect(
      screen.queryByRole("button", { name: "Remover imagem" }),
    ).not.toBeInTheDocument();
  });
});
