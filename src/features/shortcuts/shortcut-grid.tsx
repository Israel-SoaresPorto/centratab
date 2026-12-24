import {
  type CollisionDetection,
  closestCenter,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { rectSortingStrategy, SortableContext } from "@dnd-kit/sortable";
import { ArrowLeft, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { memo, useCallback, useMemo, useState } from "react";
import type { Shortcut, ShortcutGroup } from "@/app/config/shortcuts";
import { AddGroupCard } from "@/features/shortcuts/add-group-card";
import { AddShortcutCard } from "@/features/shortcuts/add-shortcut-card";
import {
  BACK_TO_ROOT_DROPPABLE_ID,
  getGroupDndId,
  getShortcutDndId,
  type ShortcutDragData,
} from "@/features/shortcuts/shortcut-dnd";
import { ShortcutGroupCard } from "@/features/shortcuts/shortcut-group-card";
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

import { ShortcutCard } from "./shortcut-card";

const EMPTY_GROUPS: readonly ShortcutGroup[] = [];
const POINTER_ACTIVATION_CONSTRAINT = { distance: 6 };

const ARROW_LEFT_ICON = <ArrowLeft className="size-4" aria-hidden="true" />;
const MORE_ICON = <MoreHorizontal className="size-4" aria-hidden="true" />;
const RENAME_ICON = <Pencil className="size-3.5" aria-hidden="true" />;
const DELETE_ICON = <Trash2 className="size-3.5" aria-hidden="true" />;

const shortcutCollisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);
  if (pointerCollisions.length > 0) {
    return pointerCollisions;
  }
  return closestCenter(args);
};

function isShortcutDragData(value: unknown): value is ShortcutDragData {
  if (typeof value !== "object" || value === null || !("type" in value)) {
    return false;
  }
  const type = (value as { type: unknown }).type;
  return type === "shortcut" || type === "group";
}

interface BackToRootButtonProps {
  isDraggingShortcut: boolean;
  onCloseGroup?: () => void;
}

const BackToRootButton = memo(function BackToRootButton({
  isDraggingShortcut,
  onCloseGroup,
}: BackToRootButtonProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: BACK_TO_ROOT_DROPPABLE_ID,
    disabled: !isDraggingShortcut,
  });

  return (
    <Button
      ref={setNodeRef}
      type="button"
      variant="ghost"
      size="sm"
      onClick={onCloseGroup}
      data-drop-target={isOver ? "true" : undefined}
      className={cn(
        "gap-1.5 transition-shadow",
        isDraggingShortcut && "border border-dashed border-border",
        isOver && "bg-accent text-accent-foreground ring-2 ring-primary",
      )}
    >
      {ARROW_LEFT_ICON}
      <span>{isOver ? "Solte para mover para o Início" : "Voltar"}</span>
    </Button>
  );
});

export interface ShortcutsGridProps {
  shortcuts: readonly Shortcut[];
  groups?: readonly ShortcutGroup[];
  allGroups?: readonly ShortcutGroup[];
  shortcutsByGroup?: ReadonlyMap<string, readonly Shortcut[]>;
  activeGroup?: ShortcutGroup | null;
  onAddShortcut?: () => void;
  onEditShortcut?: (shortcut: Shortcut) => void;
  onDeleteShortcut?: (shortcutId: string) => void;
  onMoveShortcutPrev?: (shortcutId: string) => void;
  onMoveShortcutNext?: (shortcutId: string) => void;
  onMoveShortcutToGroup?: (
    shortcutId: string,
    targetGroupId: string | null,
  ) => void;
  onReorderShortcuts?: (activeId: string, overId: string) => void;
  onAddGroup?: () => void;
  onOpenGroup?: (groupId: string) => void;
  onCloseGroup?: () => void;
  onRenameGroup?: (group: ShortcutGroup) => void;
  onDeleteGroup?: (group: ShortcutGroup) => void;
  onMoveGroupPrev?: (groupId: string) => void;
  onMoveGroupNext?: (groupId: string) => void;
  onReorderGroups?: (activeId: string, overId: string) => void;
  className?: string;
}

