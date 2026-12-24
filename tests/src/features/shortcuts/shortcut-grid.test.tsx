import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  DEFAULT_SHORTCUTS,
  type Shortcut,
  type ShortcutGroup,
} from "@/app/config/shortcuts";
import { ShortcutsGrid } from "@/features/shortcuts/shortcut-grid";

describe("ShortcutsGrid", () => {
  it("exibe os 6 atalhos padrão como links na aba atual", () => {
    render(<ShortcutsGrid shortcuts={DEFAULT_SHORTCUTS} />);

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(DEFAULT_SHORTCUTS.length);

    for (const shortcut of DEFAULT_SHORTCUTS) {
      const link = screen.getByRole("link", { name: shortcut.title });
      expect(link).toHaveAttribute("href", new URL(shortcut.url).href);
      expect(link).not.toHaveAttribute("target");
    }
  });

  it("permite percorrer todos os atalhos por teclado com Tab", async () => {
    const user = userEvent.setup();

    render(<ShortcutsGrid shortcuts={DEFAULT_SHORTCUTS} />);

    for (const shortcut of DEFAULT_SHORTCUTS) {
      await user.tab();
      expect(screen.getByRole("link", { name: shortcut.title })).toHaveFocus();
    }
  });

  it("renderiza sem erros quando a lista de atalhos está vazia", () => {
    render(<ShortcutsGrid shortcuts={[]} />);

    expect(screen.getByRole("region", { name: "Atalhos" })).toBeInTheDocument();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("ignora URLs perigosas e exibe títulos com HTML estritamente como texto puro", () => {
    const { container } = render(
      <ShortcutsGrid
        shortcuts={[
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
        ]}
      />,
    );

    expect(
      screen.queryByRole("link", { name: "Malicioso" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "<script>alert(1)</script>" }),
    ).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
  });

  it("exibe pastas antes dos atalhos sem grupo e mantém Adicionar atalho e Novo grupo fixos ao final", async () => {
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
    const onAddShortcut = vi.fn();
    const onAddGroup = vi.fn();
    const onOpenGroup = vi.fn();

    render(
      <ShortcutsGrid
        shortcuts={rootShortcuts}
        groups={groups}
        shortcutsByGroup={shortcutsByGroup}
        onAddShortcut={onAddShortcut}
        onAddGroup={onAddGroup}
        onOpenGroup={onOpenGroup}
      />,
    );

    const listItems = screen.getAllByRole("listitem");
    expect(listItems).toHaveLength(5);
    expect(listItems[0]).toHaveTextContent("Trabalho");
    expect(listItems[1]).toHaveTextContent("Estudos");
    expect(listItems[2]).toHaveTextContent("GitHub");
    expect(
      within(listItems[3] as HTMLElement).getByRole("button", {
        name: "Adicionar atalho",
      }),
    ).toBeInTheDocument();
    expect(
      within(listItems[4] as HTMLElement).getByRole("button", {
        name: "Novo grupo",
      }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Trabalho" }));
    expect(onOpenGroup).toHaveBeenCalledWith("work");

    await user.click(screen.getByRole("button", { name: "Adicionar atalho" }));
    expect(onAddShortcut).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Novo grupo" }));
    expect(onAddGroup).toHaveBeenCalledTimes(1);
  });

  it("substitui a grade principal pela visão da pasta com menu de ações no cabeçalho e apenas Adicionar ao final", async () => {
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
    const onCloseGroup = vi.fn();
    const onRenameGroup = vi.fn();
    const onDeleteGroup = vi.fn();

    render(
      <ShortcutsGrid
        shortcuts={workShortcuts}
        groups={[workGroup]}
        activeGroup={workGroup}
        onAddShortcut={vi.fn()}
        onAddGroup={vi.fn()}
        onCloseGroup={onCloseGroup}
        onRenameGroup={onRenameGroup}
        onDeleteGroup={onDeleteGroup}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Trabalho" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Novo grupo" }),
    ).not.toBeInTheDocument();

    const listItems = screen.getAllByRole("listitem");
    expect(listItems).toHaveLength(2);
    expect(listItems[0]).toHaveTextContent("Jira");
    expect(listItems[1]).toHaveTextContent("Adicionar");

    await user.click(screen.getByRole("button", { name: "Voltar" }));
    expect(onCloseGroup).toHaveBeenCalledTimes(1);

    const headerMenuTrigger = screen.getByRole("button", {
      name: "Ações do grupo Trabalho",
    });
    await user.click(headerMenuTrigger);
    await user.click(
      await screen.findByRole("menuitem", { name: "Renomear grupo" }),
    );
    expect(onRenameGroup).toHaveBeenCalledWith(workGroup);

    await user.click(headerMenuTrigger);
    await user.click(
      await screen.findByRole("menuitem", { name: "Excluir grupo" }),
    );
    expect(onDeleteGroup).toHaveBeenCalledWith(workGroup);
  });
});
