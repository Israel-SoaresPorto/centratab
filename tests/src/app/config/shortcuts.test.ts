import { describe, expect, it } from "vitest";
import { DEFAULT_SHORTCUTS } from "@/app/config/home";
import {
  normalizeShortcutGroups,
  normalizeShortcuts,
  type Shortcut,
  type ShortcutGroup,
} from "@/app/config/shortcuts";

describe("normalizeShortcuts", () => {
  it("normaliza os atalhos corretamente", () => {
    const validGroupIds = new Set(["group1"]);

    const shortcuts: Shortcut[] = [
      { id: "1", title: "Shortcut 1", url: "https://example.com/1" },
      {
        id: "2",
        title: "Shortcut 2",
        url: "https://example.com/2",
        groupId: "group1",
      },
      {
        id: "3",
        title: "Shortcut 3",
        url: "javascript:void(0)",
        groupId: "group1",
      },
      { id: "", title: "", url: "https://example.com/4" },
    ];

    const normalized = normalizeShortcuts(shortcuts, validGroupIds);

    expect(normalized).toEqual([
      {
        id: "1",
        title: "Shortcut 1",
        url: "https://example.com/1",
        groupId: null,
      },
      {
        id: "2",
        title: "Shortcut 2",
        url: "https://example.com/2",
        groupId: "group1",
      },
    ]);
  });

  it("retorna atalhos padrão quando a entrada não é um array ou um array vazio", () => {
    const defaults = DEFAULT_SHORTCUTS.map((shortcut) => ({
      id: shortcut.id,
      title: shortcut.title,
      url: shortcut.url,
      groupId: null,
    }));

    const normalized = normalizeShortcuts(null);

    expect(normalized).toEqual(defaults);

    const normalizedEmpty = normalizeShortcuts([]);

    expect(normalizedEmpty).toEqual([]);
  });
});

describe("normalizeShortcutGroups", () => {
  it("normaliza os grupos de atalhos corretamente", () => {
    const groups: ShortcutGroup[] = [
      { id: "group1", title: "Group 1" },
      { id: "group2", title: "Group 2" },
      { id: "", title: "" },
    ];

    const normalized = normalizeShortcutGroups(groups);

    expect(normalized).toEqual([
      { id: "group1", title: "Group 1" },
      { id: "group2", title: "Group 2" },
    ]);
  });
});
