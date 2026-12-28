import { describe, expect, it } from "vitest";
import {
  applyThemeSelection,
  COLOR_MODE_OPTIONS,
  DENSITY_OPTIONS,
  FONT_FAMILY_OPTIONS,
  FONT_SCALE_OPTIONS,
  getThemeBootBackground,
  getThemeConfig,
  isFixedDarkTheme,
  resolveEffectiveColorMode,
  THEME_CONFIGS,
} from "@/app/config/appearance";
import {
  COLOR_MODES,
  DEFAULT_APPEARANCE_SETTINGS,
  DENSITIES,
  FONT_FAMILIES,
  FONT_SCALES,
  THEME_IDS,
} from "@/app/settings/schema";

describe("app/config/appearance", () => {
  it("expõe os 6 temas oficiais na ordem esperada e alinhados ao schema", () => {
    expect(THEME_CONFIGS.map((theme) => theme.id)).toEqual([...THEME_IDS]);
    expect(THEME_CONFIGS).toHaveLength(6);

    for (const themeId of THEME_IDS) {
      const config = getThemeConfig(themeId);
      expect(config.id).toBe(themeId);
      expect(config.label.length).toBeGreaterThan(0);
      expect(config.swatches.light.background).toMatch(/^#[0-9A-F]{6}$/i);
      expect(config.swatches.dark.background).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  it("expõe opções completas para modo de cor, tipografia, escala e densidade", () => {
    expect(COLOR_MODE_OPTIONS.map((option) => option.id)).toEqual([
      ...COLOR_MODES,
    ]);
    expect(FONT_FAMILY_OPTIONS.map((option) => option.id)).toEqual([
      ...FONT_FAMILIES,
    ]);
    expect(FONT_SCALE_OPTIONS.map((option) => option.id)).toEqual([
      ...FONT_SCALES,
    ]);
    expect(DENSITY_OPTIONS.map((option) => option.id)).toEqual([
      "spacious",
      "compact",
    ]);
    expect(new Set(DENSITY_OPTIONS.map((option) => option.id))).toEqual(
      new Set(DENSITIES),
    );
  });

  it("identifica apenas dracula e midnight como temas escuros fixos", () => {
    expect(isFixedDarkTheme("dracula")).toBe(true);
    expect(isFixedDarkTheme("midnight")).toBe(true);
    expect(isFixedDarkTheme("clean-minimal")).toBe(false);
    expect(isFixedDarkTheme("soft-paper")).toBe(false);
    expect(isFixedDarkTheme("nord")).toBe(false);
    expect(isFixedDarkTheme("sage-nature")).toBe(false);
  });

  it("mantém dracula e midnight sempre em dark, independentemente do modo ou SO", () => {
    for (const fixedTheme of ["dracula", "midnight"] as const) {
      expect(resolveEffectiveColorMode(fixedTheme, "system", false)).toBe(
        "dark",
      );
      expect(resolveEffectiveColorMode(fixedTheme, "system", true)).toBe(
        "dark",
      );
      expect(resolveEffectiveColorMode(fixedTheme, "light", false)).toBe(
        "dark",
      );
      expect(resolveEffectiveColorMode(fixedTheme, "dark", false)).toBe("dark");
    }
  });

  it("resolve modo claro/escuro corretamente para temas adaptáveis", () => {
    for (const adaptiveTheme of [
      "clean-minimal",
      "soft-paper",
      "nord",
      "sage-nature",
    ] as const) {
      expect(resolveEffectiveColorMode(adaptiveTheme, "system", false)).toBe(
        "light",
      );
      expect(resolveEffectiveColorMode(adaptiveTheme, "system", true)).toBe(
        "dark",
      );
      expect(resolveEffectiveColorMode(adaptiveTheme, "light", true)).toBe(
        "light",
      );
      expect(resolveEffectiveColorMode(adaptiveTheme, "dark", false)).toBe(
        "dark",
      );
    }
  });

  it("retorna a cor de boot imediata correspondente ao tema e modo efetivo", () => {
    expect(getThemeBootBackground("clean-minimal", "light")).toBe("#FFFFFF");
    expect(getThemeBootBackground("clean-minimal", "dark")).toBe("#141414");
    expect(getThemeBootBackground("dracula", "dark")).toBe("#282A36");
    expect(getThemeBootBackground("midnight", "dark")).toBe("#000000");
    expect(getThemeBootBackground("soft-paper", "light")).toBe("#F5F0E8");
    expect(getThemeBootBackground("nord", "dark")).toBe("#2E3440");
    expect(getThemeBootBackground("sage-nature", "light")).toBe("#F0F4F0");
  });

  it("aplica presets de tipografia e densidade ao trocar tema preservando as demais preferências", () => {
    const base = {
      ...DEFAULT_APPEARANCE_SETTINGS,
      colorMode: "light" as const,
      fontScale: "lg" as const,
      hasBackgroundImage: true,
    };

    expect(applyThemeSelection(base, "soft-paper")).toEqual({
      theme: "soft-paper",
      colorMode: "light",
      fontFamily: "serif",
      fontScale: "lg",
      density: "spacious",
      hasBackgroundImage: true,
    });

    expect(applyThemeSelection(base, "dracula")).toEqual({
      theme: "dracula",
      colorMode: "light",
      fontFamily: "mono",
      fontScale: "lg",
      density: "compact",
      hasBackgroundImage: true,
    });

    expect(applyThemeSelection(base, "midnight")).toEqual({
      theme: "midnight",
      colorMode: "light",
      fontFamily: "mono",
      fontScale: "lg",
      density: "compact",
      hasBackgroundImage: true,
    });

    expect(applyThemeSelection(base, "nord")).toEqual({
      theme: "nord",
      colorMode: "light",
      fontFamily: "sans",
      fontScale: "lg",
      density: "spacious",
      hasBackgroundImage: true,
    });
  });
});
