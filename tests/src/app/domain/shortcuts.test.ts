import { describe, expect, it } from "vitest";
import type { Shortcut, ShortcutGroup } from "@/app/config/shortcuts";
import {
  addShortcut,
  addShortcutGroup,
  moveShortcutByOffset,
  moveShortcutGroupByOffset,
  moveShortcutToGroup,
  removeShortcut,
  removeShortcutGroup,
  renameShortcutGroup,
  reorderShortcutGroups,
  reorderShortcutsInScope,
  updateShortcut,
} from "@/app/domain/shortcuts";

const sampleGroups: readonly ShortcutGroup[] = [
  { id: "work", title: "Trabalho" },
  { id: "study", title: "Estudos" },
  { id: "media", title: "Mídia" },
];

const sampleShortcuts: readonly Shortcut[] = [
  { id: "s1", title: "GitHub", url: "https://github.com/", groupId: null },
  {
    id: "w1",
    title: "Jira",
    url: "https://jira.example.com/",
    groupId: "work",
  },
  { id: "s2", title: "Gmail", url: "https://mail.google.com/", groupId: null },
  { id: "w2", title: "Linear", url: "https://linear.app/", groupId: "work" },
  { id: "s3", title: "Notion", url: "https://www.notion.so/", groupId: null },
  {
    id: "st1",
    title: "MDN",
    url: "https://developer.mozilla.org/",
    groupId: "study",
  },
];

