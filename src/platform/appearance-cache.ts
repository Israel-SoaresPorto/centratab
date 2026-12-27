import {
  type AppearanceSettings,
  normalizeAppearanceSettings,
} from "@/app/settings/schema";
import { isRecord } from "@/shared/utils/types";

export const APPEARANCE_CACHE_STORAGE_KEY = "centratab:appearance-cache";

function getLocalStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Persiste um snapshot leve da aparência em `localStorage` para leitura síncrona
 * no boot (`public/theme-init.js`), evitando FOUC antes do primeiro paint.
 */
export function writeAppearanceCache(appearance: AppearanceSettings): void {
  const storage = getLocalStorage();
  if (!storage) return;

  try {
    const normalized = normalizeAppearanceSettings(appearance);
    storage.setItem(APPEARANCE_CACHE_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Falhas de cota ou restrição de acesso não devem interromper a aplicação.
  }
}

/**
 * Lê e normaliza o snapshot de aparência armazenado em `localStorage`.
 * Retorna `null` se não houver cache ou se os dados estiverem corrompidos.
 */
export function readAppearanceCache(): AppearanceSettings | null {
  const storage = getLocalStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(APPEARANCE_CACHE_STORAGE_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;

    return normalizeAppearanceSettings(parsed);
  } catch {
    return null;
  }
}

/**
 * Remove o snapshot de aparência do `localStorage`.
 */
export function clearAppearanceCache(): void {
  const storage = getLocalStorage();
  if (!storage) return;

  try {
    storage.removeItem(APPEARANCE_CACHE_STORAGE_KEY);
  } catch {
    // Ignora erros em ambientes com storage restrito.
  }
}
