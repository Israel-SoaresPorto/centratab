import {
  normalizeShortcutGroupTitle,
  normalizeShortcutTitle,
  normalizeShortcutUrlInput,
  type Shortcut,
  type ShortcutGroup,
} from "@/app/config/shortcuts";
import { normalizeNonEmptyString } from "@/shared/utils/normalizers";

export type ReorderDirection = "prev" | "next";

export interface AddShortcutInput {
  title: string;
  url: string;
  groupId?: string | null;
  id?: string;
}

export interface UpdateShortcutPatch {
  title?: string;
  url?: string;
  groupId?: string | null;
}

export interface RemoveShortcutGroupResult {
  shortcutGroups: ShortcutGroup[];
  shortcuts: Shortcut[];
}

function createEntityId(): string {
  return crypto.randomUUID();
}

function moveItem<T>(
  items: readonly T[],
  fromIndex: number,
  toIndex: number,
): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return [...items];
  }

  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  if (moved === undefined) return [...items];
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Adiciona um novo atalho ao final da lista após validar título e URL.
 */
export function addShortcut(
  shortcuts: readonly Shortcut[],
  input: AddShortcutInput,
): Shortcut[] {
  const titleResult = normalizeShortcutTitle(input.title);
  const urlResult = normalizeShortcutUrlInput(input.url);
  if (!titleResult.ok || !urlResult.ok) {
    return [...shortcuts];
  }

  const id = normalizeNonEmptyString(input.id) ?? createEntityId();
  if (shortcuts.some((shortcut) => shortcut.id === id)) {
    return [...shortcuts];
  }

  return [
    ...shortcuts,
    {
      id,
      title: titleResult.value,
      url: urlResult.value,
      groupId: normalizeNonEmptyString(input.groupId) ?? null,
    },
  ];
}

/**
 * Atualiza um atalho existente.
 * Quando `groupId` é alterado, o item é reposicionado ao final da lista (final do grupo de destino).
 */
export function updateShortcut(
  shortcuts: readonly Shortcut[],
  id: string,
  patch: UpdateShortcutPatch,
): Shortcut[] {
  const index = shortcuts.findIndex((shortcut) => shortcut.id === id);
  if (index === -1) return [...shortcuts];

  const current = shortcuts[index];
  if (!current) return [...shortcuts];

  let nextTitle = current.title;
  if (patch.title !== undefined) {
    const titleResult = normalizeShortcutTitle(patch.title);
    if (!titleResult.ok) return [...shortcuts];
    nextTitle = titleResult.value;
  }

  let nextUrl = current.url;
  if (patch.url !== undefined) {
    const urlResult = normalizeShortcutUrlInput(patch.url);
    if (!urlResult.ok) return [...shortcuts];
    nextUrl = urlResult.value;
  }

  const nextGroupId =
    patch.groupId !== undefined
      ? (normalizeNonEmptyString(patch.groupId) ?? null)
      : current.groupId;

  const updated: Shortcut = {
    ...current,
    title: nextTitle,
    url: nextUrl,
    groupId: nextGroupId,
  };

  if (nextGroupId !== current.groupId) {
    return [
      ...shortcuts.slice(0, index),
      ...shortcuts.slice(index + 1),
      updated,
    ];
  }

  return [...shortcuts.slice(0, index), updated, ...shortcuts.slice(index + 1)];
}

/**
 * Remove um atalho pelo ID.
 */
export function removeShortcut(
  shortcuts: readonly Shortcut[],
  id: string,
): Shortcut[] {
  return shortcuts.filter((shortcut) => shortcut.id !== id);
}

/**
 * Move um atalho para outro grupo (ou `null` para o Início), posicionando-o ao final do destino.
 */
export function moveShortcutToGroup(
  shortcuts: readonly Shortcut[],
  id: string,
  targetGroupId: string | null,
): Shortcut[] {
  const index = shortcuts.findIndex((shortcut) => shortcut.id === id);
  if (index === -1) return [...shortcuts];

  const normalizedTargetGroupId =
    normalizeNonEmptyString(targetGroupId) ?? null;

  const current = shortcuts[index];
  if (!current || current.groupId === normalizedTargetGroupId) {
    return [...shortcuts];
  }

  return [
    ...shortcuts.slice(0, index),
    ...shortcuts.slice(index + 1),
    { ...current, groupId: normalizedTargetGroupId },
  ];
}

/**
 * Reordena atalhos exclusivamente dentro de um escopo (`scopeGroupId`),
 * preservando a posição relativa de atalhos de outros grupos.
 */
