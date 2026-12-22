import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_SHORTCUTS } from "@/app/config/shortcuts";
import { createDefaultUserSettings } from "@/app/settings/schema";
import { SettingsProvider } from "@/app/settings/settings-context";
import { App } from "@/entrypoints/newtab/App";
import * as storage from "@/platform/storage";

describe("App (shell da nova aba)", () => {
  it("aguarda a hidratação antes de renderizar views e evita flash dos padrões", async () => {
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

    expect(screen.queryByRole("button", { name: "Início" })).toBeNull();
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

  it("renderiza o SidebarRail com Início ativa, exibe tooltip no hover e renderiza a HomeView", async () => {
    const user = userEvent.setup();

    render(
      <SettingsProvider>
        <App />
      </SettingsProvider>,
    );

    const homeButton = await screen.findByRole("button", { name: "Início" });
    expect(homeButton).toHaveAttribute("aria-current", "page");

    const clock = screen.getByRole("region", { name: "Relógio e data" });
    const search = screen.getByRole("search", { name: "Pesquisa na web" });
    const shortcuts = screen.getAllByRole("link");

    expect(clock).toBeInTheDocument();
    expect(search).toBeInTheDocument();
    expect(shortcuts).toHaveLength(DEFAULT_SHORTCUTS.length);

    // Garante ordem no DOM: Relógio -> Barra de pesquisa -> Atalhos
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

    await user.hover(homeButton);
    expect(await screen.findByText("Início")).toBeInTheDocument();
  });

  it("não grava no storage ao clicar na view que já está ativa", async () => {
    const user = userEvent.setup();
    const updateSpy = vi.spyOn(storage, "updateSettings");

    render(
      <SettingsProvider>
        <App />
      </SettingsProvider>,
    );

    const homeButton = await screen.findByRole("button", { name: "Início" });
    await user.click(homeButton);

    expect(updateSpy).not.toHaveBeenCalled();
    updateSpy.mockRestore();
  });

  it("carrega views e atalhos persistidos do storage via SettingsProvider", async () => {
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

  it("respeita lista vazia de views habilitadas salva no storage", async () => {
    await storage.saveSettings({
      ...createDefaultUserSettings(),
      views: {
        enabled: [],
        lastActiveId: null,
      },
    });

    render(
      <SettingsProvider>
        <App />
      </SettingsProvider>,
    );

    expect(
      await screen.findByText("Nenhuma view ativa configurada."),
    ).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
