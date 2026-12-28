import type { Shortcut, ShortcutGroup } from "@/app/config/shortcuts";
import {
  type AppearanceSettings,
  COLOR_MODES,
  DENSITIES,
  type FeaturesSettings,
  FONT_FAMILIES,
  FONT_SCALES,
  SETTINGS_SCHEMA_VERSION,
  THEME_IDS,
  type UserSettings,
} from "@/app/settings/schema";
import { normalizeNonEmptyString } from "@/shared/utils/normalizers";
import { isOneOf, isRecord, type Result } from "@/shared/utils/types";
import { parseSafeHttpUrl } from "@/shared/utils/url";

export const MAX_SETTINGS_IMPORT_BYTES = 1024 * 1024;

export type ExportableAppearanceSettings = Omit<
  AppearanceSettings,
  "hasBackgroundImage"
>;

export interface ExportableUserSettings {
  version: typeof SETTINGS_SCHEMA_VERSION;
  features: FeaturesSettings;
  shortcuts: Shortcut[];
  shortcutGroups: ShortcutGroup[];
  appearance: ExportableAppearanceSettings;
}

export type SettingsImportResult = Result<ExportableUserSettings, string>;

/**
 * Gera o nome padrão do arquivo JSON de backup com base na data local.
 */
export function createSettingsExportFilename(date: Date = new Date()): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `centratab-config-${year}-${month}-${day}.json`;
}

/**
 * Converte `UserSettings` para o formato exportável, omitindo `hasBackgroundImage`
 * (a imagem de fundo permanece armazenada localmente no IndexedDB).
 */
export function toExportableUserSettings(
  settings: UserSettings,
): ExportableUserSettings {
  const { hasBackgroundImage: _hasBackgroundImage, ...appearance } =
    settings.appearance;

  return {
    version: settings.version,
    features: { ...settings.features },
    shortcuts: settings.shortcuts.map((shortcut) => ({
      id: shortcut.id,
      title: shortcut.title,
      url: shortcut.url,
      groupId: shortcut.groupId,
    })),
    shortcutGroups: settings.shortcutGroups.map((group) => ({
      id: group.id,
      title: group.title,
    })),
    appearance: { ...appearance },
  };
}

/**
 * Serializa as configurações do usuário em JSON legível (indentação de 2 espaços).
 */
export function serializeSettingsForExport(settings: UserSettings): string {
  return JSON.stringify(toExportableUserSettings(settings), null, 2);
}

/**
 * Valida o tamanho do arquivo selecionado antes da leitura.
 */
export function validateSettingsImportFile(
  file: Pick<Blob, "size">,
): Result<true, string> {
  if (file.size <= 0) {
    return {
      ok: false,
      error: "O arquivo selecionado está vazio.",
    };
  }

  if (file.size > MAX_SETTINGS_IMPORT_BYTES) {
    return {
      ok: false,
      error: "O arquivo excede o limite máximo de 1 MB.",
    };
  }

  return { ok: true, value: true };
}

function validateFeatures(raw: unknown): Result<FeaturesSettings, string> {
  if (!isRecord(raw)) {
    return {
      ok: false,
      error: 'O campo "features" é obrigatório e deve ser um objeto.',
    };
  }

  if (typeof raw.clock !== "boolean") {
    return {
      ok: false,
      error: 'O campo "features.clock" deve ser um valor booleano.',
    };
  }

  return {
    ok: true,
    value: {
      clock: raw.clock,
    },
  };
}

function validateAppearance(
  raw: unknown,
): Result<ExportableAppearanceSettings, string> {
  if (!isRecord(raw)) {
    return {
      ok: false,
      error: 'O campo "appearance" é obrigatório e deve ser um objeto.',
    };
  }

  if (!isOneOf(raw.theme, THEME_IDS)) {
    return {
      ok: false,
      error: 'O campo "appearance.theme" possui um valor inválido.',
    };
  }

  if (!isOneOf(raw.colorMode, COLOR_MODES)) {
    return {
      ok: false,
      error: 'O campo "appearance.colorMode" possui um valor inválido.',
    };
  }

  if (!isOneOf(raw.fontFamily, FONT_FAMILIES)) {
    return {
      ok: false,
      error: 'O campo "appearance.fontFamily" possui um valor inválido.',
    };
  }

  if (!isOneOf(raw.fontScale, FONT_SCALES)) {
    return {
      ok: false,
      error: 'O campo "appearance.fontScale" possui um valor inválido.',
    };
  }

  if (!isOneOf(raw.density, DENSITIES)) {
    return {
      ok: false,
      error: 'O campo "appearance.density" possui um valor inválido.',
    };
  }

  if (
    raw.hasBackgroundImage !== undefined &&
    typeof raw.hasBackgroundImage !== "boolean"
  ) {
    return {
      ok: false,
      error:
        'O campo "appearance.hasBackgroundImage" deve ser um valor booleano.',
    };
  }

  return {
    ok: true,
    value: {
      theme: raw.theme,
      colorMode: raw.colorMode,
      fontFamily: raw.fontFamily,
      fontScale: raw.fontScale,
      density: raw.density,
    },
  };
}

