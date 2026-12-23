import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_SHORTCUTS } from "@/app/config/shortcuts";
import { createDefaultUserSettings } from "@/app/settings/schema";
import { App } from "@/entrypoints/newtab/App";
import { SettingsProvider } from "@/features/settings/settings-context";
import * as storage from "@/platform/storage";

describe("App (tela Início da nova aba)", () => {
  it("aguarda a hidratação do storage antes de renderizar os atalhos", async () => {
    let resolveLoad!: (
      value: ReturnType<typeof createDefaultUserSettings>,
    ) => void;
    const loadSpy = vi.spyOn(storage, "loadSettings").mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveLoad = resolve;
        }),
    );

    render(
      <SettingsProvider>
        <App />
      </SettingsProvider>,
    );

    expect(screen.queryAllByRole("link")).toHaveLength(0);

    resolveLoad({
      ...createDefaultUserSettings(),
      shortcuts: [
        {
          id: "saved-1",
          title: "Salvo",
          url: "https://example.com",
          groupId: null,
        },
      ],
    });

    expect(
      await screen.findByRole("link", { name: /Salvo/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(1);

    loadSpy.mockRestore();
  });

  it("renderiza relógio, barra de pesquisa e grade de atalhos na ordem esperada", async () => {
    render(
      <SettingsProvider>
        <App />
      </SettingsProvider>,
    );

    const clock = await screen.findByRole("region", { name: "Relógio e data" });
    const search = screen.getByRole("search", { name: "Pesquisa na web" });
    const shortcuts = screen.getAllByRole("link");

    expect(clock).toBeInTheDocument();
    expect(search).toBeInTheDocument();
    expect(shortcuts).toHaveLength(DEFAULT_SHORTCUTS.length);

    const firstShortcut = shortcuts[0];
    expect(firstShortcut).toBeDefined();
    if (!firstShortcut) {
      throw new Error("Esperado ao menos um atalho renderizado.");
    }

    expect(
      clock.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      search.compareDocumentPosition(firstShortcut) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("carrega atalhos persistidos do storage via SettingsProvider", async () => {
    await storage.saveSettings({
      ...createDefaultUserSettings(),
      shortcuts: [
        {
          id: "custom-1",
          title: "Documentação",
          url: "https://developer.mozilla.org",
          groupId: null,
        },
      ],
    });

    render(
      <SettingsProvider>
        <App />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(screen.getAllByRole("link")).toHaveLength(1);
    });

    expect(screen.getByRole("link", { name: /Documentação/i })).toHaveAttribute(
      "href",
      "https://developer.mozilla.org/",
    );
  });

  it("oculta o relógio quando features.clock está desativado no storage", async () => {
    await storage.saveSettings({
      ...createDefaultUserSettings(),
      features: {
        clock: false,
      },
    });

    render(
      <SettingsProvider>
        <App />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(
        screen.queryByRole("region", { name: "Relógio e data" }),
      ).not.toBeInTheDocument();
    });

    expect(
      screen.getByRole("search", { name: "Pesquisa na web" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(DEFAULT_SHORTCUTS.length);
  });
});
