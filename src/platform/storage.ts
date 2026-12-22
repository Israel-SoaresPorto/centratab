import { type Browser, browser } from "wxt/browser";
import {
  createDefaultUserSettings,
  normalizeUserSettings,
  type UserSettings,
} from "@/app/settings/schema";

export const SETTINGS_STORAGE_KEY = "centratab:settings";
export const BACKGROUND_IMAGE_STORAGE_KEY = "centratab:background-image";

export type SettingsChangeListener = (settings: UserSettings) => void;
export type SettingsUpdater = (current: UserSettings) => UserSettings;

/**
 * Carrega as configurações do usuário de `browser.storage.local`,
 * aplicando normalização e fallback seguro para os padrões da v1.
 */
export async function loadSettings(): Promise<UserSettings> {
  try {
    const result = await browser.storage.local.get(SETTINGS_STORAGE_KEY);
    return normalizeUserSettings(result[SETTINGS_STORAGE_KEY]);
  } catch {
    return createDefaultUserSettings();
  }
}

/**
 * Normaliza e salva as configurações do usuário em `browser.storage.local`.
 */
export async function saveSettings(
  settings: UserSettings,
): Promise<UserSettings> {
  const normalized = normalizeUserSettings(settings);
  await browser.storage.local.set({
    [SETTINGS_STORAGE_KEY]: normalized,
  });
  return normalized;
}

/**
 * Carrega as configurações atuais, aplica a função de atualização e persiste o resultado.
 */
export async function updateSettings(
  updater: SettingsUpdater,
): Promise<UserSettings> {
  const current = await loadSettings();
  const next = updater(current);
  return saveSettings(next);
}

/**
 * Restaura as configurações salvas para os padrões da v1.
 */
export async function resetSettings(): Promise<UserSettings> {
  return saveSettings(createDefaultUserSettings());
}

/**
 * Inscreve um listener para mudanças nas configurações em `browser.storage.local`.
 * Retorna a função para cancelar a inscrição.
 */
export function subscribeSettings(
  listener: SettingsChangeListener,
): () => void {
  const onChanged = browser.storage?.onChanged;
  if (!onChanged) {
    return () => {};
  }

  const handleChange = (
    changes: Record<string, Browser.storage.StorageChange>,
    areaName: string,
  ) => {
    if (areaName !== "local") return;
    if (!(SETTINGS_STORAGE_KEY in changes)) return;

    const change = changes[SETTINGS_STORAGE_KEY];
    listener(normalizeUserSettings(change?.newValue));
  };

  onChanged.addListener(handleChange);
  return () => {
    onChanged.removeListener(handleChange);
  };
}

/**
 * Carrega a imagem de fundo armazenada na chave dedicada de `browser.storage.local`.
 */
export async function loadBackgroundImage(): Promise<string | null> {
  try {
    const result = await browser.storage.local.get(
      BACKGROUND_IMAGE_STORAGE_KEY,
    );
    const value = result[BACKGROUND_IMAGE_STORAGE_KEY];
    return typeof value === "string" && value.trim().length > 0 ? value : null;
  } catch {
    return null;
  }
}

/**
 * Salva (ou remove, se `null`/vazio) a imagem de fundo na chave dedicada de `browser.storage.local`.
 */
export async function saveBackgroundImage(
  dataUrl: string | null,
): Promise<string | null> {
  if (typeof dataUrl !== "string" || dataUrl.trim().length === 0) {
    await clearBackgroundImage();
    return null;
  }

  await browser.storage.local.set({
    [BACKGROUND_IMAGE_STORAGE_KEY]: dataUrl,
  });
  return dataUrl;
}

/**
 * Remove a imagem de fundo armazenada em `browser.storage.local`.
 */
export async function clearBackgroundImage(): Promise<void> {
  await browser.storage.local.remove(BACKGROUND_IMAGE_STORAGE_KEY);
}
