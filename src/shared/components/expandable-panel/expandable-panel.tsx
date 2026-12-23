import {
  type ReactElement,
  type ReactNode,
  Suspense,
  useCallback,
} from "react";
import { usePanels } from "@/shared/components/expandable-panel/panel-context";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/shared/components/ui/sheet";
import { cn } from "@/shared/utils/cn";

export type ExpandablePanelVariant = "dialog" | "sheet";
export type ExpandablePanelSide = "top" | "right" | "bottom" | "left";

export interface ExpandablePanelProps {
  id: string;
  title: string;
  description?: string;
  variant?: ExpandablePanelVariant;
  side?: ExpandablePanelSide;
  trigger?: ReactElement;
  children: ReactNode;
  fallback?: ReactNode;
  contentClassName?: string;
}

function DefaultPanelFallback() {
  return (
    <div
      role="status"
      className="py-6 text-center text-sm text-muted-foreground"
    >
      Carregando...
    </div>
  );
}

/**
 * Painel expansível padronizado (Dialog ou Sheet) integrado ao PanelProvider.
 * Carrega o conteúdo sob demanda (compatível com React.lazy) somente quando aberto,
 * fecha com Esc devolvendo foco ao gatilho via Base UI e mantém apenas um painel aberto por vez.
 */
export function ExpandablePanel({
  id,
  title,
  description,
  variant = "dialog",
  side = "right",
  trigger,
  children,
  fallback,
  contentClassName,
}: ExpandablePanelProps) {
  const { isPanelOpen, openPanel, closePanel } = usePanels();
  const open = isPanelOpen(id);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        openPanel(id);
      } else {
        closePanel(id);
      }
    },
    [id, openPanel, closePanel],
  );

  const body = open ? (
    <Suspense fallback={fallback ?? <DefaultPanelFallback />}>
      {children}
    </Suspense>
  ) : null;

  if (variant === "sheet") {
    return (
      <Sheet open={open} onOpenChange={handleOpenChange}>
        {trigger ? <SheetTrigger render={trigger} /> : null}
        <SheetContent side={side} className={cn(contentClassName)}>
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            {description ? (
              <SheetDescription>{description}</SheetDescription>
            ) : null}
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-4 pb-4">{body}</div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {trigger ? <DialogTrigger render={trigger} /> : null}
      <DialogContent className={cn(contentClassName)}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : null}
        </DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  );
}
