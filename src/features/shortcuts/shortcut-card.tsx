import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowLeft,
  ArrowRight,
  FolderInput,
  Home,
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
  getShortcutDndId,
  type ShortcutDragData,
} from "@/features/shortcuts/shortcut-dnd";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { cn } from "@/shared/utils/cn";
import { parseSafeHttpUrl } from "@/shared/utils/url";

import { ShortcutIcon } from "./shortcut-icon";

const EMPTY_GROUPS: readonly ShortcutGroup[] = [];

const MORE_ICON = <MoreHorizontal className="size-3.5" aria-hidden="true" />;
const EDIT_ICON = <Pencil className="size-3.5" aria-hidden="true" />;
const MOVE_PREV_ICON = <ArrowLeft className="size-3.5" aria-hidden="true" />;
const MOVE_NEXT_ICON = <ArrowRight className="size-3.5" aria-hidden="true" />;
const HOME_ICON = <Home className="size-3.5" aria-hidden="true" />;
const GROUP_ICON = <FolderInput className="size-3.5" aria-hidden="true" />;
const DELETE_ICON = <Trash2 className="size-3.5" aria-hidden="true" />;

function stopEventPropagation(event: SyntheticEvent) {
  event.stopPropagation();
}

export interface ShortcutCardProps {
  shortcut: Shortcut;
  isDragOverlay?: boolean;
  groups?: readonly ShortcutGroup[];
  canMovePrev?: boolean;
  canMoveNext?: boolean;
  onEdit?: (shortcut: Shortcut) => void;
  onDelete?: (shortcutId: string) => void;
  onMovePrev?: (shortcutId: string) => void;
  onMoveNext?: (shortcutId: string) => void;
  onMoveToGroup?: (shortcutId: string, targetGroupId: string | null) => void;
  className?: string;
}

export const ShortcutCard = memo(function ShortcutCard({
  shortcut,
  isDragOverlay = false,
  groups = EMPTY_GROUPS,
  canMovePrev = false,
  canMoveNext = false,
  onEdit,
  onDelete,
  onMovePrev,
  onMoveNext,
  onMoveToGroup,
  className,
}: ShortcutCardProps) {
  const safeUrl = parseSafeHttpUrl(shortcut.url);
  const suppressClickRef = useRef(false);
  const dragData: ShortcutDragData = { type: "shortcut", shortcut };

  const { listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: getShortcutDndId(shortcut.id),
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

  if (!safeUrl) return null;

  const hasActions = Boolean(
    onEdit || onDelete || onMovePrev || onMoveNext || onMoveToGroup,
  );
  const targetGroups = groups.filter((group) => group.id !== shortcut.groupId);
  const canMoveToRoot = shortcut.groupId !== null;
  const hasMoveDestinations = canMoveToRoot || targetGroups.length > 0;

  const sortableStyle =
    isDragOverlay || (!transform && !transition)
      ? undefined
      : {
          transform: CSS.Transform.toString(transform),
          transition,
        };

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (isDragging || suppressClickRef.current) {
      event.preventDefault();
    }
  };

  return (
    <div
      ref={isDragOverlay ? undefined : setNodeRef}
      style={sortableStyle}
      {...(isDragOverlay ? undefined : listeners)}
      className={cn(
        "w-30 group/card rounded-xl relative transition-shadow",
        isDragging && !isDragOverlay ? "opacity-40" : null,
      )}
    >
      <a
        href={safeUrl.href}
        draggable={false}
        onClick={handleLinkClick}
        className={cn(
          "p-4 flex flex-col items-center justify-center gap-2.5 rounded-xl text-center text-card-foreground transition-colors outline-none hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          className,
        )}
      >
        <ShortcutIcon
          url={safeUrl.href}
          title={shortcut.title}
          className="transition-transform group-hover/card:scale-105"
        />
        <span className="w-full truncate text-sm font-medium">
          {shortcut.title}
        </span>
      </a>

      {!isDragOverlay && hasActions ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="secondary"
                size="icon-xs"
                aria-label={`Ações de ${shortcut.title}`}
                onPointerDown={stopEventPropagation}
                onClick={stopEventPropagation}
                className="absolute top-1.5 right-6 backdrop-blur-xs opacity-0 transition-opacity group-focus-within/card:opacity-100 group-hover/card:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 data-popup-open:opacity-100"
              />
            }
          >
            {MORE_ICON}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto min-w-44">
            <DropdownMenuItem onClick={() => onEdit?.(shortcut)}>
              {EDIT_ICON}
              Editar
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!canMovePrev}
              onClick={() => onMovePrev?.(shortcut.id)}
            >
              {MOVE_PREV_ICON}
              Mover para esquerda
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!canMoveNext}
              onClick={() => onMoveNext?.(shortcut.id)}
            >
              {MOVE_NEXT_ICON}
              Mover para direita
            </DropdownMenuItem>

            {hasMoveDestinations ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Mover para</DropdownMenuLabel>
                  {canMoveToRoot ? (
                    <DropdownMenuItem
                      onClick={() => onMoveToGroup?.(shortcut.id, null)}
                    >
                      {HOME_ICON}
                      Início (sem grupo)
                    </DropdownMenuItem>
                  ) : null}
                  {targetGroups.map((group) => (
                    <DropdownMenuItem
                      key={group.id}
                      onClick={() => onMoveToGroup?.(shortcut.id, group.id)}
                    >
                      {GROUP_ICON}
                      <span className="truncate">{group.title}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
              </>
            ) : null}

            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onDelete?.(shortcut.id)}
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
