import {
  createDefaultShortcuts,
  normalizeShortcutGroups,
  normalizeShortcuts,
  type Shortcut,
  type ShortcutGroup,
} from "@/app/config/shortcuts";
import { isOneOf, isRecord } from "@/shared/utils/types";

export const SETTINGS_SCHEMA_VERSION = 1 as const;

export const THEME_IDS = [
  "clean-minimal",
  "soft-paper",
  "dracula",
  "nord",
  "sage-nature",
  "midnight",
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export const COLOR_MODES = ["system", "light", "dark"] as const;

export type ColorMode = (typeof COLOR_MODES)[number];

export const FONT_FAMILIES = ["sans", "serif", "mono"] as const;

export type FontFamily = (typeof FONT_FAMILIES)[number];

export const FONT_SCALES = ["sm", "md", "lg"] as const;

export type FontScale = (typeof FONT_SCALES)[number];

export const DENSITIES = ["compact", "spacious"] as const;

export type Density = (typeof DENSITIES)[number];

export interface AppearanceSettings {
  theme: ThemeId;
  colorMode: ColorMode;
  fontFamily: FontFamily;
  fontScale: FontScale;
  density: Density;
  hasBackgroundImage: boolean;
}

export interface FeaturesSettings {
  clock: boolean;
}

export interface UserSettings {
  version: typeof SETTINGS_SCHEMA_VERSION;
  features: FeaturesSettings;
  shortcuts: Shortcut[];
  shortcutGroups: ShortcutGroup[];
  appearance: AppearanceSettings;
}

export const DEFAULT_FEATURES_SETTINGS: Readonly<FeaturesSettings> = {
  clock: true,
};

export const DEFAULT_APPEARANCE_SETTINGS: Readonly<AppearanceSettings> = {
  theme: "clean-minimal",
  colorMode: "system",
  fontFamily: "sans",
  fontScale: "md",
  density: "spacious",
  hasBackgroundImage: false,
};

/**
 * Erro lançado quando as configurações armazenadas possuem uma versão de schema
 * desconhecida ou superior à suportada por esta versão da extensão.
 */
export class UnsupportedSettingsVersionError extends Error {
  readonly foundVersion: unknown;

  constructor(foundVersion: unknown) {
    super(
      `Versão de configurações não suportada: ${String(foundVersion)} (suportada: ${SETTINGS_SCHEMA_VERSION}).`,
    );
    this.name = "UnsupportedSettingsVersionError";
    this.foundVersion = foundVersion;
  }
}

/**
 * Cria uma nova instância das configurações padrão.
 */
export function createDefaultUserSettings(): UserSettings {
  return {
    version: SETTINGS_SCHEMA_VERSION,
    features: { ...DEFAULT_FEATURES_SETTINGS },
    shortcuts: createDefaultShortcuts(),
    shortcutGroups: [],
    appearance: { ...DEFAULT_APPEARANCE_SETTINGS },
  };
}

export function normalizeAppearanceSettings(raw: unknown): AppearanceSettings {
  if (!isRecord(raw)) {
    return { ...DEFAULT_APPEARANCE_SETTINGS };
  }

  return {
    theme: isOneOf(raw.theme, THEME_IDS)
      ? raw.theme
      : DEFAULT_APPEARANCE_SETTINGS.theme,
    colorMode: isOneOf(raw.colorMode, COLOR_MODES)
      ? raw.colorMode
      : DEFAULT_APPEARANCE_SETTINGS.colorMode,
    fontFamily: isOneOf(raw.fontFamily, FONT_FAMILIES)
      ? raw.fontFamily
      : DEFAULT_APPEARANCE_SETTINGS.fontFamily,
    fontScale: isOneOf(raw.fontScale, FONT_SCALES)
      ? raw.fontScale
      : DEFAULT_APPEARANCE_SETTINGS.fontScale,
    density: isOneOf(raw.density, DENSITIES)
      ? raw.density
      : DEFAULT_APPEARANCE_SETTINGS.density,
    hasBackgroundImage:
      typeof raw.hasBackgroundImage === "boolean"
        ? raw.hasBackgroundImage
        : DEFAULT_APPEARANCE_SETTINGS.hasBackgroundImage,
  };
}

function normalizeFeaturesSettings(raw: unknown): FeaturesSettings {
  if (!isRecord(raw)) {
    return { ...DEFAULT_FEATURES_SETTINGS };
  }

  return {
    clock:
      typeof raw.clock === "boolean"
        ? raw.clock
        : DEFAULT_FEATURES_SETTINGS.clock,
  };
}

/**
 * Migra configurações brutas para a versão atual do schema (`v1`).
 * Retorna `null` quando o valor não é um objeto válido (permitindo fallback seguro).
 * Lança `UnsupportedSettingsVersionError` para versões desconhecidas ou futuras,
 * evitando perda silenciosa de dados em downgrades ou versões ainda sem migração.
 */
export function migrateSettings(raw: unknown): Record<string, unknown> | null {
  if (!isRecord(raw)) {
    return null;
  }

  if (raw.version === undefined) {
    return raw;
  }

  switch (raw.version) {
    case SETTINGS_SCHEMA_VERSION:
      return raw;
    default:
      throw new UnsupportedSettingsVersionError(raw.version);
  }
}

/**
 * Valida, migra e normaliza configurações brutas.
 * Diferente de `normalizeUserSettings`, propaga `UnsupportedSettingsVersionError`
 * quando encontra uma versão desconhecida ou superior à suportada.
 */
export function parseUserSettings(raw: unknown): UserSettings {
  const migrated = migrateSettings(raw);
  if (!migrated) {
    return createDefaultUserSettings();
  }

  const shortcutGroups = normalizeShortcutGroups(migrated.shortcutGroups);
  const validGroupIds = new Set(shortcutGroups.map((group) => group.id));

  return {
    version: SETTINGS_SCHEMA_VERSION,
    features: normalizeFeaturesSettings(migrated.features),
    shortcuts: normalizeShortcuts(migrated.shortcuts, validGroupIds),
    shortcutGroups,
    appearance: normalizeAppearanceSettings(migrated.appearance),
  };
}

/**
 * Valida e normaliza configurações brutas vindas do storage ou de importação,
 * aplicando fallback seguro para os padrões em caso de dados ausentes,
 * parciais, corrompidos ou com versão incompatível.
 */
export function normalizeUserSettings(raw: unknown): UserSettings {
  try {
    return parseUserSettings(raw);
  } catch (error) {
    if (error instanceof UnsupportedSettingsVersionError) {
      return createDefaultUserSettings();
    }
    throw error;
  }
}