function validateShortcutGroups(raw: unknown): Result<ShortcutGroup[], string> {
  if (!Array.isArray(raw)) {
    return {
      ok: false,
      error: 'O campo "shortcutGroups" é obrigatório e deve ser uma lista.',
    };
  }

  const seenIds = new Set<string>();
  const groups: ShortcutGroup[] = [];

  for (let index = 0; index < raw.length; index += 1) {
    const item = raw[index];
    if (!isRecord(item)) {
      return {
        ok: false,
        error: `O grupo na posição ${index + 1} possui formato inválido.`,
      };
    }

    const id = normalizeNonEmptyString(item.id);
    const title = normalizeNonEmptyString(item.title);
    if (!id || !title) {
      return {
        ok: false,
        error: `O grupo na posição ${index + 1} deve conter "id" e "title" preenchidos.`,
      };
    }

    if (seenIds.has(id)) {
      return {
        ok: false,
        error: `Existem grupos com o mesmo identificador ("${id}").`,
      };
    }

    seenIds.add(id);
    groups.push({ id, title });
  }

  return { ok: true, value: groups };
}

function validateShortcuts(
  raw: unknown,
  validGroupIds: ReadonlySet<string>,
): Result<Shortcut[], string> {
  if (!Array.isArray(raw)) {
    return {
      ok: false,
      error: 'O campo "shortcuts" é obrigatório e deve ser uma lista.',
    };
  }

  const seenIds = new Set<string>();
  const shortcuts: Shortcut[] = [];

  for (let index = 0; index < raw.length; index += 1) {
    const item = raw[index];
    if (!isRecord(item)) {
      return {
        ok: false,
        error: `O atalho na posição ${index + 1} possui formato inválido.`,
      };
    }

    const id = normalizeNonEmptyString(item.id);
    const title = normalizeNonEmptyString(item.title);
    const url = normalizeNonEmptyString(item.url);

    if (!id || !title || !url) {
      return {
        ok: false,
        error: `O atalho na posição ${index + 1} deve conter "id", "title" e "url" preenchidos.`,
      };
    }

    if (seenIds.has(id)) {
      return {
        ok: false,
        error: `Existem atalhos com o mesmo identificador ("${id}").`,
      };
    }

    if (!parseSafeHttpUrl(url)) {
      return {
        ok: false,
        error: `O atalho "${title}" possui uma URL inválida ou não permitida.`,
      };
    }

    let groupId: string | null;
    if (item.groupId === null) {
      groupId = null;
    } else {
      const normalizedGroupId = normalizeNonEmptyString(item.groupId);
      if (!normalizedGroupId || !validGroupIds.has(normalizedGroupId)) {
        return {
          ok: false,
          error: `O atalho "${title}" referencia um grupo inexistente.`,
        };
      }
      groupId = normalizedGroupId;
    }

    seenIds.add(id);
    shortcuts.push({
      id,
      title,
      url,
      groupId,
    });
  }

  return { ok: true, value: shortcuts };
}

/**
 * Faz parsing e validação estrita de um JSON de configurações importado.
 * Rejeita qualquer erro de sintaxe, versão incompatível ou campo inválido
 * sem aplicar fallback silencioso.
 */
export function parseImportedSettingsJson(
  rawJson: string,
): SettingsImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      error: "O arquivo não contém um JSON válido.",
    };
  }

  if (!isRecord(parsed)) {
    return {
      ok: false,
      error:
        "A estrutura do arquivo é inválida: o conteúdo deve ser um objeto JSON.",
    };
  }

  if (parsed.version === undefined) {
    return {
      ok: false,
      error: "O arquivo não informa a versão das configurações.",
    };
  }

  if (parsed.version !== SETTINGS_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Versão de configurações não suportada: ${String(parsed.version)} (suportada: ${SETTINGS_SCHEMA_VERSION}).`,
    };
  }

  const featuresResult = validateFeatures(parsed.features);
  if (!featuresResult.ok) return featuresResult;

  const appearanceResult = validateAppearance(parsed.appearance);
  if (!appearanceResult.ok) return appearanceResult;

  const groupsResult = validateShortcutGroups(parsed.shortcutGroups);
  if (!groupsResult.ok) return groupsResult;

  const validGroupIds = new Set(groupsResult.value.map((group) => group.id));
  const shortcutsResult = validateShortcuts(parsed.shortcuts, validGroupIds);
  if (!shortcutsResult.ok) return shortcutsResult;

  return {
    ok: true,
    value: {
      version: SETTINGS_SCHEMA_VERSION,
      features: featuresResult.value,
      shortcuts: shortcutsResult.value,
      shortcutGroups: groupsResult.value,
      appearance: appearanceResult.value,
    },
  };
}

/**
 * Aplica as configurações importadas sobre o estado atual, preservando
 * `hasBackgroundImage` local (armazenado separadamente no IndexedDB).
 */
export function mergeImportedSettings(
  current: UserSettings,
  imported: ExportableUserSettings,
): UserSettings {
  return {
    version: imported.version,
    features: { ...imported.features },
    shortcuts: imported.shortcuts.map((shortcut) => ({
      id: shortcut.id,
      title: shortcut.title,
      url: shortcut.url,
      groupId: shortcut.groupId,
    })),
    shortcutGroups: imported.shortcutGroups.map((group) => ({
      id: group.id,
      title: group.title,
    })),
    appearance: {
      ...imported.appearance,
      hasBackgroundImage: current.appearance.hasBackgroundImage,
    },
  };
}
