import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AddShortcutCard } from "@/features/shortcuts/add-shortcut-card";

describe("AddShortcutCard", () => {
  it("renderiza botão com rótulo 'Adicionar' e dispara onClick", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<AddShortcutCard onClick={onClick} />);

    const button = screen.getByRole("button", { name: "Adicionar atalho" });
    expect(button).toHaveTextContent("Adicionar");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
