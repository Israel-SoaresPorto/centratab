import type { ComponentType } from "react";
import { Home, type LucideIcon } from "lucide-react";
import { ENABLED_VIEWS } from "./config/views";
import type { ViewId } from "./types";

export interface ViewDefinition<T extends string = ViewId> {
  readonly id: T;
  readonly title: string;
  readonly icon: LucideIcon;
  readonly component: ComponentType;
}

export type ViewRegistry<T extends string = ViewId> = Readonly<
  Partial<Record<T, ViewDefinition<T>>>
>;

/**
 * Placeholder mínimo até a Fase 4 implementar a View Início em src/views/home/.
 */
function HomeViewPlaceholder() {
  return null;
}

export const VIEW_REGISTRY: Readonly<Record<ViewId, ViewDefinition>> = {
  home: {
    id: "home",
    title: "Início",
    icon: Home,
    component: HomeViewPlaceholder,
  },
};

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

export function getEnabledViews(): ViewDefinition[] {
  return resolveEnabledViews(ENABLED_VIEWS, VIEW_REGISTRY);
}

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
