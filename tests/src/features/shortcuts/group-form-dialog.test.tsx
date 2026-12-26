import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { GroupFormDialog } from "@/features/shortcuts/group-form-dialog";
import { PanelProvider } from "@/shared/components/expandable-panel/panel-context";

describe("GroupFormDialog", () => {
  it("valida nome vazio e permite criar ou renomear grupo", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    const onRename = vi.fn();
    const onOpenChange = vi.fn();

    const { rerender } = render(
      <PanelProvider>
        <GroupFormDialog
          open={true}
          onOpenChange={onOpenChange}
          mode="create"
          onSubmit={onCreate}
        />
      </PanelProvider>,
    );

    const input = screen.getByLabelText("Nome do grupo");
    await user.click(screen.getByRole("button", { name: "Criar grupo" }));
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Informe o nome do grupo.",
    );
    expect(onCreate).not.toHaveBeenCalled();

    await user.type(input, "  Trabalho  ");
    await user.click(screen.getByRole("button", { name: "Criar grupo" }));
    expect(onCreate).toHaveBeenCalledWith("Trabalho");
    expect(onOpenChange).toHaveBeenCalledWith(false);

    // Simula fechamento e reabertura em modo de renomeação
    rerender(
      <PanelProvider>
        <GroupFormDialog
          open={false}
          onOpenChange={onOpenChange}
          mode="rename"
          initialTitle="Trabalho"
          onSubmit={onRename}
        />
      </PanelProvider>,
    );
    rerender(
      <PanelProvider>
        <GroupFormDialog
          open={true}
          onOpenChange={onOpenChange}
          mode="rename"
          initialTitle="Trabalho"
          onSubmit={onRename}
        />
      </PanelProvider>,
    );

    const renameInput = screen.getByLabelText("Nome do grupo");
    expect(renameInput).toHaveValue("Trabalho");
    await user.clear(renameInput);
    await user.type(renameInput, "Projetos");
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(onRename).toHaveBeenCalledWith("Projetos");
  });
});
