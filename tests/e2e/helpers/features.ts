import { expect, type Page } from "@playwright/test";
import type { FeaturesSettings } from "@/app/settings/schema";
import type { ExtensionGlobal } from "./types";

export function expectFeature(
  page: Page,
  feature: keyof FeaturesSettings,
  enabled: boolean,
) {
  return expect
    .poll(() =>
      page.evaluate(async (featureKey) => {
        const result = await (
          globalThis as unknown as ExtensionGlobal
        ).chrome.storage.local.get("centratab:settings");

        return result["centratab:settings"]?.features?.[featureKey];
      }, feature),
    )
    .toBe(enabled);
}