describe("operações de atalhos", () => {
  it("adiciona um novo atalho normalizando título e URL sem mutar a lista original", () => {
    const original = [...sampleShortcuts];
    const next = addShortcut(sampleShortcuts, {
      id: "new-1",
      title: "  React Docs  ",
      url: "react.dev",
      groupId: "study",
    });

    expect(sampleShortcuts).toEqual(original);
    expect(next).toHaveLength(sampleShortcuts.length + 1);
    expect(next[next.length - 1]).toEqual({
      id: "new-1",
      title: "React Docs",
      url: "https://react.dev/",
      groupId: "study",
    });
  });

  it("gera ID automaticamente e usa groupId null quando omitidos ou vazios", () => {
    const next = addShortcut([], {
      title: "Example",
      url: "example.com",
    });

    expect(next).toHaveLength(1);
    expect(next[0]?.id).toBeTruthy();
    expect(next[0]?.groupId).toBeNull();

    const withBlankIds = addShortcut([], {
      id: "   ",
      title: "Example",
      url: "example.com",
      groupId: "   ",
    });

    expect(withBlankIds).toHaveLength(1);
    expect(withBlankIds[0]?.id).toBeTruthy();
    expect(withBlankIds[0]?.id.trim()).not.toBe("");
    expect(withBlankIds[0]?.groupId).toBeNull();
  });

  it("ignora adição com dados inválidos ou ID duplicado", () => {
    expect(
      addShortcut(sampleShortcuts, {
        title: "   ",
        url: "https://example.com",
      }),
    ).toEqual(sampleShortcuts);

    expect(
      addShortcut(sampleShortcuts, {
        title: "Malicioso",
        url: "javascript:alert(1)",
      }),
    ).toEqual(sampleShortcuts);

    expect(
      addShortcut(sampleShortcuts, {
        id: "s1",
        title: "Duplicado",
        url: "https://example.com",
      }),
    ).toEqual(sampleShortcuts);
  });

  it("atualiza título e URL mantendo a posição quando o grupo não muda", () => {
    const next = updateShortcut(sampleShortcuts, "s2", {
      title: "  Google Mail  ",
      url: "gmail.com",
    });

    expect(next.map((s) => s.id)).toEqual(sampleShortcuts.map((s) => s.id));
    expect(next[2]).toEqual({
      id: "s2",
      title: "Google Mail",
      url: "https://gmail.com/",
      groupId: null,
    });
  });

  it("atualiza e move o atalho para o final quando o grupo muda", () => {
    const next = updateShortcut(sampleShortcuts, "s1", {
      title: "GitHub Work",
      groupId: "work",
    });

    expect(next.map((s) => s.id)).toEqual([
      "w1",
      "s2",
      "w2",
      "s3",
      "st1",
      "s1",
    ]);
    expect(next[next.length - 1]).toEqual({
      id: "s1",
      title: "GitHub Work",
      url: "https://github.com/",
      groupId: "work",
    });

    const movedBackToRootWithBlankGroup = updateShortcut(
      sampleShortcuts,
      "w1",
      {
        groupId: "   ",
      },
    );
    expect(
      movedBackToRootWithBlankGroup[movedBackToRootWithBlankGroup.length - 1],
    ).toEqual({
      ...sampleShortcuts[1],
      groupId: null,
    });
  });

  it("não altera a lista ao atualizar ID inexistente ou com dados inválidos", () => {
    expect(
      updateShortcut(sampleShortcuts, "inexistente", { title: "Novo" }),
    ).toEqual(sampleShortcuts);
    expect(updateShortcut(sampleShortcuts, "s1", { title: "" })).toEqual(
      sampleShortcuts,
    );
    expect(
      updateShortcut(sampleShortcuts, "s1", { url: "javascript:void(0)" }),
    ).toEqual(sampleShortcuts);
  });

  it("remove atalho e preserva lista vazia ao excluir o último item", () => {
    const next = removeShortcut(sampleShortcuts, "w1");
    expect(next.map((s) => s.id)).toEqual(["s1", "s2", "w2", "s3", "st1"]);
    const single = sampleShortcuts.slice(0, 1);
    expect(removeShortcut(single, "s1")).toEqual([]);
  });

  it("move atalho entre grupos e de volta para o Início (null)", () => {
    const movedToWork = moveShortcutToGroup(sampleShortcuts, "s1", "work");
    expect(movedToWork[movedToWork.length - 1]).toEqual({
      ...sampleShortcuts[0],
      groupId: "work",
    });

    const movedToRoot = moveShortcutToGroup(sampleShortcuts, "w1", null);
    expect(movedToRoot[movedToRoot.length - 1]).toEqual({
      ...sampleShortcuts[1],
      groupId: null,
    });

    const movedToRootWithBlank = moveShortcutToGroup(sampleShortcuts, "w1", "");
    expect(movedToRootWithBlank[movedToRootWithBlank.length - 1]).toEqual({
      ...sampleShortcuts[1],
      groupId: null,
    });

    // No-op quando já está no mesmo grupo ou não existe
    expect(moveShortcutToGroup(sampleShortcuts, "s1", null)).toEqual(
      sampleShortcuts,
    );
    expect(moveShortcutToGroup(sampleShortcuts, "s1", "   ")).toEqual(
      sampleShortcuts,
    );
    expect(moveShortcutToGroup(sampleShortcuts, "inexistente", "work")).toEqual(
      sampleShortcuts,
    );
  });

  it("reordena apenas dentro do escopo informado preservando outros grupos", () => {
    const next = reorderShortcutsInScope(sampleShortcuts, null, "s1", "s3");

    // Ordem dos itens sem grupo muda: s2, s3, s1
    expect(next.filter((s) => s.groupId === null).map((s) => s.id)).toEqual([
      "s2",
      "s3",
      "s1",
    ]);
    // Itens de outros grupos permanecem nos exatos mesmos índices
    expect(next[1]?.id).toBe("w1");
    expect(next[3]?.id).toBe("w2");
    expect(next[5]?.id).toBe("st1");
    // Original intacto
    expect(sampleShortcuts.map((s) => s.id)).toEqual([
      "s1",
      "w1",
      "s2",
      "w2",
      "s3",
      "st1",
    ]);
  });

  it("ignora reordenação quando activeId ou overId não pertencem ao escopo", () => {
    expect(reorderShortcutsInScope(sampleShortcuts, null, "s1", "w1")).toEqual(
      sampleShortcuts,
    );
    expect(
      reorderShortcutsInScope(sampleShortcuts, "work", "w1", "w1"),
    ).toEqual(sampleShortcuts);
  });

  it("move atalho um passo para trás ou para frente respeitando limites", () => {
    const movedNext = moveShortcutByOffset(sampleShortcuts, null, "s1", "next");
    expect(
      movedNext.filter((s) => s.groupId === null).map((s) => s.id),
    ).toEqual(["s2", "s1", "s3"]);

    const movedPrev = moveShortcutByOffset(
      sampleShortcuts,
      "work",
      "w2",
      "prev",
    );
    expect(
      movedPrev.filter((s) => s.groupId === "work").map((s) => s.id),
    ).toEqual(["w2", "w1"]);

    // Limites das pontas não alteram a lista
    expect(moveShortcutByOffset(sampleShortcuts, null, "s1", "prev")).toEqual(
      sampleShortcuts,
    );
    expect(moveShortcutByOffset(sampleShortcuts, null, "s3", "next")).toEqual(
      sampleShortcuts,
    );
  });
});

