import { Bookmark, Home } from "lucide-react";
import { describe, expect, it } from "vitest";

import { DEFAULT_SHORTCUTS } from "@/app/config/shortcuts";
import { ENABLED_VIEWS } from "@/app/config/views";
import {
  getEnabledViews,
  resolveActiveView,
  resolveEnabledViews,
  VIEW_REGISTRY,
  type ViewDefinition,
  type ViewRegistry,
} from "@/app/view-registry";

const StubComponent = () => null;

describe("config e view-registry", () => {
  it("define os 6 atalhos padrão com títulos e URLs válidas", () => {
    expect(DEFAULT_SHORTCUTS.map((shortcut) => shortcut.title)).toEqual([
      "GitHub",
      "Gmail",
      "Google Calendar",
      "YouTube",
      "Notion",
      "MDN Web Docs",
    ]);

    for (const shortcut of DEFAULT_SHORTCUTS) {
      expect(shortcut.id.length).toBeGreaterThan(0);
      expect(shortcut.url.startsWith("https://")).toBe(true);
    }
  });

  it("retorna a view 'Início' como ativa por padrão", () => {
    expect(ENABLED_VIEWS).toEqual(["home"]);

    const views = getEnabledViews();

    expect(views).toHaveLength(1);
    expect(views[0]?.id).toBe("home");
    expect(views[0]?.title).toBe("Início");
    expect(views[0]?.icon).toBe(VIEW_REGISTRY.home.icon);
  });

  it("impede exibição ao remover/desabilitar uma view sem erro de runtime", () => {
    const views = resolveEnabledViews([], VIEW_REGISTRY);
    expect(views).toEqual([]);
    expect(resolveActiveView(views, "home")).toBeNull();
  });

  it("exibe uma nova view registrada quando habilitada e ignora IDs desconhecidos ou duplicados", () => {
    type TestViewId = "home" | "bookmarks" | "missing";

    const registry: ViewRegistry<TestViewId> = {
      home: {
        id: "home",
        title: "Início",
        icon: Home,
        component: StubComponent,
      },
      bookmarks: {
        id: "bookmarks",
        title: "Favoritos",
        icon: Bookmark,
        component: StubComponent,
      },
    };

    const views = resolveEnabledViews<TestViewId>(
      ["home", "missing", "bookmarks", "home"],
      registry,
    );

    expect(views.map((view) => view.id)).toEqual(["home", "bookmarks"]);
    expect(views[1]?.title).toBe("Favoritos");
  });

  it("faz fallback para a primeira view ativa quando a view selecionada foi removida", () => {
    const views: readonly ViewDefinition<"home" | "bookmarks">[] = [
      {
        id: "home",
        title: "Início",
        icon: Home,
        component: StubComponent,
      },
      {
        id: "bookmarks",
        title: "Favoritos",
        icon: Bookmark,
        component: StubComponent,
      },
    ];

    expect(resolveActiveView(views, "bookmarks")?.id).toBe("bookmarks");
    expect(resolveActiveView(views, null)?.id).toBe("home");
    expect(resolveActiveView(views.slice(0, 1), "bookmarks")?.id).toBe("home");
  });
});
