import { isOneOf, isRecord } from "@/shared/utils/types";
import { VIEW_IDS, type ViewId } from "../types";

export const ENABLED_VIEWS: readonly ViewId[] = ["home"];

export interface ViewsSettings {
  enabled: ViewId[];
  lastActiveId: ViewId | null;
}

/**
 * Verifica se o valor é um ID de view válido.
 */
export function isViewId(value: unknown): value is ViewId {
  return isOneOf(value, VIEW_IDS);
}

/**
 * Normaliza as configurações de views fornecidas.
 * Se o valor fornecido não for um registro, retorna as configurações padrão.
 * Uma lista vazia `enabled: []` é preservada intencionalmente; já uma lista
 * não vazia composta apenas por IDs inválidos faz fallback para `ENABLED_VIEWS`.
 */
export function normalizeViewsSettings(raw: unknown): ViewsSettings {
  const defaultEnabled: ViewId[] = [...ENABLED_VIEWS];

  if (!isRecord(raw)) {
    return {
      enabled: defaultEnabled,
      lastActiveId: defaultEnabled[0] ?? null,
    };
  }

  let enabled: ViewId[];
  if (Array.isArray(raw.enabled)) {
    if (raw.enabled.length === 0) {
      enabled = [];
    } else {
      const seen = new Set<ViewId>();
      const validIds: ViewId[] = [];

      for (const item of raw.enabled) {
        if (!isViewId(item) || seen.has(item)) continue;
        seen.add(item);
        validIds.push(item);
      }

      enabled = validIds.length > 0 ? validIds : defaultEnabled;
    }
  } else {
    enabled = defaultEnabled;
  }

  let lastActiveId: ViewId | null;
  if (enabled.length === 0) {
    lastActiveId = null;
  } else if (isViewId(raw.lastActiveId) && enabled.includes(raw.lastActiveId)) {
    lastActiveId = raw.lastActiveId;
  } else {
    lastActiveId = enabled[0] ?? null;
  }

  return {
    enabled,
    lastActiveId,
  };
}