export function ShortcutsGrid({
  shortcuts,
  groups = EMPTY_GROUPS,
  allGroups,
  shortcutsByGroup,
  activeGroup = null,
  onAddShortcut,
  onEditShortcut,
  onDeleteShortcut,
  onMoveShortcutPrev,
  onMoveShortcutNext,
  onMoveShortcutToGroup,
  onReorderShortcuts,
  onAddGroup,
  onOpenGroup,
  onCloseGroup,
  onRenameGroup,
  onDeleteGroup,
  onMoveGroupPrev,
  onMoveGroupNext,
  onReorderGroups,
  className,
}: ShortcutsGridProps) {
  const [activeDrag, setActiveDrag] = useState<ShortcutDragData | null>(null);
  const [activeDropGroupId, setActiveDropGroupId] = useState<string | null>(
    null,
  );

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: POINTER_ACTIVATION_CONSTRAINT,
    }),
  );

  const menuGroups = allGroups ?? groups;

  const validShortcuts = useMemo(
    () =>
      shortcuts.filter((shortcut) => parseSafeHttpUrl(shortcut.url) !== null),
    [shortcuts],
  );

  const visibleGroups = activeGroup === null ? groups : EMPTY_GROUPS;

  const groupDndIds = useMemo(
    () => visibleGroups.map((group) => getGroupDndId(group.id)),
    [visibleGroups],
  );

  const shortcutDndIds = useMemo(
    () => validShortcuts.map((shortcut) => getShortcutDndId(shortcut.id)),
    [validShortcuts],
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const data = event.active.data.current;
    setActiveDrag(isShortcutDragData(data) ? data : null);
    setActiveDropGroupId(null);
  }, []);

  const handleDragOver = useCallback((event: DragOverEvent) => {
    const activeData = event.active.data.current;
    const overData = event.over?.data.current;

    if (
      isShortcutDragData(activeData) &&
      activeData.type === "shortcut" &&
      isShortcutDragData(overData) &&
      overData.type === "group"
    ) {
      setActiveDropGroupId(overData.group.id);
      return;
    }

    setActiveDropGroupId(null);
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const activeData = event.active.data.current;
      const over = event.over;

      setActiveDrag(null);
      setActiveDropGroupId(null);

      if (!over || !isShortcutDragData(activeData)) {
        return;
      }

      if (
        activeData.type === "shortcut" &&
        over.id === BACK_TO_ROOT_DROPPABLE_ID
      ) {
        onMoveShortcutToGroup?.(activeData.shortcut.id, null);
        return;
      }

      const overData = over.data.current;
      if (!isShortcutDragData(overData)) {
        return;
      }

      if (activeData.type === "shortcut" && overData.type === "group") {
        onMoveShortcutToGroup?.(activeData.shortcut.id, overData.group.id);
        return;
      }

      if (activeData.type === "shortcut" && overData.type === "shortcut") {
        onReorderShortcuts?.(activeData.shortcut.id, overData.shortcut.id);
        return;
      }

      if (activeData.type === "group" && overData.type === "group") {
        onReorderGroups?.(activeData.group.id, overData.group.id);
      }
    },
    [onMoveShortcutToGroup, onReorderGroups, onReorderShortcuts],
  );

  const handleDragCancel = useCallback(() => {
    setActiveDrag(null);
    setActiveDropGroupId(null);
  }, []);

  const handleOpenGroup = useCallback(
    (groupId: string) => {
      onOpenGroup?.(groupId);
    },
    [onOpenGroup],
  );

  const isDraggingShortcut = activeDrag?.type === "shortcut";
  const hasGroupHeaderMenu = Boolean(onRenameGroup || onDeleteGroup);

  return (
    <section
      aria-label="Atalhos"
      className={cn("w-full", className)}
    >
      <DndContext
        sensors={sensors}
        collisionDetection={shortcutCollisionDetection}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {activeGroup !== null ? (
              <BackToRootButton
                isDraggingShortcut={isDraggingShortcut}
                onCloseGroup={onCloseGroup}
              />
            ) : null}
            <h2 className="truncate text-base font-semibold text-foreground">
              {activeGroup?.title ?? "Todos os atalhos"}
            </h2>
          </div>

          {hasGroupHeaderMenu && activeGroup ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Ações do grupo ${activeGroup?.title}`}
                  />
                }
              >
                {MORE_ICON}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto min-w-44">
                {onRenameGroup ? (
                  <DropdownMenuItem onClick={() => onRenameGroup(activeGroup)}>
                    {RENAME_ICON}
                    Renomear grupo
                  </DropdownMenuItem>
                ) : null}
                {onRenameGroup && onDeleteGroup ? (
                  <DropdownMenuSeparator />
                ) : null}
                {onDeleteGroup ? (
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => onDeleteGroup(activeGroup)}
                  >
                    {DELETE_ICON}
                    Excluir grupo
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>

        <ul className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] justify-items-center gap-2">
          {visibleGroups.length > 0 ? (
            <SortableContext items={groupDndIds} strategy={rectSortingStrategy}>
              {visibleGroups.map((group, index) => (
                <li key={group.id}>
                  <ShortcutGroupCard
                    group={group}
                    shortcuts={shortcutsByGroup?.get(group.id)}
                    isDropTarget={activeDropGroupId === group.id}
                    canMovePrev={index > 0}
                    canMoveNext={index < visibleGroups.length - 1}
                    onOpen={handleOpenGroup}
                    onRename={onRenameGroup}
                    onDelete={onDeleteGroup}
                    onMovePrev={onMoveGroupPrev}
                    onMoveNext={onMoveGroupNext}
                  />
                </li>
              ))}
            </SortableContext>
          ) : null}

          <SortableContext
            items={shortcutDndIds}
            strategy={rectSortingStrategy}
          >
            {validShortcuts.map((shortcut, index) => (
              <li key={shortcut.id}>
                <ShortcutCard
                  shortcut={shortcut}
                  groups={menuGroups}
                  canMovePrev={index > 0}
                  canMoveNext={index < validShortcuts.length - 1}
                  onEdit={onEditShortcut}
                  onDelete={onDeleteShortcut}
                  onMovePrev={onMoveShortcutPrev}
                  onMoveNext={onMoveShortcutNext}
                  onMoveToGroup={onMoveShortcutToGroup}
                />
              </li>
            ))}
          </SortableContext>

          {onAddShortcut ? (
            <li>
              <AddShortcutCard onClick={onAddShortcut} />
            </li>
          ) : null}

          {activeGroup === null && onAddGroup ? (
            <li>
              <AddGroupCard onClick={onAddGroup} />
            </li>
          ) : null}
        </ul>

        <DragOverlay>
          {activeDrag?.type === "shortcut" ? (
            <ShortcutCard
              shortcut={activeDrag.shortcut}
              isDragOverlay={true}
              className="shadow-lg"
            />
          ) : activeDrag?.type === "group" ? (
            <ShortcutGroupCard
              group={activeDrag.group}
              shortcuts={shortcutsByGroup?.get(activeDrag.group.id)}
              isDragOverlay={true}
              onOpen={handleOpenGroup}
              className="shadow-lg"
            />
          ) : null}
        </DragOverlay>
      </DndContext>
    </section>
  );
}
