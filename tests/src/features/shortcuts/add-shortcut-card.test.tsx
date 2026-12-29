import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AddShortcutCard } from "@/features/shortcuts/add-shortcut-card";
import { renderWithShortcutsContext } from "./shortcuts-test-utils";

describe("AddShortcutCard", () => {
  it("renderiza botão com rótulo 'Novo Atalho' e dispara openAddShortcut", async () => {
    const user = userEvent.setup();
    const { actions } = renderWithShortcutsContext(<AddShortcutCard />);

    const button = screen.getByRole("button", { name: "Novo Atalho" });
    expect(button).toHaveTextContent("Novo Atalho");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();

    await user.click(button);
    expect(actions.openAddShortcut).toHaveBeenCalledTimes(1);
  });
});
