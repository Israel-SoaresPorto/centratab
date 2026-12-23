import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { createDefaultUserSettings } from "@/app/settings/schema";
import {
  SettingsProvider,
  useSettings,
} from "@/features/settings/settings-context";
import { loadSettings, saveSettings } from "@/platform/storage";

function SettingsConsumer() {
  const { settings, isLoaded, updateSettings, resetSettings } = useSettings();

  return (
    <div>
      <span data-testid="loaded">{String(isLoaded)}</span>
      <span data-testid="theme">{settings.appearance.theme}</span>
      <span data-testid="shortcuts-count">{settings.shortcuts.length}</span>
      <button
        type="button"
        onClick={() => {
          void updateSettings((current) => ({
            ...current,
            appearance: {
              ...current.appearance,
              theme: "dracula",
            },
          }));
        }}
      >
        Aplicar Dracula
      </button>
      <button
        type="button"
        onClick={() => {
          void resetSettings();
        }}
      >
        Resetar
      </button>
    </div>
  );
}

describe("SettingsProvider e useSettings", () => {
  it("inicia com padrões da v1 e hidrata dados salvos no storage", async () => {
    await saveSettings({
      ...createDefaultUserSettings(),
      shortcuts: [
        {
          id: "custom",
          title: "Exemplo",
          url: "https://example.com",
          groupId: null,
        },
      ],
      appearance: {
        ...createDefaultUserSettings().appearance,
        theme: "nord",
      },
    });

    render(
      <SettingsProvider>
        <SettingsConsumer />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("loaded")).toHaveTextContent("true");
    });

    expect(screen.getByTestId("theme")).toHaveTextContent("nord");
    expect(screen.getByTestId("shortcuts-count")).toHaveTextContent("1");
  });

  it("persiste atualizações e restaura padrões via resetSettings", async () => {
    const user = userEvent.setup();

    render(
      <SettingsProvider>
        <SettingsConsumer />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("loaded")).toHaveTextContent("true");
    });

    await user.click(screen.getByRole("button", { name: "Aplicar Dracula" }));

    expect(screen.getByTestId("theme")).toHaveTextContent("dracula");
    await waitFor(async () => {
      expect((await loadSettings()).appearance.theme).toBe("dracula");
    });

    await user.click(screen.getByRole("button", { name: "Resetar" }));

    expect(screen.getByTestId("theme")).toHaveTextContent("clean-minimal");
    await waitFor(async () => {
      expect((await loadSettings()).appearance.theme).toBe("clean-minimal");
    });
  });

  it("sincroniza automaticamente quando o storage muda externamente", async () => {
    render(
      <SettingsProvider>
        <SettingsConsumer />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("loaded")).toHaveTextContent("true");
    });

    await act(async () => {
      await saveSettings({
        ...createDefaultUserSettings(),
        appearance: {
          ...createDefaultUserSettings().appearance,
          theme: "midnight",
        },
      });
    });

    expect(screen.getByTestId("theme")).toHaveTextContent("midnight");
  });

  it("fornece padrões da v1 mesmo quando useSettings é usado fora do provider", () => {
    render(<SettingsConsumer />);

    expect(screen.getByTestId("loaded")).toHaveTextContent("true");
    expect(screen.getByTestId("theme")).toHaveTextContent("clean-minimal");
  });
});
