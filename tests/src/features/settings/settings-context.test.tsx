import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { createDefaultUserSettings } from "@/app/settings/schema";
import {
  SettingsProvider,
  useSettings,
} from "@/features/settings/settings-context";
import * as storage from "@/platform/storage";

function SettingsConsumer({ onError }: { onError?: (error: unknown) => void }) {
  const { settings, isLoaded, updateSettings, resetSettings } = useSettings();

  return (
    <div>
      <span data-testid="loaded">{String(isLoaded)}</span>
      <span data-testid="theme">{settings.appearance.theme}</span>
      <span data-testid="density">{settings.appearance.density}</span>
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
          })).catch((error: unknown) => onError?.(error));
        }}
      >
        Aplicar Dracula
      </button>
      <button
        type="button"
        onClick={() => {
          void updateSettings((current) => ({
            ...current,
            appearance: {
              ...current.appearance,
              density: "compact",
            },
          })).catch((error: unknown) => onError?.(error));
        }}
      >
        Aplicar Compacto
      </button>
      <button
        type="button"
        onClick={() => {
          void resetSettings().catch((error: unknown) => onError?.(error));
        }}
      >
        Resetar
      </button>
    </div>
  );
}

describe("SettingsProvider e useSettings", () => {
  it("inicia com padrões da v1 e hidrata dados salvos no storage", async () => {
    await storage.saveSettings({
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
      expect((await storage.loadSettings()).appearance.theme).toBe("dracula");
    });

    await user.click(screen.getByRole("button", { name: "Resetar" }));

    expect(screen.getByTestId("theme")).toHaveTextContent("clean-minimal");
    await waitFor(async () => {
      expect((await storage.loadSettings()).appearance.theme).toBe(
        "clean-minimal",
      );
    });
  });

  it("preserva todas as alterações em atualizações rápidas consecutivas", async () => {
    const user = userEvent.setup();

    render(
      <SettingsProvider>
        <SettingsConsumer />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("loaded")).toHaveTextContent("true");
    });

    await Promise.all([
      user.click(screen.getByRole("button", { name: "Aplicar Dracula" })),
      user.click(screen.getByRole("button", { name: "Aplicar Compacto" })),
    ]);

    await waitFor(async () => {
      const persisted = await storage.loadSettings();
      expect(persisted.appearance.theme).toBe("dracula");
      expect(persisted.appearance.density).toBe("compact");
    });

    expect(screen.getByTestId("theme")).toHaveTextContent("dracula");
    expect(screen.getByTestId("density")).toHaveTextContent("compact");
  });

  it("reverte a atualização otimista quando a persistência falha", async () => {
    const user = userEvent.setup();
    const onError = vi.fn();

    render(
      <SettingsProvider>
        <SettingsConsumer onError={onError} />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("loaded")).toHaveTextContent("true");
    });

    const updateSpy = vi
      .spyOn(storage, "updateSettings")
      .mockRejectedValueOnce(new Error("Cota excedida"));

    await user.click(screen.getByRole("button", { name: "Aplicar Dracula" }));

    await waitFor(() => {
      expect(onError).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(screen.getByTestId("theme")).toHaveTextContent("clean-minimal");
    });

    updateSpy.mockRestore();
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
      await storage.saveSettings({
        ...createDefaultUserSettings(),
        appearance: {
          ...createDefaultUserSettings().appearance,
          theme: "midnight",
        },
      });
    });

    expect(screen.getByTestId("theme")).toHaveTextContent("midnight");
  });

  it("lança erro quando useSettings é usado fora do SettingsProvider", () => {
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    expect(() => render(<SettingsConsumer />)).toThrow(
      "useSettings deve ser utilizado dentro de SettingsProvider.",
    );

    consoleErrorSpy.mockRestore();
  });
});
