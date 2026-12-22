import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { DEFAULT_SHORTCUTS } from "@/app/config/home";
import { App } from "@/entrypoints/newtab/App";

describe("App (shell da nova aba)", () => {
  it("renderiza o SidebarRail com Início ativa, exibe tooltip no hover e renderiza a HomeView", async () => {
    const user = userEvent.setup();

    render(<App />);

    const homeButton = screen.getByRole("button", { name: "Início" });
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

    expect(
      screen.getByRole("region", { name: "Relógio e data" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(DEFAULT_SHORTCUTS.length);

    await user.hover(homeButton);
    expect(await screen.findByText("Início")).toBeInTheDocument();
  });

  it("renderiza estado vazio seguro quando nenhuma view está ativa", () => {
    render(<App views={[]} />);

    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(
      screen.getByText("Nenhuma view ativa configurada."),
    ).toBeInTheDocument();
  });
});
