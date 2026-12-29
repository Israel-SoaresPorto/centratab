import type {
  AppearanceSettings,
  ColorMode,
  Density,
  FontFamily,
  FontScale,
  ThemeId,
} from "@/app/settings/schema";

export type EffectiveColorMode = "light" | "dark";

export interface ThemePreviewSwatches {
  background: string;
  surface: string;
  accent: string;
}

export interface ThemeConfig {
  id: ThemeId;
  label: string;
  description: string;
  fixedColorMode?: EffectiveColorMode;
  defaultFontFamily: FontFamily;
  defaultDensity: Density;
  swatches: Record<EffectiveColorMode, ThemePreviewSwatches>;
  bootBackground: Record<EffectiveColorMode, string>;
}

export interface AppearanceOption<T extends string> {
  id: T;
  label: string;
  description?: string;
}

const DRACULA_SWATCHES: ThemePreviewSwatches = {
  background: "#282A36",
  surface: "#21222C",
  accent: "#BD93F9",
};

const MIDNIGHT_SWATCHES: ThemePreviewSwatches = {
  background: "#000000",
  surface: "#0D0D0D",
  accent: "#E0E0E0",
};

/**
 * Catálogo oficial dos 6 temas do CentraTab conforme `CentraTab_Temas.md` e `DEC-004`.
 * Dracula e Midnight possuem modo escuro fixo (sem variante clara).
 */
export const THEME_CONFIGS: readonly ThemeConfig[] = [
  {
    id: "clean-minimal",
    label: "Clean Minimal",
    description: "Máxima legibilidade com neutros limpos e azul sóbrio.",
    defaultFontFamily: "sans",
    defaultDensity: "spacious",
    swatches: {
      light: { background: "#FFFFFF", surface: "#F7F7F5", accent: "#2563EB" },
      dark: { background: "#141414", surface: "#1E1E1E", accent: "#3B82F6" },
    },
    bootBackground: {
      light: "#FFFFFF",
      dark: "#141414",
    },
  },
  {
    id: "soft-paper",
    label: "Soft Paper",
    description: "Tons quentes inspirados em papel para leitura confortável.",
    defaultFontFamily: "serif",
    defaultDensity: "spacious",
    swatches: {
      light: { background: "#F5F0E8", surface: "#EDE8DC", accent: "#8B5E3C" },
      dark: { background: "#1C1810", surface: "#252018", accent: "#C49A6C" },
    },
    bootBackground: {
      light: "#F5F0E8",
      dark: "#1C1810",
    },
  },
  {
    id: "dracula",
    label: "Dracula",
    description: "Alto contraste escuro com roxo profundo e acentos vibrantes.",
    fixedColorMode: "dark",
    defaultFontFamily: "mono",
    defaultDensity: "compact",
    swatches: {
      light: DRACULA_SWATCHES,
      dark: DRACULA_SWATCHES,
    },
    bootBackground: {
      light: "#282A36",
      dark: "#282A36",
    },
  },
  {
    id: "nord",
    label: "Nord",
    description: "Paleta fria nórdica de baixo contraste para foco prolongado.",
    defaultFontFamily: "sans",
    defaultDensity: "spacious",
    swatches: {
      light: { background: "#ECEFF4", surface: "#E5E9F0", accent: "#5E81AC" },
      dark: { background: "#2E3440", surface: "#3B4252", accent: "#88C0D0" },
    },
    bootBackground: {
      light: "#ECEFF4",
      dark: "#2E3440",
    },
  },
  {
    id: "sage-nature",
    label: "Sage & Nature",
    description: "Verdes sálvia suaves de baixa saturação e visual orgânico.",
    defaultFontFamily: "sans",
    defaultDensity: "spacious",
    swatches: {
      light: { background: "#F0F4F0", surface: "#E8EEE8", accent: "#4A7C59" },
      dark: { background: "#141C15", surface: "#1C271D", accent: "#6BAF7E" },
    },
    bootBackground: {
      light: "#F0F4F0",
      dark: "#141C15",
    },
  },
  {
    id: "midnight",
    label: "Midnight",
    description: "Modo escuro verdadeiro em preto puro para imersão total.",
    fixedColorMode: "dark",
    defaultFontFamily: "mono",
    defaultDensity: "compact",
    swatches: {
      light: MIDNIGHT_SWATCHES,
      dark: MIDNIGHT_SWATCHES,
    },
    bootBackground: {
      light: "#000000",
      dark: "#000000",
    },
  },
];

