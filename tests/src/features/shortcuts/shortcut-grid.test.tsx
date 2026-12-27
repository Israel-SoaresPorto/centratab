import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import {
  DEFAULT_SHORTCUTS,
  type Shortcut,
  type ShortcutGroup,
} from "@/app/config/shortcuts";
import { ShortcutsGrid } from "@/features/shortcuts/shortcut-grid";
import { renderWithShortcutsContext } from "./shortcuts-test-utils";

describe("ShortcutsGrid", () => {
  it("exibe os 6 atalhos padrão como links na aba atual", () => {
    renderWithShortcutsContext(<ShortcutsGrid />, {
      data: { visibleShortcuts: DEFAULT_SHORTCUTS },
    });

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(DEFAULT_SHORTCUTS.length);

    for (const shortcut of DEFAULT_SHORTCUTS) {
      const link = screen.getByRole("link", { name: shortcut.title });
      expect(link).toHaveAttribute("href", new URL(shortcut.url).href);
      expect(link).not.toHaveAttribute("target");
    }
  });

  it("permite percorrer todos os atalhos e seus botões de ação por teclado com Tab", async () => {
    const user = userEvent.setup();

    renderWithShortcutsContext(<ShortcutsGrid />, {
      data: { visibleShortcuts: DEFAULT_SHORTCUTS },
    });

    for (const shortcut of DEFAULT_SHORTCUTS) {
      await user.tab();
      expect(screen.getByRole("link", { name: shortcut.title })).toHaveFocus();
      await user.tab();
      expect(
        screen.getByRole("button", { name: `Ações de ${shortcut.title}` }),
      ).toHaveFocus();
    }
  });

  it("renderiza sem erros quando a lista de atalhos está vazia", () => {
    renderWithShortcutsContext(<ShortcutsGrid />, {
      data: { visibleShortcuts: [] },
    });

    expect(screen.getByRole("region", { name: "Atalhos" })).toBeInTheDocument();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("ignora URLs perigosas e exibe títulos com HTML estritamente como texto puro", () => {
    const { container } = renderWithShortcutsContext(<ShortcutsGrid />, {
      data: {
        visibleShortcuts: [
          {
            id: "xss-url",
            title: "Malicioso",
            url: "javascript:alert(1)",
            groupId: null,
          },
          {
            id: "xss-title",
            title: "<script>alert(1)</script>",
            url: "https://example.com",
            groupId: null,
          },
        ],
      },
    });

    expect(
      screen.queryByRole("link", { name: "Malicioso" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "<script>alert(1)</script>" }),
    ).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
  });

  it("exibe pastas antes dos atalhos sem grupo e mantém Novo Atalho e Novo grupo fixos ao final", async () => {
    const user = userEvent.setup();
    const groups: ShortcutGroup[] = [
      { id: "work", title: "Trabalho" },
      { id: "study", title: "Estudos" },
    ];
    const workShortcut: Shortcut = {
      id: "w1",
      title: "Jira",
      url: "https://jira.example.com/",
      groupId: "work",
    };
    const rootShortcuts: Shortcut[] = [
      { id: "s1", title: "GitHub", url: "https://github.com/", groupId: null },
    ];
    const shortcutsByGroup = new Map<string, Shortcut[]>([
      ["work", [workShortcut]],
    ]);

    const { actions } = renderWithShortcutsContext(<ShortcutsGrid />, {
      data: {
        visibleShortcuts: rootShortcuts,
        groups,
        shortcutsByGroup,
      },
    });

    const listItems = screen.getAllByRole("listitem");
    expect(listItems).toHaveLength(5);
    expect(listItems[0]).toHaveTextContent("Trabalho");
    expect(listItems[1]).toHaveTextContent("Estudos");
    expect(listItems[2]).toHaveTextContent("GitHub");
    expect(
      within(listItems[3] as HTMLElement).getByRole("button", {
        name: "Novo Atalho",
      }),
    ).toBeInTheDocument();
    expect(
      within(listItems[4] as HTMLElement).getByRole("button", {
        name: "Novo grupo",
      }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Trabalho" }));
    expect(actions.openGroup).toHaveBeenCalledWith("work");

    await user.click(screen.getByRole("button", { name: "Novo Atalho" }));
    expect(actions.openAddShortcut).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Novo grupo" }));
    expect(actions.openAddGroup).toHaveBeenCalledTimes(1);
  });

  it("substitui a grade principal pela visão da pasta com menu de ações no cabeçalho e apenas Novo Atalho ao final", async () => {
    const user = userEvent.setup();
    const workGroup: ShortcutGroup = { id: "work", title: "Trabalho" };
    const workShortcuts: Shortcut[] = [
      {
        id: "w1",
        title: "Jira",
        url: "https://jira.example.com/",
        groupId: "work",
      },
    ];

    const { actions } = renderWithShortcutsContext(<ShortcutsGrid />, {
      data: {
        visibleShortcuts: workShortcuts,
        groups: [workGroup],
        activeGroup: workGroup,
      },
    });

    expect(
      screen.getByRole("heading", { name: "Trabalho" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Novo grupo" }),
    ).not.toBeInTheDocument();

    const listItems = screen.getAllByRole("listitem");
    expect(listItems).toHaveLength(2);
    expect(listItems[0]).toHaveTextContent("Jira");
    expect(listItems[1]).toHaveTextContent("Novo Atalho");

    await user.click(screen.getByRole("button", { name: "Voltar" }));
    expect(actions.closeGroup).toHaveBeenCalledTimes(1);

    const headerMenuTrigger = screen.getByRole("button", {
      name: "Ações do grupo Trabalho",
    });
    await user.click(headerMenuTrigger);
    await user.click(
      await screen.findByRole("menuitem", { name: "Renomear grupo" }),
    );
    expect(actions.openRenameGroup).toHaveBeenCalledWith(workGroup);

    await user.click(headerMenuTrigger);
    await user.click(
      await screen.findByRole("menuitem", { name: "Excluir grupo" }),
    );
    expect(actions.requestDeleteGroup).toHaveBeenCalledWith(workGroup);
  });

  it("usa variáveis CSS de densidade na grade e mantém integridade entre spacious e compact", () => {
    const { container } = renderWithShortcutsContext(<ShortcutsGrid />, {
      data: {
        visibleShortcuts: DEFAULT_SHORTCUTS,
        groups: [{ id: "dev", title: "Dev" }],
      },
    });

    const grid = container.querySelector('[data-slot="shortcut-grid"]');
    expect(grid).toBeInTheDocument();
    expect(grid).toHaveClass(
      "grid-cols-[repeat(auto-fill,var(--shortcut-card-width))]",
    );
    expect(grid).toHaveClass("gap-[var(--shortcut-grid-gap)]");

    document.documentElement.dataset.density = "compact";
    expect(document.documentElement.dataset.density).toBe("compact");
    expect(screen.getAllByRole("link")).toHaveLength(DEFAULT_SHORTCUTS.length);
    expect(screen.getByRole("button", { name: "Dev" })).toBeInTheDocument();

    document.documentElement.dataset.density = "spacious";
    expect(document.documentElement.dataset.density).toBe("spacious");
    delete document.documentElement.dataset.density;
  });
});
