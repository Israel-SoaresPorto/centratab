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
import type { ShortcutGroup } from "@/app/config/shortcuts";
import { AddGroupCard } from "@/features/shortcuts/add-group-card";
import { AddShortcutCard } from "@/features/shortcuts/add-shortcut-card";
import {
  useShortcutsActions,
  useShortcutsData,
} from "@/features/shortcuts/provider/shortcuts-context";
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
}

const BackToRootButton = memo(function BackToRootButton({
  isDraggingShortcut,
}: BackToRootButtonProps) {
  const { closeGroup } = useShortcutsActions();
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
      onClick={closeGroup}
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
  className?: string;
}

export function ShortcutsGrid({ className }: ShortcutsGridProps) {
  const { activeGroup, groups, visibleShortcuts } = useShortcutsData();
  const {
    openRenameGroup,
    requestDeleteGroup,
    moveShortcutToGroup,
    reorderShortcuts,
    reorderGroups,
  } = useShortcutsActions();

  const [activeDrag, setActiveDrag] = useState<ShortcutDragData | null>(null);
  const [activeDropGroupId, setActiveDropGroupId] = useState<string | null>(
    null,
  );

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: POINTER_ACTIVATION_CONSTRAINT,
    }),
  );

  const validShortcuts = useMemo(
    () =>
      visibleShortcuts.filter(
        (shortcut) => parseSafeHttpUrl(shortcut.url) !== null,
      ),
    [visibleShortcuts],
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
        moveShortcutToGroup(activeData.shortcut.id, null);
        return;
      }

      const overData = over.data.current;
      if (!isShortcutDragData(overData)) {
        return;
      }

      if (activeData.type === "shortcut" && overData.type === "group") {
        moveShortcutToGroup(activeData.shortcut.id, overData.group.id);
        return;
      }

      if (activeData.type === "shortcut" && overData.type === "shortcut") {
        reorderShortcuts(activeData.shortcut.id, overData.shortcut.id);
        return;
      }

      if (activeData.type === "group" && overData.type === "group") {
        reorderGroups(activeData.group.id, overData.group.id);
      }
    },
    [moveShortcutToGroup, reorderGroups, reorderShortcuts],
  );

  const handleDragCancel = useCallback(() => {
    setActiveDrag(null);
    setActiveDropGroupId(null);
  }, []);

  const isDraggingShortcut = activeDrag?.type === "shortcut";

  return (
    <section aria-label="Atalhos" className={cn("w-full", className)}>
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
              <BackToRootButton isDraggingShortcut={isDraggingShortcut} />
            ) : null}
            <h2 className="truncate text-base font-semibold text-foreground">
              {activeGroup?.title ?? "Todos os atalhos"}
            </h2>
          </div>

          {activeGroup ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Ações do grupo ${activeGroup.title}`}
                  />
                }
              >
                {MORE_ICON}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto min-w-44">
                <DropdownMenuItem onClick={() => openRenameGroup(activeGroup)}>
                  {RENAME_ICON}
                  Renomear grupo
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => requestDeleteGroup(activeGroup)}
                >
                  {DELETE_ICON}
                  Excluir grupo
                </DropdownMenuItem>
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
                    isDropTarget={activeDropGroupId === group.id}
                    canMovePrev={index > 0}
                    canMoveNext={index < visibleGroups.length - 1}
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
                  canMovePrev={index > 0}
                  canMoveNext={index < validShortcuts.length - 1}
                />
              </li>
            ))}
          </SortableContext>

          <li>
            <AddShortcutCard />
          </li>

          {activeGroup === null ? (
            <li>
              <AddGroupCard />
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
              isDragOverlay={true}
              className="shadow-lg"
            />
          ) : null}
        </DragOverlay>
      </DndContext>
    </section>
  );
}
