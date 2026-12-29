import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Shortcut, ShortcutGroup } from "@/app/config/shortcuts";
import { ShortcutGroupCard } from "@/features/shortcuts/shortcut-group-card";
import { renderWithShortcutsContext } from "./shortcuts-test-utils";

const workGroup: ShortcutGroup = { id: "work", title: "Trabalho" };

const manyShortcuts: readonly Shortcut[] = [
  { id: "1", title: "GitHub", url: "https://github.com/", groupId: "work" },
  { id: "2", title: "Jira", url: "https://jira.example.com/", groupId: "work" },
  { id: "3", title: "Linear", url: "https://linear.app/", groupId: "work" },
  { id: "4", title: "Slack", url: "https://slack.com/", groupId: "work" },
  { id: "5", title: "Figma", url: "https://figma.com/", groupId: "work" },
  {
    id: "bad",
    title: "Inválido",
    url: "javascript:alert(1)",
    groupId: "work",
  },
];

describe("ShortcutGroupCard", () => {
  it("exibe ícone de pasta quando vazio e abre o grupo ao clicar", async () => {
    const user = userEvent.setup();
    const { container, actions } = renderWithShortcutsContext(
      <ShortcutGroupCard group={workGroup} />,
    );

    expect(
      container.querySelectorAll('[data-slot="shortcut-icon"]'),
    ).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Trabalho" }));
    expect(actions.openGroup).toHaveBeenCalledWith("work");
  });

  it("oculta o menu de ações no modo isDragOverlay preservando a prévia 2x2", () => {
    const { container } = renderWithShortcutsContext(
      <ShortcutGroupCard group={workGroup} isDragOverlay={true} />,
      {
        data: {
          shortcutsByGroup: new Map([["work", manyShortcuts]]),
        },
      },
    );

    expect(
      container.querySelectorAll('[data-slot="shortcut-icon"]'),
    ).toHaveLength(4);
    expect(
      screen.queryByRole("button", { name: /Ações do grupo/ }),
    ).not.toBeInTheDocument();
  });

  it("exibe prévia 2x2 limitada a 4 atalhos válidos e sinaliza alvo de drop", () => {
    const { container } = renderWithShortcutsContext(
      <ShortcutGroupCard group={workGroup} isDropTarget={true} />,
      {
        data: {
          shortcutsByGroup: new Map([["work", manyShortcuts]]),
        },
      },
    );

    expect(
      container.querySelectorAll('[data-slot="shortcut-icon"]'),
    ).toHaveLength(4);
    expect(container.firstElementChild).toHaveAttribute(
      "data-drop-target",
      "true",
    );
  });

  it("exibe menu no hover/foco e aciona ações sem disparar openGroup no clique do gatilho", async () => {
    const user = userEvent.setup();
    const { actions } = renderWithShortcutsContext(
      <ShortcutGroupCard
        group={workGroup}
        canMovePrev={false}
        canMoveNext={true}
      />,
      {
        data: {
          shortcutsByGroup: new Map([["work", manyShortcuts]]),
        },
      },
    );

    const menuTrigger = screen.getByRole("button", {
      name: "Ações do grupo Trabalho",
    });
    expect(menuTrigger).toHaveClass(
      "opacity-0",
      "group-hover/card:opacity-100",
    );

    await user.click(menuTrigger);
    expect(actions.openGroup).not.toHaveBeenCalled();
    expect(
      await screen.findByRole("menuitem", { name: "Mover para esquerda" }),
    ).toHaveAttribute("aria-disabled", "true");

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });
    expect(menuTrigger).toHaveFocus();

    await user.click(menuTrigger);
    await user.click(await screen.findByRole("menuitem", { name: "Abrir" }));
    expect(actions.openGroup).toHaveBeenCalledWith("work");

    await user.click(menuTrigger);
    await user.click(
      await screen.findByRole("menuitem", { name: "Mover para direita" }),
    );
    expect(actions.moveGroupNext).toHaveBeenCalledWith("work");

    await user.click(menuTrigger);
    await user.click(await screen.findByRole("menuitem", { name: "Renomear" }));
    expect(actions.openRenameGroup).toHaveBeenCalledWith(workGroup);

    await user.click(menuTrigger);
    await user.click(await screen.findByRole("menuitem", { name: "Excluir" }));
    expect(actions.requestDeleteGroup).toHaveBeenCalledWith(workGroup);
  });
});
