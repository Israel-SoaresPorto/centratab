import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Shortcut, ShortcutGroup } from "@/app/config/shortcuts";
import { ShortcutGroupCard } from "@/features/shortcuts/shortcut-group-card";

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
  it("exibe ícone de pasta quando vazio e abre o grupo ao clicar sem menu quando sem callbacks", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();

    const { container } = render(
      <ShortcutGroupCard group={workGroup} shortcuts={[]} onOpen={onOpen} />,
    );

    expect(
      container.querySelectorAll('[data-slot="shortcut-icon"]'),
    ).toHaveLength(0);
    expect(
      screen.queryByRole("button", { name: /Ações do grupo/ }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Trabalho" }));
    expect(onOpen).toHaveBeenCalledWith("work");
  });

  it("exibe prévia 2x2 limitada a 4 atalhos válidos e sinaliza alvo de drop", () => {
    const { container } = render(
      <ShortcutGroupCard
        group={workGroup}
        shortcuts={manyShortcuts}
        isDropTarget={true}
        onOpen={vi.fn()}
      />,
    );

    expect(
      container.querySelectorAll('[data-slot="shortcut-icon"]'),
    ).toHaveLength(4);
    expect(container.firstElementChild).toHaveAttribute(
      "data-drop-target",
      "true",
    );
  });

  it("exibe menu no hover/foco e aciona ações sem disparar onOpen no clique do gatilho", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const onRename = vi.fn();
    const onDelete = vi.fn();
    const onMovePrev = vi.fn();
    const onMoveNext = vi.fn();

    render(
      <ShortcutGroupCard
        group={workGroup}
        shortcuts={manyShortcuts}
        canMovePrev={false}
        canMoveNext={true}
        onOpen={onOpen}
        onRename={onRename}
        onDelete={onDelete}
        onMovePrev={onMovePrev}
        onMoveNext={onMoveNext}
      />,
    );

    const menuTrigger = screen.getByRole("button", {
      name: "Ações do grupo Trabalho",
    });
    expect(menuTrigger).toHaveClass(
      "opacity-0",
      "group-hover/card:opacity-100",
    );

    await user.click(menuTrigger);
    expect(onOpen).not.toHaveBeenCalled();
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
    expect(onOpen).toHaveBeenCalledWith("work");

    await user.click(menuTrigger);
    await user.click(
      await screen.findByRole("menuitem", { name: "Mover para direita" }),
    );
    expect(onMoveNext).toHaveBeenCalledWith("work");

    await user.click(menuTrigger);
    await user.click(await screen.findByRole("menuitem", { name: "Renomear" }));
    expect(onRename).toHaveBeenCalledWith(workGroup);

    await user.click(menuTrigger);
    await user.click(await screen.findByRole("menuitem", { name: "Excluir" }));
    expect(onDelete).toHaveBeenCalledWith(workGroup);
  });
});