export const THEME_CONFIG_MAP: Readonly<Record<ThemeId, ThemeConfig>> =
  Object.fromEntries(
    THEME_CONFIGS.map((config) => [config.id, config]),
  ) as Record<ThemeId, ThemeConfig>;

export const COLOR_MODE_OPTIONS: readonly AppearanceOption<ColorMode>[] = [
  { id: "system", label: "Sistema" },
  { id: "light", label: "Claro" },
  { id: "dark", label: "Escuro" },
];

export const FONT_FAMILY_OPTIONS: readonly AppearanceOption<FontFamily>[] = [
  { id: "sans", label: "Sans-Serif", description: "Inter" },
  { id: "serif", label: "Serif", description: "Merriweather" },
  { id: "mono", label: "Monospace", description: "JetBrains Mono" },
];

export const FONT_SCALE_OPTIONS: readonly AppearanceOption<FontScale>[] = [
  { id: "sm", label: "Pequeno", description: "14px" },
  { id: "md", label: "Médio", description: "16px" },
  { id: "lg", label: "Grande", description: "18px" },
];

export const DENSITY_OPTIONS: readonly AppearanceOption<Density>[] = [
  { id: "spacious", label: "Espaçado" },
  { id: "compact", label: "Compacto" },
];

/**
 * Retorna a configuração completa de um tema pelo seu identificador.
 */
export function getThemeConfig(theme: ThemeId): ThemeConfig {
  return THEME_CONFIG_MAP[theme];
}

/**
 * Indica se o tema possui esquema escuro fixo (ignora o modo claro).
 */
export function isFixedDarkTheme(theme: ThemeId): boolean {
  return THEME_CONFIG_MAP[theme].fixedColorMode === "dark";
}

/**
 * Resolve o modo de cor efetivo (`light` ou `dark`) considerando:
 * 1. Temas de modo fixo (`dracula` e `midnight` permanecem sempre em `dark`);
 * 2. Preferência explícita (`light` ou `dark`);
 * 3. Preferência do sistema operacional quando `colorMode === "system"`.
 */
export function resolveEffectiveColorMode(
  theme: ThemeId,
  colorMode: ColorMode,
  systemPrefersDark: boolean,
): EffectiveColorMode {
  const config = THEME_CONFIG_MAP[theme];
  if (config.fixedColorMode) {
    return config.fixedColorMode;
  }

  if (colorMode === "system") {
    return systemPrefersDark ? "dark" : "light";
  }

  return colorMode;
}

/**
 * Retorna a cor de fundo imediata (`hex`) para prevenção de FOUC antes do primeiro paint.
 */
export function getThemeBootBackground(
  theme: ThemeId,
  effectiveColorMode: EffectiveColorMode,
): string {
  return THEME_CONFIG_MAP[theme].bootBackground[effectiveColorMode];
}

/**
 * Aplica a troca de tema junto com os presets sugeridos de tipografia e densidade,
 * preservando `colorMode`, `fontScale` e `hasBackgroundImage`.
 */
export function applyThemeSelection(
  current: AppearanceSettings,
  nextTheme: ThemeId,
): AppearanceSettings {
  const config = THEME_CONFIG_MAP[nextTheme];

  return {
    ...current,
    theme: nextTheme,
    fontFamily: config.defaultFontFamily,
    density: config.defaultDensity,
  };
}
