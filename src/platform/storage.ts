import { type Browser, browser } from "wxt/browser";
import {
  createDefaultUserSettings,
  normalizeUserSettings,
  parseUserSettings,
  type UserSettings,
} from "@/app/settings/schema";

export const SETTINGS_STORAGE_KEY = "centratab:settings";

export type SettingsChangeListener = (settings: UserSettings) => void;
export type SettingsUpdater = (current: UserSettings) => UserSettings;

let writeQueue: Promise<unknown> = Promise.resolve();

function enqueueWrite<T>(operation: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(operation, operation);
  writeQueue = next.catch(() => {});
  return next;
}

async function readSettingsForWrite(): Promise<UserSettings> {
  const result = await browser.storage.local.get(SETTINGS_STORAGE_KEY);
  return parseUserSettings(result[SETTINGS_STORAGE_KEY]);
}

async function writeNormalizedSettings(
  settings: UserSettings,
): Promise<UserSettings> {
  const normalized = normalizeUserSettings(settings);
  await browser.storage.local.set({
    [SETTINGS_STORAGE_KEY]: normalized,
  });
  return normalized;
}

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
 * As gravações são serializadas para evitar condições de corrida.
 */
export function saveSettings(settings: UserSettings): Promise<UserSettings> {
  return enqueueWrite(() => writeNormalizedSettings(settings));
}

/**
 * Carrega as configurações atuais, aplica a função de atualização e persiste o resultado.
 * Operações concorrentes são serializadas e falhas de leitura ou versões incompatíveis
 * abortam a escrita para evitar sobrescrever os dados do usuário.
 */
export function updateSettings(
  updater: SettingsUpdater,
): Promise<UserSettings> {
  return enqueueWrite(async () => {
    const current = await readSettingsForWrite();
    const next = updater(current);
    return writeNormalizedSettings(next);
  });
}

/**
 * Restaura as configurações salvas para os padrões da v1.
 */
export function resetSettings(): Promise<UserSettings> {
  return enqueueWrite(() =>
    writeNormalizedSettings(createDefaultUserSettings()),
  );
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
