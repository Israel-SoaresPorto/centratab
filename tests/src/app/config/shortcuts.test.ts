import { describe, expect, it } from "vitest";
import {
  DEFAULT_SHORTCUTS,
  getShortcutGroupById,
  getShortcutsByGroup,
  normalizeShortcutGroups,
  normalizeShortcutGroupTitle,
  normalizeShortcuts,
  normalizeShortcutTitle,
  normalizeShortcutUrlInput,
  type Shortcut,
  type ShortcutGroup,
} from "@/app/config/shortcuts";

describe("normalizeShortcuts", () => {
  it("normaliza os atalhos corretamente", () => {
    const validGroupIds = new Set(["group1"]);

    const shortcuts = [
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

describe("normalizeShortcutTitle e normalizeShortcutGroupTitle", () => {
  it("remove espaços extras e aceita títulos válidos", () => {
    expect(normalizeShortcutTitle("  GitHub  ")).toEqual({
      ok: true,
      value: "GitHub",
    });
    expect(normalizeShortcutGroupTitle("  Trabalho  ")).toEqual({
      ok: true,
      value: "Trabalho",
    });
  });

  it("rejeita títulos vazios ou compostos apenas por espaços", () => {
    expect(normalizeShortcutTitle("")).toEqual({
      ok: false,
      error: "Informe o nome do atalho.",
    });
    expect(normalizeShortcutTitle("   ")).toEqual({
      ok: false,
      error: "Informe o nome do atalho.",
    });
    expect(normalizeShortcutGroupTitle("")).toEqual({
      ok: false,
      error: "Informe o nome do grupo.",
    });
    expect(normalizeShortcutGroupTitle("  \t ")).toEqual({
      ok: false,
      error: "Informe o nome do grupo.",
    });
  });
});

describe("normalizeShortcutUrlInput", () => {
  it("aceita URLs http e https válidas preservando caminho, query e hash", () => {
    expect(normalizeShortcutUrlInput("https://github.com")).toEqual({
      ok: true,
      value: "https://github.com/",
    });
    expect(
      normalizeShortcutUrlInput("http://localhost:3000/app?x=1#top"),
    ).toEqual({
      ok: true,
      value: "http://localhost:3000/app?x=1#top",
    });
    expect(normalizeShortcutUrlInput("  https://react.dev/learn  ")).toEqual({
      ok: true,
      value: "https://react.dev/learn",
    });
  });

  it("adiciona https:// automaticamente para domínios, host:porta e IPs sem protocolo", () => {
    expect(normalizeShortcutUrlInput("github.com")).toEqual({
      ok: true,
      value: "https://github.com/",
    });
    expect(normalizeShortcutUrlInput("docs.google.com/spreadsheets")).toEqual({
      ok: true,
      value: "https://docs.google.com/spreadsheets",
    });
    expect(normalizeShortcutUrlInput("localhost:3000")).toEqual({
      ok: true,
      value: "https://localhost:3000/",
    });
    expect(normalizeShortcutUrlInput("example.com:8080/painel")).toEqual({
      ok: true,
      value: "https://example.com:8080/painel",
    });
    expect(normalizeShortcutUrlInput("127.0.0.1:8080")).toEqual({
      ok: true,
      value: "https://127.0.0.1:8080/",
    });
    expect(normalizeShortcutUrlInput("192.168.0.1")).toEqual({
      ok: true,
      value: "https://192.168.0.1/",
    });
    expect(normalizeShortcutUrlInput("example.xn--p1ai:8080")).toEqual({
      ok: true,
      value: "https://example.xn--p1ai:8080/",
    });
    expect(normalizeShortcutUrlInput("[::1]:3000")).toEqual({
      ok: true,
      value: "https://[::1]:3000/",
    });
  });

  it("rejeita entradas vazias, com espaços internos, sem domínio ou malformadas", () => {
    const invalidInputs = [
      "",
      "   ",
      "https://github.com/meu repo",
      "github com",
      "github",
      "atalho",
      "https://",
      "https://.",
      "https://.com",
      "https://github.",
      "https://a..b.com",
      "https://999.999.999.999",
      "123",
      "1.2",
      "1.2.3",
      "0x7f000001",
      "0177.0.0.1",
      "[foo]",
      "//example.com",
      "://example.com",
      ":8080",
    ];

    for (const input of invalidInputs) {
      const result = normalizeShortcutUrlInput(input);
      expect(result.ok, `Esperava falha para "${input}"`).toBe(false);
    }
  });

  it("rejeita protocolos perigosos ou diferentes de http/https sem prefixar https://", () => {
    const blockedSchemes = [
      "javascript:alert(1)",
      "JAVASCRIPT:alert(1)",
      "data:text/html,<h1>x</h1>",
      "file:///etc/passwd",
      "vbscript:msgbox(1)",
      "ftp://example.com",
      "mailto:user@example.com",
      "chrome://settings",
      "about:blank",
      "http:example.com",
    ];

    for (const input of blockedSchemes) {
      const result = normalizeShortcutUrlInput(input);
      expect(result, `Esperava bloqueio para "${input}"`).toEqual({
        ok: false,
        error: "Use apenas endereços com protocolo http:// ou https://.",
      });
    }
  });
});

describe("getShortcutsByGroup e getShortcutGroupById", () => {
  const groups: ShortcutGroup[] = [
    { id: "work", title: "Trabalho" },
    { id: "study", title: "Estudos" },
  ];

  const shortcuts: Shortcut[] = [
    { id: "1", title: "GitHub", url: "https://github.com/", groupId: null },
    {
      id: "2",
      title: "Jira",
      url: "https://jira.example.com/",
      groupId: "work",
    },
    {
      id: "3",
      title: "MDN",
      url: "https://developer.mozilla.org/",
      groupId: "study",
    },
    { id: "4", title: "Linear", url: "https://linear.app/", groupId: "work" },
  ];

  it("filtra atalhos por grupo preservando a ordem", () => {
    expect(getShortcutsByGroup(shortcuts, null).map((s) => s.id)).toEqual([
      "1",
    ]);
    expect(getShortcutsByGroup(shortcuts, "work").map((s) => s.id)).toEqual([
      "2",
      "4",
    ]);
    expect(getShortcutsByGroup(shortcuts, "inexistente")).toEqual([]);
  });

  it("encontra grupo por ID ou retorna null", () => {
    expect(getShortcutGroupById(groups, "work")).toEqual({
      id: "work",
      title: "Trabalho",
    });
    expect(getShortcutGroupById(groups, null)).toBeNull();
    expect(getShortcutGroupById(groups, "inexistente")).toBeNull();
  });
});