describe("operações de grupos de atalhos", () => {
  it("adiciona grupo com nome normalizado e ignora inválido ou ID duplicado", () => {
    const next = addShortcutGroup(sampleGroups, "  Leitura  ", "reading");
    expect(next).toEqual([
      ...sampleGroups,
      { id: "reading", title: "Leitura" },
    ]);

    expect(addShortcutGroup(sampleGroups, "   ")).toEqual(sampleGroups);
    expect(addShortcutGroup(sampleGroups, "Outro", "work")).toEqual(
      sampleGroups,
    );

    const withBlankId = addShortcutGroup(sampleGroups, "Projetos", "   ");
    expect(withBlankId).toHaveLength(sampleGroups.length + 1);
    expect(withBlankId[withBlankId.length - 1]?.id.trim()).not.toBe("");
    expect(withBlankId[withBlankId.length - 1]?.title).toBe("Projetos");
  });

  it("renomeia grupo existente preservando a ordem", () => {
    const next = renameShortcutGroup(sampleGroups, "study", "  Aprendizado  ");
    expect(next).toEqual([
      { id: "work", title: "Trabalho" },
      { id: "study", title: "Aprendizado" },
      { id: "media", title: "Mídia" },
    ]);

    expect(renameShortcutGroup(sampleGroups, "inexistente", "Novo")).toEqual(
      sampleGroups,
    );
    expect(renameShortcutGroup(sampleGroups, "study", "   ")).toEqual(
      sampleGroups,
    );
  });

  it("exclui grupo movendo seus atalhos para o Início sem perda de dados", () => {
    const result = removeShortcutGroup(sampleGroups, sampleShortcuts, "work");

    expect(result.shortcutGroups).toEqual([
      { id: "study", title: "Estudos" },
      { id: "media", title: "Mídia" },
    ]);

    // Atalhos sem grupo existentes mantêm ordem; os do grupo excluído vão ao final
    expect(result.shortcuts.map((s) => s.id)).toEqual([
      "s1",
      "s2",
      "s3",
      "st1",
      "w1",
      "w2",
    ]);
    expect(result.shortcuts.filter((s) => s.groupId === "work")).toHaveLength(
      0,
    );
    expect(result.shortcuts.find((s) => s.id === "w1")?.groupId).toBeNull();
    expect(result.shortcuts.find((s) => s.id === "w2")?.groupId).toBeNull();
  });

  it("reordena grupos de forma imutável", () => {
    const original = [...sampleGroups];
    const next = reorderShortcutGroups(sampleGroups, "media", "work");

    expect(sampleGroups).toEqual(original);
    expect(next.map((g) => g.id)).toEqual(["media", "work", "study"]);
    expect(reorderShortcutGroups(sampleGroups, "work", "work")).toEqual(
      sampleGroups,
    );
    expect(reorderShortcutGroups(sampleGroups, "work", "nope")).toEqual(
      sampleGroups,
    );
  });

  it("move grupo um passo para trás ou para frente respeitando limites", () => {
    expect(
      moveShortcutGroupByOffset(sampleGroups, "work", "next").map((g) => g.id),
    ).toEqual(["study", "work", "media"]);
    expect(
      moveShortcutGroupByOffset(sampleGroups, "media", "prev").map((g) => g.id),
    ).toEqual(["work", "media", "study"]);
    expect(moveShortcutGroupByOffset(sampleGroups, "work", "prev")).toEqual(
      sampleGroups,
    );
    expect(moveShortcutGroupByOffset(sampleGroups, "media", "next")).toEqual(
      sampleGroups,
    );
  });
});
