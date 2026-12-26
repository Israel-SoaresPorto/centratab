import { expect, type Page } from "@playwright/test";
import type { Shortcut } from "@/app/config/shortcuts";
import { createDefaultUserSettings } from "@/app/settings/schema";
import type { ExtensionGlobal } from "./types";

export async function expectShortcutData(
  page: Page,
  title: string,
  expected: boolean = true,
): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(async (expectedTitle) => {
        const result = await (
          globalThis as unknown as ExtensionGlobal
        ).chrome.storage.local.get("centratab:settings");

        return Boolean(
          result["centratab:settings"]?.shortcuts?.some(
            (shortcut: Shortcut) => shortcut.title === expectedTitle,
          ),
        );
      }, title),
    )
    .toBe(expected);
}

export async function expectShortcutGroupData(
  page: Page,
  title: string,
  expected: boolean = true,
): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(async (expectedTitle) => {
        const result = await (
          globalThis as unknown as ExtensionGlobal
        ).chrome.storage.local.get("centratab:settings");

        return Boolean(
          result["centratab:settings"]?.shortcutGroups?.some(
            (group: { title: string }) => group.title === expectedTitle,
          ),
        );
      }, title),
    )
    .toBe(expected);
}

export async function expectShortcutGroupContainsShortcut(
  page: Page,
  groupTitle: string,
  shortcutTitle: string,
  expected: boolean = true,
): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(
        async ({ groupTitle, shortcutTitle }) => {
          const result = await (
            globalThis as unknown as ExtensionGlobal
          ).chrome.storage.local.get("centratab:settings");

          const group = result["centratab:settings"]?.shortcutGroups?.find(
            (group: { title: string }) => group.title === groupTitle,
          );

          if (!group) return false;

          return Boolean(
            result["centratab:settings"]?.shortcuts?.some(
              (shortcut: Shortcut) =>
                shortcut.groupId === group.id &&
                shortcut.title === shortcutTitle,
            ),
          );
        },
        { groupTitle, shortcutTitle },
      ),
    )
    .toBe(expected);
}

export async function expectShortcutGroupOrder(
  page: Page,
  groupTitle: string,
  expectedTitles: string[],
): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(async (targetGroupTitle) => {
        const result = await (
          globalThis as unknown as ExtensionGlobal
        ).chrome.storage.local.get("centratab:settings");

        const group = result["centratab:settings"]?.shortcutGroups?.find(
          (group: { title: string }) => group.title === targetGroupTitle,
        );

        if (!group) return [];

        return (
          result["centratab:settings"]?.shortcuts
            ?.filter((shortcut: Shortcut) => shortcut.groupId === group.id)
            .map((shortcut: Shortcut) => shortcut.title) ?? []
        );
      }, groupTitle),
    )
    .toEqual(expectedTitles);
}

export async function setShortcutGroup(
  page: Page,
  title: string,
  shortcuts?: Pick<Shortcut, "title" | "url">[],
): Promise<void> {
  const defaultSettings = createDefaultUserSettings();

  await page.evaluate(
    async ({ title, defaultSettings, shortcuts }) => {
      const result = await (
        globalThis as unknown as ExtensionGlobal
      ).chrome.storage.local.get("centratab:settings");

      const settings = result["centratab:settings"] ?? defaultSettings;

      const groupID = crypto.randomUUID();

      await (globalThis as unknown as ExtensionGlobal).chrome.storage.local.set(
        {
          "centratab:settings": {
            ...settings,
            shortcuts: [
              ...settings.shortcuts,
              ...shortcuts.map((shortcut) => ({
                ...shortcut,
                id: crypto.randomUUID(),
                groupId: groupID,
              })),
            ],
            shortcutGroups: [
              ...settings.shortcutGroups,
              { id: groupID, title },
            ],
          },
        },
      );
    },
    { title, defaultSettings, shortcuts: shortcuts ?? [] },
  );
}
