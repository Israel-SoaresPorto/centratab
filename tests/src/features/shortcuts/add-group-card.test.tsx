import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AddGroupCard } from "@/features/shortcuts/add-group-card";

describe("AddGroupCard", () => {
  it("renderiza botão com rótulo 'Novo grupo' e dispara onClick", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<AddGroupCard onClick={onClick} />);

    const button = screen.getByRole("button", { name: "Novo grupo" });
    expect(button).toHaveTextContent("Novo grupo");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
