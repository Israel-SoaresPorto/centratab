import { expect, type Page } from "@playwright/test";
import type { ExtensionGlobal } from "./types";

export async function expectTheme(
  page: Page,
  theme: string,
  expected: boolean = true,
): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(async (expectedTheme) => {
        const result = await (
          globalThis as unknown as ExtensionGlobal
        ).chrome.storage.local.get("centratab:settings");

        return Boolean(
          result["centratab:settings"]?.appearance.theme === expectedTheme,
        );
      }, theme),
    )
    .toBe(expected);
}

export async function expectThemeMode(
  page: Page,
  mode: "light" | "dark" | "system",
  expected: boolean = true,
): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(async (expectedMode) => {
        const result = await (
          globalThis as unknown as ExtensionGlobal
        ).chrome.storage.local.get("centratab:settings");

        return Boolean(
          result["centratab:settings"]?.appearance.colorMode === expectedMode,
        );
      }, mode),
    )
    .toBe(expected);
}

export async function expectFontFamily(
  page: Page,
  fontFamily: "sans" | "serif" | "mono",
  expected: boolean = true,
): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(async (expectedFontFamily) => {
        const result = await (
          globalThis as unknown as ExtensionGlobal
        ).chrome.storage.local.get("centratab:settings");

        return Boolean(
          result["centratab:settings"]?.appearance.fontFamily ===
            expectedFontFamily,
        );
      }, fontFamily),
    )
    .toBe(expected);
}

export async function expectFontScale(
  page: Page,
  fontScale: "sm" | "md" | "lg",
  expected: boolean = true,
): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(async (expectedFontScale) => {
        const result = await (
          globalThis as unknown as ExtensionGlobal
        ).chrome.storage.local.get("centratab:settings");

        return Boolean(
          result["centratab:settings"]?.appearance.fontScale ===
            expectedFontScale,
        );
      }, fontScale),
    )
    .toBe(expected);
}

export async function expectDensity(
  page: Page,
  density: "compact" | "spacious",
  expected: boolean = true,
): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(async (expectedDensity) => {
        const result = await (
          globalThis as unknown as ExtensionGlobal
        ).chrome.storage.local.get("centratab:settings");

        return Boolean(
          result["centratab:settings"]?.appearance.density === expectedDensity,
        );
      }, density),
    )
    .toBe(expected);
}
