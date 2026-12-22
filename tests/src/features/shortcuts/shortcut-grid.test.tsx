import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { DEFAULT_SHORTCUTS } from "@/app/config/shortcuts";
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
});
