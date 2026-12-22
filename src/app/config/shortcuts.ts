import { normalizeNonEmptyString } from "@/shared/utils/normalizers";
import { isRecord } from "@/shared/utils/types";
import { parseSafeHttpUrl } from "@/shared/utils/url";

export interface ShortcutGroup {
  id: string;
  title: string;
}

export interface Shortcut {
  id: string;
  title: string;
  url: string;
  groupId: string | null;
}

export const DEFAULT_SHORTCUTS: readonly Shortcut[] = [
  {
    id: "github",
    title: "GitHub",
    url: "https://github.com",
    groupId: null,
  },
  {
    id: "gmail",
    title: "Gmail",
    url: "https://mail.google.com",
    groupId: null,
  },
  {
    id: "google-calendar",
    title: "Google Calendar",
    url: "https://calendar.google.com",
    groupId: null,
  },
  {
    id: "youtube",
    title: "YouTube",
    url: "https://www.youtube.com",
    groupId: null,
  },
  {
    id: "notion",
    title: "Notion",
    url: "https://www.notion.so",
    groupId: null,
  },
  {
    id: "mdn",
    title: "MDN Web Docs",
    url: "https://developer.mozilla.org",
    groupId: null,
  },
];

export function createDefaultShortcuts(): Shortcut[] {
  return DEFAULT_SHORTCUTS.map((shortcut) => ({
    id: shortcut.id,
    title: shortcut.title,
    url: shortcut.url,
    groupId: shortcut.groupId,
  }));
}

/**
 * Normaliza uma lista de grupos de atalhos fornecida.
 */
export function normalizeShortcutGroups(raw: unknown): ShortcutGroup[] {
  if (!Array.isArray(raw)) return [];

  const seen = new Set<string>();
  const groups: ShortcutGroup[] = [];

  for (const item of raw) {
    if (!isRecord(item)) continue;
    const id = normalizeNonEmptyString(item.id);
    const title = normalizeNonEmptyString(item.title);
    if (!id || !title || seen.has(id)) continue;

    seen.add(id);
    groups.push({ id, title });
  }

  return groups;
}

/**
 * Normaliza uma lista de atalhos fornecida.
 * Uma lista vazia `[]` é preservada intencionalmente (usuário removeu todos os atalhos);
 * já uma lista não vazia composta apenas por itens inválidos ou um valor que não seja
 * array faz fallback para os atalhos padrão.
 */
export function normalizeShortcuts(
  raw: unknown,
  validGroupIds?: ReadonlySet<string>,
): Shortcut[] {
  if (!Array.isArray(raw)) return createDefaultShortcuts();
  if (raw.length === 0) return [];

  const seen = new Set<string>();
  const shortcuts: Shortcut[] = [];

  for (const item of raw) {
    if (!isRecord(item)) continue;

    const id = normalizeNonEmptyString(item.id);
    const title = normalizeNonEmptyString(item.title);
    const rawUrl = normalizeNonEmptyString(item.url);

    if (!id || !title || !rawUrl || seen.has(id)) continue;
    if (!parseSafeHttpUrl(rawUrl)) continue;

    const candidateGroupId = normalizeNonEmptyString(item.groupId);
    const groupId =
      candidateGroupId && validGroupIds?.has(candidateGroupId)
        ? candidateGroupId
        : null;

    seen.add(id);
    shortcuts.push({
      id,
      title,
      url: rawUrl,
      groupId,
    });
  }

  return shortcuts.length > 0 ? shortcuts : createDefaultShortcuts();
}
