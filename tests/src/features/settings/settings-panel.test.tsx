import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { SettingsProvider } from "@/features/settings/settings-context";
import { SettingsPanel } from "@/features/settings/settings-panel";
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

describe("features/settings/SettingsPanel", () => {
  it("abre o painel e alterna features.clock persistindo a preferência no storage", async () => {
    const user = userEvent.setup();
    renderSettingsPanel();

    const trigger = screen.getByRole("button", { name: "Configurações" });
    await user.click(trigger);

    const dialog = await screen.findByRole("dialog", {
      name: "Configurações",
    });
    expect(dialog).toBeInTheDocument();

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
});
