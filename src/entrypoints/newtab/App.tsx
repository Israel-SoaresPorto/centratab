import { useState } from "react";
import type { ViewId } from "@/app/types";
import {
  getEnabledViews,
  resolveActiveView,
  type ViewDefinition,
} from "@/app/view-registry";
import { SidebarRail } from "@/shared/components/sidebar-rail";

export interface AppProps {
  views?: ViewDefinition[];
}

export function App({ views = getEnabledViews() }: AppProps) {
  const [selectedViewId, setSelectedViewId] = useState<ViewId | null>(
    () => views[0]?.id ?? null,
  );

  const activeView = resolveActiveView(views, selectedViewId);
  const ActiveComponent = activeView?.component ?? null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SidebarRail
        views={views}
        activeViewId={activeView?.id ?? null}
        onSelectView={setSelectedViewId}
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
