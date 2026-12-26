import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ShortcutGroup } from "@/app/config/shortcuts";
import { DeleteGroupDialog } from "@/features/shortcuts/delete-group-dialog";
import { PanelProvider } from "@/shared/components/expandable-panel/panel-context";

describe("DeleteGroupDialog", () => {
  const targetGroup: ShortcutGroup = { id: "work", title: "Trabalho" };

  it("exibe mensagens corretas para 0, 1 e múltiplos atalhos em role='alertdialog'", () => {
    const { rerender } = render(
      <PanelProvider>
        <DeleteGroupDialog
          open={true}
          onOpenChange={vi.fn()}
          group={targetGroup}
          shortcutCount={0}
          onConfirm={vi.fn()}
        />
      </PanelProvider>,
    );

    expect(screen.getByRole("alertdialog")).toHaveTextContent(
      "Este grupo está vazio e será removido.",
    );

    rerender(
      <PanelProvider>
        <DeleteGroupDialog
          open={true}
          onOpenChange={vi.fn()}
          group={targetGroup}
          shortcutCount={1}
          onConfirm={vi.fn()}
        />
      </PanelProvider>,
    );

    expect(screen.getByRole("alertdialog")).toHaveTextContent(
      "O atalho deste grupo será movido para o Início (sem grupo), sem perda de dados.",
    );

    rerender(
      <PanelProvider>
        <DeleteGroupDialog
          open={true}
          onOpenChange={vi.fn()}
          group={targetGroup}
          shortcutCount={3}
          onConfirm={vi.fn()}
        />
      </PanelProvider>,
    );

    expect(screen.getByRole("alertdialog")).toHaveTextContent(
      "Os 3 atalhos deste grupo serão movidos para o Início (sem grupo), sem perda de dados.",
    );
  });

  it("cancela sem confirmar e ao confirmar chama onConfirm e fecha o diálogo", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <PanelProvider>
        <DeleteGroupDialog
          open={true}
          onOpenChange={onOpenChange}
          group={targetGroup}
          shortcutCount={2}
          onConfirm={onConfirm}
        />
      </PanelProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);

    onOpenChange.mockClear();
    await user.click(screen.getByRole("button", { name: "Excluir grupo" }));
    expect(onConfirm).toHaveBeenCalledWith("work");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
