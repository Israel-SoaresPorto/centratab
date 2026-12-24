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

const FOLDER_ICON = (
  <Folder className="size-6 text-muted-foreground" aria-hidden="true" />
);
const MORE_ICON = <MoreHorizontal className="size-3.5" aria-hidden="true" />;
const OPEN_ICON = <FolderOpen className="size-3.5" aria-hidden="true" />;
const MOVE_PREV_ICON = <ArrowLeft className="size-3.5" aria-hidden="true" />;
const MOVE_NEXT_ICON = <ArrowRight className="size-3.5" aria-hidden="true" />;
const RENAME_ICON = <Pencil className="size-3.5" aria-hidden="true" />;
const DELETE_ICON = <Trash2 className="size-3.5" aria-hidden="true" />;

function stopEventPropagation(event: SyntheticEvent) {
  event.stopPropagation();
}

export interface ShortcutGroupCardProps {
  group: ShortcutGroup;
  shortcuts?: readonly Shortcut[];
  isDropTarget?: boolean;
  isDragOverlay?: boolean;
  canMovePrev?: boolean;
  canMoveNext?: boolean;
  onOpen: (groupId: string) => void;
  onRename?: (group: ShortcutGroup) => void;
  onDelete?: (group: ShortcutGroup) => void;
  onMovePrev?: (groupId: string) => void;
  onMoveNext?: (groupId: string) => void;
  className?: string;
}

export const ShortcutGroupCard = memo(function ShortcutGroupCard({
  group,
  shortcuts = EMPTY_SHORTCUTS,
  isDropTarget = false,
  isDragOverlay = false,
  canMovePrev = false,
  canMoveNext = false,
  onOpen,
  onRename,
  onDelete,
  onMovePrev,
  onMoveNext,
  className,
}: ShortcutGroupCardProps) {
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

  const hasActions = Boolean(onRename || onDelete || onMovePrev || onMoveNext);

  const sortableStyle =
    isDragOverlay || (!transform && !transition)
      ? undefined
      : {
          transform: CSS.Transform.toString(transform),
          transition,
        };

  const handleOpenClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (isDragging || suppressClickRef.current) {
      event.preventDefault();
      return;
    }
    onOpen(group.id);
  };

  return (
    <div
      ref={isDragOverlay ? undefined : setNodeRef}
      style={sortableStyle}
      data-drop-target={isDropTarget ? "true" : undefined}
      {...(isDragOverlay ? undefined : listeners)}
      className={cn(
        "group/card relative rounded-xl transition-shadow w-30",
        isDragging && !isDragOverlay ? "opacity-40" : null,
        isDropTarget ? "bg-accent/60 ring-2 ring-primary" : null,
      )}
    >
      <Button
        type="button"
        variant="ghost"
        onClick={handleOpenClick}
        className={cn(
          "flex cursor-pointer h-fit flex-col items-center justify-center gap-2.5 rounded-xl p-4 hover:bg-transparent text-center text-card-foreground transition-colors outline-none hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          className,
        )}
      >
        {previewShortcuts.length > 0 ? (
          <span
            aria-hidden="true"
            className="grid size-12 shrink-0 grid-cols-2 place-items-center gap-1 rounded-lg bg-muted p-1.5 transition-transform group-hover/card:scale-105"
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
            className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-transform group-hover/card:scale-105"
          >
            {FOLDER_ICON}
          </span>
        )}
        <span className="w-full truncate text-sm font-medium">
          {group.title}
        </span>
      </Button>

      {!isDragOverlay && hasActions ? (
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
                className="absolute top-1.5 right-6 opacity-0 backdrop-blur-xs transition-opacity group-focus-within/card:opacity-100 group-hover/card:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 data-popup-open:opacity-100"
              />
            }
          >
            {MORE_ICON}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto min-w-44">
            <DropdownMenuItem onClick={() => onOpen(group.id)}>
              {OPEN_ICON}
              Abrir
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!canMovePrev}
              onClick={() => onMovePrev?.(group.id)}
            >
              {MOVE_PREV_ICON}
              Mover para esquerda
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!canMoveNext}
              onClick={() => onMoveNext?.(group.id)}
            >
              {MOVE_NEXT_ICON}
              Mover para direita
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onRename?.(group)}>
              {RENAME_ICON}
              Renomear
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onDelete?.(group)}
            >
              {DELETE_ICON}
              Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  );
});
