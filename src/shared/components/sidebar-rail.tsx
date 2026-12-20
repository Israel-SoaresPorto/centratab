import type { ViewId } from "@/app/types";
import type { ViewDefinition } from "@/app/view-registry";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/components/ui/tooltip";
import { cn } from "@/shared/utils/cn";

export interface SidebarRailProps<TId extends string = ViewId> {
  readonly views: readonly ViewDefinition<TId>[];
  readonly activeViewId: TId | null;
  readonly onSelectView: (viewId: TId) => void;
  readonly className?: string;
}

export function SidebarRail<TId extends string = ViewId>({
  views,
  activeViewId,
  onSelectView,
  className,
}: SidebarRailProps<TId>) {
  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-30 flex w-22 flex-col items-center justify-center p-3",
        className,
      )}
    >
      <TooltipProvider delay={150}>
        <nav
          aria-label="Navegação de views"
          className="flex flex-col size-full items-center gap-2 border border-border bg-card p-3 rounded-md"
        >
          {views.map((view) => {
            const Icon = view.icon;
            const isActive = view.id === activeViewId;

            return (
              <Tooltip key={view.id}>
                <TooltipTrigger
                  type="button"
                  aria-label={view.title}
                  aria-current={isActive ? "page" : undefined}
                  data-active={isActive ? "true" : undefined}
                  onClick={() => onSelectView(view.id)}
                  className={cn(
                    "flex size-10 cursor-pointer items-center justify-center rounded-lg transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
                    isActive
                      ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                >
                  <Icon className="size-5 shrink-0" aria-hidden="true" />
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={8}>
                  {view.title}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </nav>
      </TooltipProvider>
    </aside>
  );
}
