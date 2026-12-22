import { useCallback, useMemo } from "react";
import { useSettings } from "@/app/settings/settings-context";
import type { ViewId } from "@/app/types";
import {
  resolveActiveView,
  resolveEnabledViews,
  VIEW_REGISTRY,
} from "@/app/view-registry";
import { SidebarRail } from "@/shared/components/sidebar-rail";

export function App() {
  const { settings, isLoaded, updateSettings } = useSettings();

  const resolvedViews = useMemo(
    () => resolveEnabledViews(settings.views.enabled, VIEW_REGISTRY),
    [settings.views.enabled],
  );

  const activeView = resolveActiveView(
    resolvedViews,
    settings.views.lastActiveId,
  );
  const ActiveComponent = activeView?.component ?? null;

  const handleSelectView = useCallback(
    (viewId: ViewId) => {
      if (viewId === settings.views.lastActiveId) {
        return;
      }

      void updateSettings((current) => ({
        ...current,
        views: {
          ...current.views,
          lastActiveId: viewId,
        },
      }));
    },
    [settings.views.lastActiveId, updateSettings],
  );

  if (!isLoaded) {
    return <div className="min-h-screen bg-background text-foreground" />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SidebarRail
        views={resolvedViews}
        activeViewId={activeView?.id ?? null}
        onSelectView={handleSelectView}
      />

      <main className="min-h-screen pl-14">
        {ActiveComponent ? (
          <ActiveComponent />
        ) : (
          <div className="flex min-h-screen items-center justify-center p-6 text-sm text-muted-foreground">
            Nenhuma view ativa configurada.
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
