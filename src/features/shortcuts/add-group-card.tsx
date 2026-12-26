import { FolderPlus } from "lucide-react";
import { memo } from "react";
import { useShortcutsActions } from "@/features/shortcuts/provider/shortcuts-context";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/utils/cn";

export interface AddGroupCardProps {
  className?: string;
}

/**
 * Card fixo de criação de grupo de atalhos. Sempre posicionado fora do
 * `SortableContext` para permanecer fixo ao final da grade principal.
 */
export const AddGroupCard = memo(function AddGroupCard({
  className,
}: AddGroupCardProps) {
  const { openAddGroup } = useShortcutsActions();

  return (
    <Button
      variant="ghost"
      type="button"
      onClick={openAddGroup}
      aria-label="Novo grupo"
      className={cn(
        "group flex w-27.5 h-fit p-4 cursor-pointer flex-col items-center justify-center gap-2.5 text-muted-foreground transition-colors hover:text-foreground hover:bg-transparent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40 transition-colors group-hover:border-primary/50 group-hover:bg-muted group-hover:transform group-hover:scale-105"
      >
        <FolderPlus className="size-5" aria-hidden="true" />
      </span>
      <span className="w-full truncate text-xs font-medium">Novo grupo</span>
    </Button>
  );
});
