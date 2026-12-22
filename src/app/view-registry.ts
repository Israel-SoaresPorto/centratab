import { Home, type LucideIcon } from "lucide-react";
import type { ComponentType } from "react";
import { HomeView } from "@/views/home-view";
import { ENABLED_VIEWS } from "./config/views";
import type { ViewId } from "./types";

export interface ViewDefinition<T extends string = ViewId> {
  id: T;
  title: string;
  icon: LucideIcon;
  component: ComponentType;
}

export type ViewRegistry<T extends string = ViewId> = Readonly<
  Partial<Record<T, ViewDefinition<T>>>
>;

export const VIEW_REGISTRY: Readonly<Record<ViewId, ViewDefinition>> = {
  home: {
    id: "home",
    title: "Início",
    icon: Home,
    component: HomeView,
  },
};

/**
 * Resolve a lista de Views habilitadas, filtrando e ordenando conforme a lista de IDs habilitados.
 */
export function resolveEnabledViews<TId extends string>(
  enabledIds: readonly TId[],
  registry: ViewRegistry<TId>,
): ViewDefinition<TId>[] {
  const seen = new Set<TId>();
  const views: ViewDefinition<TId>[] = [];

  for (const id of enabledIds) {
    if (seen.has(id)) continue;
    const view = registry[id];
    if (!view) continue;
    seen.add(id);
    views.push(view);
  }

  return views;
}

/**
 * Retorna a lista de Views habilitadas, filtrando e ordenando conforme a lista de IDs habilitados.
 */
export function getEnabledViews(): ViewDefinition[] {
  return resolveEnabledViews(ENABLED_VIEWS, VIEW_REGISTRY);
}

/**
 * Resolve a View ativa a partir da lista de Views habilitadas e do ID da View ativa.
 * Se o ID da View ativa não for encontrado, retorna a primeira View habilitada.
 * Se não houver Views habilitadas, retorna null.
 */
export function resolveActiveView<TId extends string>(
  views: readonly ViewDefinition<TId>[],
  activeViewId: TId | null | undefined,
): ViewDefinition<TId> | null {
  if (views.length === 0) return null;

  if (activeViewId != null) {
    const match = views.find((view) => view.id === activeViewId);
    if (match) return match;
  }

  return views[0] ?? null;
}
