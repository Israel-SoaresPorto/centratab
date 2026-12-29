import { Plus } from "lucide-react";
import { memo } from "react";
import { useShortcutsActions } from "@/features/shortcuts/provider/shortcuts-context";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/utils/cn";

export interface AddShortcutCardProps {
  className?: string;
}

/**
 * Card fixo de criação de atalho. Sempre posicionado fora do `SortableContext`
 * para permanecer na última posição da grade e nunca ser reordenável.
 */
export const AddShortcutCard = memo(function AddShortcutCard({
  className,
}: AddShortcutCardProps) {
  const { openAddShortcut } = useShortcutsActions();

  return (
    <Button
      variant="ghost"
      type="button"
      onClick={openAddShortcut}
      aria-label="Novo Atalho"
      className={cn(
        "group flex h-fit w-full cursor-pointer flex-col items-center justify-center gap-(--shortcut-card-gap) p-(--shortcut-card-padding) text-muted-foreground transition-colors hover:bg-transparent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <span
        aria-hidden="true"
        data-slot="shortcut-tile-surface"
        className="flex size-(--shortcut-icon-size) shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40 transition-colors group-hover:scale-105 group-hover:border-primary/50 group-hover:bg-muted"
      >
        <Plus className="size-5" aria-hidden="true" />
      </span>
      <span
        data-slot="background-readable-text"
        className="w-full truncate text-xs font-medium"
      >
        Novo Atalho
      </span>
    </Button>
  );
});
