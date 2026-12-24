import type { Shortcut, ShortcutGroup } from "@/app/config/shortcuts";

export const BACK_TO_ROOT_DROPPABLE_ID = "back-to-root";

export function getShortcutDndId(id: string): string {
  return `shortcut:${id}`;
}

export function getGroupDndId(id: string): string {
  return `group:${id}`;
}

export type ShortcutDragData =
  | { type: "shortcut"; shortcut: Shortcut }
  | { type: "group"; group: ShortcutGroup };
