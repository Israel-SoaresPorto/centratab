import {
  type EffectiveColorMode,
  resolveEffectiveColorMode,
} from "@/app/config/appearance";
import type { AppearanceSettings } from "@/app/settings/schema";
import { writeAppearanceCache } from "@/platform/appearance-cache";

function setDatasetIfChanged(
  dataset: DOMStringMap,
  key: string,
  value: string,
): void {
  if (dataset[key] !== value) {
    dataset[key] = value;
  }
}

/**
 * Aplica as preferências de aparência ao elemento raiz (`<html>`), remove o
 * fundo inline temporário do script anti-FOUC e sincroniza o cache em `localStorage`.
 */
export function applyAppearanceToDocument(
  appearance: AppearanceSettings,
  systemPrefersDark: boolean,
): EffectiveColorMode {
  const effectiveColorMode = resolveEffectiveColorMode(
    appearance.theme,
    appearance.colorMode,
    systemPrefersDark,
  );

  if (typeof document !== "undefined") {
    const root = document.documentElement;
    setDatasetIfChanged(root.dataset, "theme", appearance.theme);
    setDatasetIfChanged(root.dataset, "colorMode", effectiveColorMode);
    setDatasetIfChanged(root.dataset, "fontFamily", appearance.fontFamily);
    setDatasetIfChanged(root.dataset, "fontScale", appearance.fontScale);
    setDatasetIfChanged(root.dataset, "density", appearance.density);
    setDatasetIfChanged(
      root.dataset,
      "hasBackground",
      appearance.hasBackgroundImage ? "true" : "false",
    );

    if (root.style.colorScheme !== effectiveColorMode) {
      root.style.colorScheme = effectiveColorMode;
    }

    if (root.style.backgroundColor) {
      root.style.backgroundColor = "";
    }
  }

  writeAppearanceCache(appearance);
  return effectiveColorMode;
}