export function reorderShortcutsInScope(
  shortcuts: readonly Shortcut[],
  scopeGroupId: string | null,
  activeId: string,
  overId: string,
): Shortcut[] {
  if (activeId === overId) return [...shortcuts];

  const scopeIndices: number[] = [];
  const scopeItems: Shortcut[] = [];

  for (let i = 0; i < shortcuts.length; i += 1) {
    const item = shortcuts[i];
    if (item && item.groupId === scopeGroupId) {
      scopeIndices.push(i);
      scopeItems.push(item);
    }
  }

  const fromPos = scopeItems.findIndex((item) => item.id === activeId);
  const toPos = scopeItems.findIndex((item) => item.id === overId);
  if (fromPos === -1 || toPos === -1) {
    return [...shortcuts];
  }

  const reorderedScope = moveItem(scopeItems, fromPos, toPos);
  const next = [...shortcuts];

  for (let i = 0; i < scopeIndices.length; i += 1) {
    const targetIndex = scopeIndices[i];
    const item = reorderedScope[i];
    if (targetIndex !== undefined && item !== undefined) {
      next[targetIndex] = item;
    }
  }

  return next;
}

/**
 * Move um atalho uma posição para trás ou para frente dentro do escopo informado.
 */
export function moveShortcutByOffset(
  shortcuts: readonly Shortcut[],
  scopeGroupId: string | null,
  id: string,
  direction: ReorderDirection,
): Shortcut[] {
  const scopeItems = shortcuts.filter(
    (shortcut) => shortcut.groupId === scopeGroupId,
  );
  const currentPos = scopeItems.findIndex((shortcut) => shortcut.id === id);
  if (currentPos === -1) return [...shortcuts];

  const targetPos = direction === "prev" ? currentPos - 1 : currentPos + 1;
  const target = scopeItems[targetPos];
  if (!target) return [...shortcuts];

  return reorderShortcutsInScope(shortcuts, scopeGroupId, id, target.id);
}

/**
 * Adiciona um novo grupo de atalhos ao final da lista após validar o nome.
 */
export function addShortcutGroup(
  groups: readonly ShortcutGroup[],
  title: string,
  id?: string,
): ShortcutGroup[] {
  const titleResult = normalizeShortcutGroupTitle(title);
  if (!titleResult.ok) return [...groups];

  const groupId = normalizeNonEmptyString(id) ?? createEntityId();
  if (groups.some((group) => group.id === groupId)) {
    return [...groups];
  }

  return [...groups, { id: groupId, title: titleResult.value }];
}

/**
 * Renomeia um grupo existente preservando a ordem da lista.
 */
export function renameShortcutGroup(
  groups: readonly ShortcutGroup[],
  id: string,
  title: string,
): ShortcutGroup[] {
  const titleResult = normalizeShortcutGroupTitle(title);
  if (!titleResult.ok) return [...groups];

  const index = groups.findIndex((group) => group.id === id);
  if (index === -1) return [...groups];

  const current = groups[index];
  if (!current) return [...groups];

  return [
    ...groups.slice(0, index),
    { ...current, title: titleResult.value },
    ...groups.slice(index + 1),
  ];
}

/**
 * Exclui um grupo e move seus atalhos para o Início (`groupId: null`),
 * anexando-os após os atalhos existentes sem perda de dados.
 */
export function removeShortcutGroup(
  groups: readonly ShortcutGroup[],
  shortcuts: readonly Shortcut[],
  id: string,
): RemoveShortcutGroupResult {
  const remaining: Shortcut[] = [];
  const ungrouped: Shortcut[] = [];

  for (const shortcut of shortcuts) {
    if (shortcut.groupId === id) {
      ungrouped.push({ ...shortcut, groupId: null });
    } else {
      remaining.push(shortcut);
    }
  }

  return {
    shortcutGroups: groups.filter((group) => group.id !== id),
    shortcuts: [...remaining, ...ungrouped],
  };
}

/**
 * Reordena os grupos de atalhos de forma imutável.
 */
export function reorderShortcutGroups(
  groups: readonly ShortcutGroup[],
  activeId: string,
  overId: string,
): ShortcutGroup[] {
  if (activeId === overId) return [...groups];

  const fromIndex = groups.findIndex((group) => group.id === activeId);
  const toIndex = groups.findIndex((group) => group.id === overId);
  if (fromIndex === -1 || toIndex === -1) {
    return [...groups];
  }

  return moveItem(groups, fromIndex, toIndex);
}

/**
 * Move um grupo uma posição para trás ou para frente na lista de grupos.
 */
export function moveShortcutGroupByOffset(
  groups: readonly ShortcutGroup[],
  id: string,
  direction: ReorderDirection,
): ShortcutGroup[] {
  const currentIndex = groups.findIndex((group) => group.id === id);
  if (currentIndex === -1) return [...groups];

  const targetIndex =
    direction === "prev" ? currentIndex - 1 : currentIndex + 1;
  const target = groups[targetIndex];
  if (!target) return [...groups];

  return reorderShortcutGroups(groups, id, target.id);
}
