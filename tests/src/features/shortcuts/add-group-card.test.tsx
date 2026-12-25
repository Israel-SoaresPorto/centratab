import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AddGroupCard } from "@/features/shortcuts/add-group-card";
import { renderWithShortcutsContext } from "./shortcuts-test-utils";

describe("AddGroupCard", () => {
  it("renderiza botão com rótulo 'Novo grupo' e dispara openAddGroup", async () => {
    const user = userEvent.setup();
    const { actions } = renderWithShortcutsContext(<AddGroupCard />);

    const button = screen.getByRole("button", { name: "Novo grupo" });
    expect(button).toHaveTextContent("Novo grupo");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();

    await user.click(button);
    expect(actions.openAddGroup).toHaveBeenCalledTimes(1);
  });
});
