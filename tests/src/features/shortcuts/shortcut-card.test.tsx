import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Shortcut, ShortcutGroup } from "@/app/config/shortcuts";
import { ShortcutCard } from "@/features/shortcuts/shortcut-card";
import { renderWithShortcutsContext } from "./shortcuts-test-utils";

const sampleGroups: readonly ShortcutGroup[] = [
  { id: "work", title: "Trabalho" },
  { id: "study", title: "Estudos" },
];

const rootShortcut: Shortcut = {
  id: "s1",
  title: "GitHub",
  url: "https://github.com/",
  groupId: null,
};

const groupedShortcut: Shortcut = {
  id: "s2",
  title: "Jira",
  url: "https://jira.example.com/",
  groupId: "work",
};

describe("ShortcutCard", () => {
  it("renderiza link limpo sem menu no modo isDragOverlay e ignora URL perigosa", () => {
    const { rerender, container } = renderWithShortcutsContext(
      <ShortcutCard shortcut={rootShortcut} isDragOverlay={true} />,
    );

    const link = screen.getByRole("link", { name: "GitHub" });
    expect(link).toHaveAttribute("href", "https://github.com/");
    expect(link).toHaveAttribute("draggable", "false");
    expect(
      screen.queryByRole("button", { name: /Ações de/ }),
    ).not.toBeInTheDocument();

    rerender(
      <ShortcutCard
        shortcut={{ ...rootShortcut, url: "javascript:alert(1)" }}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("mantém o link ativo e exibe menu no hover/foco acionando editar, mover e excluir diretamente", async () => {
    const user = userEvent.setup();
    const { actions } = renderWithShortcutsContext(
      <ShortcutCard
        shortcut={rootShortcut}
        canMovePrev={false}
        canMoveNext={true}
      />,
      { data: { groups: sampleGroups } },
    );

    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/",
    );

    const menuTrigger = screen.getByRole("button", {
      name: "Ações de GitHub",
    });
    expect(menuTrigger).toHaveClass(
      "opacity-0",
      "group-hover/card:opacity-100",
    );

    // Verifica item desabilitado no limite e fechamento com Esc devolvendo foco
    await user.click(menuTrigger);
    expect(
      await screen.findByRole("menuitem", { name: "Mover para esquerda" }),
    ).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
    expect(menuTrigger).toHaveFocus();

    // Editar
    await user.click(menuTrigger);
    await user.click(await screen.findByRole("menuitem", { name: "Editar" }));
    expect(actions.openEditShortcut).toHaveBeenCalledWith(rootShortcut);

    // Mover para direita
    await user.click(menuTrigger);
    await user.click(
      await screen.findByRole("menuitem", { name: "Mover para direita" }),
    );
    expect(actions.moveShortcutNext).toHaveBeenCalledWith("s1");

    // Mover para grupo
    await user.click(menuTrigger);
    expect(
      screen.queryByRole("menuitem", { name: "Início (sem grupo)" }),
    ).not.toBeInTheDocument();
    await user.click(await screen.findByRole("menuitem", { name: "Trabalho" }));
    expect(actions.moveShortcutToGroup).toHaveBeenCalledWith("s1", "work");

    // Excluir
    await user.click(menuTrigger);
    await user.click(await screen.findByRole("menuitem", { name: "Excluir" }));
    expect(actions.deleteShortcut).toHaveBeenCalledWith("s1");
  });

  it("exibe opção 'Início (sem grupo)' e oculta o grupo atual para atalhos agrupados", async () => {
    const user = userEvent.setup();
    const { actions } = renderWithShortcutsContext(
      <ShortcutCard shortcut={groupedShortcut} />,
      { data: { groups: sampleGroups } },
    );

    await user.click(screen.getByRole("button", { name: "Ações de Jira" }));
    expect(
      screen.queryByRole("menuitem", { name: "Trabalho" }),
    ).not.toBeInTheDocument();
    expect(
      await screen.findByRole("menuitem", { name: "Estudos" }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("menuitem", { name: "Início (sem grupo)" }),
    );
    expect(actions.moveShortcutToGroup).toHaveBeenCalledWith("s2", null);
  });
});
