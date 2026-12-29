import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowLeft,
  ArrowRight,
  Folder,
  FolderOpen,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  type MouseEvent,
  memo,
  type SyntheticEvent,
  useEffect,
  useRef,
} from "react";
import type { Shortcut, ShortcutGroup } from "@/app/config/shortcuts";
import {
  useShortcutsActions,
  useShortcutsData,
} from "@/features/shortcuts/provider/shortcuts-context";
import {
  getGroupDndId,
  type ShortcutDragData,
} from "@/features/shortcuts/shortcut-dnd";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { cn } from "@/shared/utils/cn";
import { parseSafeHttpUrl } from "@/shared/utils/url";

import { ShortcutIcon } from "./shortcut-icon";

const EMPTY_SHORTCUTS: readonly Shortcut[] = [];
const MAX_PREVIEW_ITEMS = 4;
const MINI_FAVICON_SIZE = 16;

function stopEventPropagation(event: SyntheticEvent) {
  event.stopPropagation();
}

export interface ShortcutGroupCardProps {
  group: ShortcutGroup;
  isDropTarget?: boolean;
  isDragOverlay?: boolean;
  canMovePrev?: boolean;
  canMoveNext?: boolean;
  className?: string;
}

export const ShortcutGroupCard = memo(function ShortcutGroupCard({
  group,
  isDropTarget = false,
  isDragOverlay = false,
  canMovePrev = false,
  canMoveNext = false,
  className,
}: ShortcutGroupCardProps) {
  const { shortcutsByGroup } = useShortcutsData();
  const {
    openGroup,
    openRenameGroup,
    requestDeleteGroup,
    moveGroupPrev,
    moveGroupNext,
  } = useShortcutsActions();

  const shortcuts = shortcutsByGroup.get(group.id) ?? EMPTY_SHORTCUTS;
  const suppressClickRef = useRef(false);
  const dragData: ShortcutDragData = { type: "group", group };

  const { listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: getGroupDndId(group.id),
      disabled: isDragOverlay,
      data: dragData,
    });

  useEffect(() => {
    if (isDragging) {
      suppressClickRef.current = true;
      return;
    }

    if (!suppressClickRef.current) return;

    const timerId = window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [isDragging]);

  const previewShortcuts: Shortcut[] = [];
  for (const shortcut of shortcuts) {
    if (previewShortcuts.length >= MAX_PREVIEW_ITEMS) break;
    if (parseSafeHttpUrl(shortcut.url) !== null) {
      previewShortcuts.push(shortcut);
    }
  }

  const sortableStyle =
    isDragOverlay || (!transform && !transition)
      ? undefined
      : {
          transform: CSS.Transform.toString(transform),
          transition,
        };

  const handleOpenClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (isDragOverlay || isDragging || suppressClickRef.current) {
      event.preventDefault();
      return;
    }
    openGroup(group.id);
  };

  return (
    <div
      ref={isDragOverlay ? undefined : setNodeRef}
      style={sortableStyle}
      data-drop-target={isDropTarget ? "true" : undefined}
      {...(isDragOverlay ? undefined : listeners)}
      className={cn(
        "group/card relative rounded-xl transition-shadow",
        isDragOverlay ? "w-(--shortcut-card-width)" : "w-full",
        isDragging && !isDragOverlay ? "opacity-40" : null,
        isDropTarget ? "bg-accent/60 ring-2 ring-primary" : null,
      )}
    >
      <Button
        type="button"
        variant="ghost"
        onClick={handleOpenClick}
        className={cn(
          "flex h-fit w-full min-w-0 cursor-pointer flex-col items-center justify-center gap-(--shortcut-card-gap) rounded-xl p-(--shortcut-card-padding) text-center text-card-foreground transition-colors outline-none hover:bg-transparent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          className,
        )}
      >
        {previewShortcuts.length > 0 ? (
          <span
            aria-hidden="true"
            data-slot="shortcut-tile-surface"
            className="grid size-(--shortcut-icon-size) shrink-0 grid-cols-2 place-items-center gap-1 rounded-lg bg-muted p-1.5 transition-transform group-hover/card:scale-105"
          >
            {previewShortcuts.map((shortcut) => (
              <ShortcutIcon
                key={shortcut.id}
                url={shortcut.url}
                title={shortcut.title}
                size={MINI_FAVICON_SIZE}
                variant="mini"
              />
            ))}
          </span>
        ) : (
          <span
            aria-hidden="true"
            data-slot="shortcut-tile-surface"
            className="flex size-(--shortcut-icon-size) shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-transform group-hover/card:scale-105"
          >
            <Folder
              className="size-6 text-muted-foreground"
              aria-hidden="true"
            />
          </span>
        )}
        <span
          data-slot="background-readable-text"
          className="w-full truncate text-xs font-medium"
        >
          {group.title}
        </span>
      </Button>

      {!isDragOverlay ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="secondary"
                size="icon-xs"
                aria-label={`Ações do grupo ${group.title}`}
                onPointerDown={stopEventPropagation}
                onClick={stopEventPropagation}
                className="size-(--shortcut-actions-size) absolute top-(--shortcut-actions-top) right-(--shortcut-actions-right) opacity-0 backdrop-blur-xs transition-opacity group-focus-within/card:opacity-100 group-hover/card:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 data-popup-open:opacity-100"
              />
            }
          >
            <MoreHorizontal className="size-3.5" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto min-w-44">
            <DropdownMenuItem onClick={() => openGroup(group.id)}>
              <FolderOpen className="size-3.5" aria-hidden="true" />
              Abrir
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!canMovePrev}
              onClick={() => moveGroupPrev(group.id)}
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Mover para esquerda
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!canMoveNext}
              onClick={() => moveGroupNext(group.id)}
            >
              <ArrowRight className="size-3.5" aria-hidden="true" />
              Mover para direita
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => openRenameGroup(group)}>
              <Pencil className="size-3.5" aria-hidden="true" />
              Renomear
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => requestDeleteGroup(group)}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  );
});
