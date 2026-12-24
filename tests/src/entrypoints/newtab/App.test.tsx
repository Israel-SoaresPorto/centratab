import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DEFAULT_SHORTCUTS } from "@/app/config/shortcuts";
import { createDefaultUserSettings } from "@/app/settings/schema";
import { App } from "@/entrypoints/newtab/App";
import { SettingsProvider } from "@/features/settings/settings-context";
import { saveSettings } from "@/platform/storage";
import { PanelProvider } from "@/shared/components/expandable-panel/panel-context";

function renderApp() {
  render(
    <SettingsProvider>
      <PanelProvider>
        <App />
      </PanelProvider>
    </SettingsProvider>,
  );
}

describe("App (tela Início da nova aba)", () => {
  it("renderiza relógio, barra de pesquisa e grade de atalhos na ordem esperada", async () => {
    renderApp();

    const clock = await screen.findByRole("region", { name: "Relógio e data" });
    const search = screen.getByRole("search", { name: "Pesquisa na web" });
    const shortcuts = screen.getAllByRole("link");

    expect(clock).toBeInTheDocument();
    expect(search).toBeInTheDocument();
    expect(shortcuts).toHaveLength(DEFAULT_SHORTCUTS.length);
    expect(
      screen.getByRole("button", { name: "Adicionar atalho" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Novo grupo" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Editar atalhos" }),
    ).not.toBeInTheDocument();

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
    await saveSettings({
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

    renderApp();

    await waitFor(() => {
      expect(screen.getAllByRole("link")).toHaveLength(1);
    });

    expect(screen.getByRole("link", { name: /Documentação/i })).toHaveAttribute(
      "href",
      "https://developer.mozilla.org/",
    );
  });

  it("oculta o relógio quando features.clock está desativado no storage", async () => {
    await saveSettings({
      ...createDefaultUserSettings(),
      features: {
        clock: false,
      },
    });

    renderApp();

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

  it("bloqueia '/' ao abrir o modal pelo card Adicionar atalho", async () => {
    const user = userEvent.setup();
    renderApp();

    const searchInput = await screen.findByRole("searchbox");
    await user.click(screen.getByRole("button", { name: "Adicionar atalho" }));
    expect(
      await screen.findByRole("dialog", { name: "Adicionar atalho" }),
    ).toBeInTheDocument();

    await user.keyboard("/");
    expect(searchInput).not.toHaveFocus();
  });
});
