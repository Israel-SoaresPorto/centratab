import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Bookmark, Home } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import type { ViewDefinition } from "@/app/view-registry";
import { SidebarRail } from "@/shared/components/sidebar-rail";

const StubComponent = () => null;

const HOME_VIEW: ViewDefinition<"home" | "bookmarks"> = {
  id: "home",
  title: "Início",
  icon: Home,
  component: StubComponent,
};

const BOOKMARKS_VIEW: ViewDefinition<"home" | "bookmarks"> = {
  id: "bookmarks",
  title: "Favoritos",
  icon: Bookmark,
  component: StubComponent,
};

describe("SidebarRail", () => {
  it("indica a view ativa com aria-current='page' e omite views desabilitadas", () => {
    const { rerender } = render(
      <SidebarRail
        views={[HOME_VIEW, BOOKMARKS_VIEW]}
        activeViewId="home"
        onSelectView={vi.fn()}
      />,
    );

    const homeButton = screen.getByRole("button", { name: "Início" });
    const bookmarksButton = screen.getByRole("button", { name: "Favoritos" });

    expect(homeButton).toHaveAttribute("aria-current", "page");
    expect(bookmarksButton).not.toHaveAttribute("aria-current");

    rerender(
      <SidebarRail
        views={[HOME_VIEW]}
        activeViewId="home"
        onSelectView={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Início" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Favoritos" }),
    ).not.toBeInTheDocument();
  });

  it("renderiza sem erro quando nenhuma view está habilitada", () => {
    render(
      <SidebarRail views={[]} activeViewId={null} onSelectView={vi.fn()} />,
    );

    expect(
      screen.getByRole("navigation", { name: "Navegação de views" }),
    ).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("exibe o tooltip com o título da view ao passar o mouse", async () => {
    const user = userEvent.setup();

    render(
      <SidebarRail
        views={[HOME_VIEW, BOOKMARKS_VIEW]}
        activeViewId="home"
        onSelectView={vi.fn()}
      />,
    );

    await user.hover(screen.getByRole("button", { name: "Favoritos" }));

    expect(await screen.findByText("Favoritos")).toBeInTheDocument();
  });

  it("permite navegação por teclado com Tab, Enter e Space", async () => {
    const user = userEvent.setup();
    const onSelectView = vi.fn();

    render(
      <SidebarRail
        views={[HOME_VIEW, BOOKMARKS_VIEW]}
        activeViewId="home"
        onSelectView={onSelectView}
      />,
    );

    await user.tab();
    expect(screen.getByRole("button", { name: "Início" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onSelectView).toHaveBeenCalledWith("home");

    await user.tab();
    expect(screen.getByRole("button", { name: "Favoritos" })).toHaveFocus();
    await user.keyboard(" ");
    expect(onSelectView).toHaveBeenCalledWith("bookmarks");
  });
});
