import { useCallback, useMemo, useState } from "react";
import {
  getShortcutGroupById,
  type Shortcut,
  type ShortcutGroup,
} from "@/app/config/shortcuts";
import {
  addShortcut,
  addShortcutGroup,
  moveShortcutByOffset,
  moveShortcutGroupByOffset,
  moveShortcutToGroup,
  removeShortcut,
  removeShortcutGroup,
  renameShortcutGroup,
  reorderShortcutGroups,
  reorderShortcutsInScope,
  updateShortcut,
} from "@/app/domain/shortcuts";
import { useSettings } from "@/features/settings/settings-context";
import { DeleteGroupDialog } from "@/features/shortcuts/delete-group-dialog";
import { GroupFormDialog } from "@/features/shortcuts/group-form-dialog";
import {
  ShortcutFormDialog,
  type ShortcutFormValues,
} from "@/features/shortcuts/shortcut-form-dialog";
import { ShortcutsGrid } from "@/features/shortcuts/shortcut-grid";

const EMPTY_SHORTCUTS: readonly Shortcut[] = [];

interface ShortcutDialogState {
  open: boolean;
  mode: "create" | "edit";
  editingShortcut: Shortcut | null;
  defaultGroupId: string | null;
}

interface GroupDialogState {
  open: boolean;
  mode: "create" | "rename";
  editingGroup: ShortcutGroup | null;
}

const CLOSED_SHORTCUT_DIALOG: ShortcutDialogState = {
  open: false,
  mode: "create",
  editingShortcut: null,
  defaultGroupId: null,
};

const CLOSED_GROUP_DIALOG: GroupDialogState = {
  open: false,
  mode: "create",
  editingGroup: null,
};

export interface ShortcutsSectionProps {
  className?: string;
}

/**
 * Orquestra a grade de atalhos, navegação em pastas, reordenação e modais
 * de criação/edição/exclusão conectados ao `SettingsProvider`.
 */
export function ShortcutsSection({ className }: ShortcutsSectionProps) {
  const { settings, updateSettings } = useSettings();
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [shortcutDialog, setShortcutDialog] = useState<ShortcutDialogState>(
    CLOSED_SHORTCUT_DIALOG,
  );
  const [groupDialog, setGroupDialog] =
    useState<GroupDialogState>(CLOSED_GROUP_DIALOG);
  const [deletingGroup, setDeletingGroup] = useState<ShortcutGroup | null>(
    null,
  );

  // Estado derivado durante o render: volta automaticamente ao Início se o grupo for removido
  const activeGroup = getShortcutGroupById(
    settings.shortcutGroups,
    activeGroupId,
  );
  const scopeGroupId = activeGroup?.id ?? null;

  const { ungroupedShortcuts, shortcutsByGroup } = useMemo(() => {
    const ungrouped: Shortcut[] = [];
    const groupedMap = new Map<string, Shortcut[]>();

    for (const shortcut of settings.shortcuts) {
      if (shortcut.groupId === null) {
        ungrouped.push(shortcut);
        continue;
      }

      const bucket = groupedMap.get(shortcut.groupId);
      if (bucket) {
        bucket.push(shortcut);
      } else {
        groupedMap.set(shortcut.groupId, [shortcut]);
      }
    }

    return {
      ungroupedShortcuts: ungrouped,
      shortcutsByGroup: groupedMap,
    };
  }, [settings.shortcuts]);

  const visibleShortcuts = activeGroup
    ? (shortcutsByGroup.get(activeGroup.id) ?? EMPTY_SHORTCUTS)
    : ungroupedShortcuts;

  const deletingGroupShortcutCount = deletingGroup
    ? (shortcutsByGroup.get(deletingGroup.id)?.length ?? 0)
    : 0;

  const shortcutInitialValues = useMemo<Partial<ShortcutFormValues>>(() => {
    if (shortcutDialog.mode === "edit" && shortcutDialog.editingShortcut) {
      return {
        title: shortcutDialog.editingShortcut.title,
        url: shortcutDialog.editingShortcut.url,
        groupId: shortcutDialog.editingShortcut.groupId,
      };
    }
    return {
      groupId: shortcutDialog.defaultGroupId,
    };
  }, [shortcutDialog]);

  const handleOpenAddShortcut = useCallback(() => {
    setShortcutDialog({
      open: true,
      mode: "create",
      editingShortcut: null,
      defaultGroupId: scopeGroupId,
    });
  }, [scopeGroupId]);

  const handleOpenEditShortcut = useCallback((shortcut: Shortcut) => {
    setShortcutDialog({
      open: true,
      mode: "edit",
      editingShortcut: shortcut,
      defaultGroupId: shortcut.groupId,
    });
  }, []);

  const handleShortcutDialogOpenChange = useCallback((open: boolean) => {
    setShortcutDialog((current) => ({ ...current, open }));
  }, []);

  const handleSubmitShortcut = useCallback(
    (values: ShortcutFormValues) => {
      if (shortcutDialog.mode === "edit" && shortcutDialog.editingShortcut) {
        const targetId = shortcutDialog.editingShortcut.id;
        void updateSettings((current) => ({
          ...current,
          shortcuts: updateShortcut(current.shortcuts, targetId, values),
        }));
        return;
      }

      void updateSettings((current) => ({
        ...current,
        shortcuts: addShortcut(current.shortcuts, values),
      }));
    },
    [shortcutDialog.editingShortcut, shortcutDialog.mode, updateSettings],
  );

  const handleDeleteShortcut = useCallback(
    (shortcutId: string) => {
      void updateSettings((current) => ({
        ...current,
        shortcuts: removeShortcut(current.shortcuts, shortcutId),
      }));
    },
    [updateSettings],
  );

  const handleMoveShortcutPrev = useCallback(
    (shortcutId: string) => {
      void updateSettings((current) => ({
        ...current,
        shortcuts: moveShortcutByOffset(
          current.shortcuts,
          scopeGroupId,
          shortcutId,
          "prev",
        ),
      }));
    },
    [scopeGroupId, updateSettings],
  );

  const handleMoveShortcutNext = useCallback(
    (shortcutId: string) => {
      void updateSettings((current) => ({
        ...current,
        shortcuts: moveShortcutByOffset(
          current.shortcuts,
          scopeGroupId,
          shortcutId,
          "next",
        ),
      }));
    },
    [scopeGroupId, updateSettings],
  );

  const handleMoveShortcutToGroup = useCallback(
    (shortcutId: string, targetGroupId: string | null) => {
      void updateSettings((current) => ({
        ...current,
        shortcuts: moveShortcutToGroup(
          current.shortcuts,
          shortcutId,
          targetGroupId,
        ),
      }));
    },
    [updateSettings],
  );

  const handleReorderShortcuts = useCallback(
    (activeId: string, overId: string) => {
      void updateSettings((current) => ({
        ...current,
        shortcuts: reorderShortcutsInScope(
          current.shortcuts,
          scopeGroupId,
          activeId,
          overId,
        ),
      }));
    },
    [scopeGroupId, updateSettings],
  );

  const handleOpenAddGroup = useCallback(() => {
    setGroupDialog({
      open: true,
      mode: "create",
      editingGroup: null,
    });
  }, []);

  const handleOpenRenameGroup = useCallback((group: ShortcutGroup) => {
    setGroupDialog({
      open: true,
      mode: "rename",
      editingGroup: group,
    });
  }, []);

  const handleGroupDialogOpenChange = useCallback((open: boolean) => {
    setGroupDialog((current) => ({ ...current, open }));
  }, []);

  const handleSubmitGroup = useCallback(
    (title: string) => {
      if (groupDialog.mode === "rename" && groupDialog.editingGroup) {
        const targetId = groupDialog.editingGroup.id;
        void updateSettings((current) => ({
          ...current,
          shortcutGroups: renameShortcutGroup(
            current.shortcutGroups,
            targetId,
            title,
          ),
        }));
        return;
      }

      void updateSettings((current) => ({
        ...current,
        shortcutGroups: addShortcutGroup(current.shortcutGroups, title),
      }));
    },
    [groupDialog.editingGroup, groupDialog.mode, updateSettings],
  );

  const handleRequestDeleteGroup = useCallback((group: ShortcutGroup) => {
    setDeletingGroup(group);
  }, []);

  const handleDeleteGroupOpenChange = useCallback((open: boolean) => {
    if (!open) {
      setDeletingGroup(null);
    }
  }, []);

  const handleConfirmDeleteGroup = useCallback(
    (groupId: string) => {
      setActiveGroupId((current) => (current === groupId ? null : current));
      void updateSettings((current) => {
        const next = removeShortcutGroup(
          current.shortcutGroups,
          current.shortcuts,
          groupId,
        );
        return {
          ...current,
          shortcutGroups: next.shortcutGroups,
          shortcuts: next.shortcuts,
        };
      });
    },
    [updateSettings],
  );

  const handleMoveGroupPrev = useCallback(
    (groupId: string) => {
      void updateSettings((current) => ({
        ...current,
        shortcutGroups: moveShortcutGroupByOffset(
          current.shortcutGroups,
          groupId,
          "prev",
        ),
      }));
    },
    [updateSettings],
  );

  const handleMoveGroupNext = useCallback(
    (groupId: string) => {
      void updateSettings((current) => ({
        ...current,
        shortcutGroups: moveShortcutGroupByOffset(
          current.shortcutGroups,
          groupId,
          "next",
        ),
      }));
    },
    [updateSettings],
  );

  const handleReorderGroups = useCallback(
    (activeId: string, overId: string) => {
      void updateSettings((current) => ({
        ...current,
        shortcutGroups: reorderShortcutGroups(
          current.shortcutGroups,
          activeId,
          overId,
        ),
      }));
    },
    [updateSettings],
  );

  const handleOpenGroup = useCallback((groupId: string) => {
    setActiveGroupId(groupId);
  }, []);

  const handleCloseGroup = useCallback(() => {
    setActiveGroupId(null);
  }, []);

  return (
    <>
      <ShortcutsGrid
        shortcuts={visibleShortcuts}
        groups={settings.shortcutGroups}
        allGroups={settings.shortcutGroups}
        shortcutsByGroup={shortcutsByGroup}
        activeGroup={activeGroup}
        onAddShortcut={handleOpenAddShortcut}
        onEditShortcut={handleOpenEditShortcut}
        onDeleteShortcut={handleDeleteShortcut}
        onMoveShortcutPrev={handleMoveShortcutPrev}
        onMoveShortcutNext={handleMoveShortcutNext}
        onMoveShortcutToGroup={handleMoveShortcutToGroup}
        onReorderShortcuts={handleReorderShortcuts}
        onAddGroup={handleOpenAddGroup}
        onOpenGroup={handleOpenGroup}
        onCloseGroup={handleCloseGroup}
        onRenameGroup={handleOpenRenameGroup}
        onDeleteGroup={handleRequestDeleteGroup}
        onMoveGroupPrev={handleMoveGroupPrev}
        onMoveGroupNext={handleMoveGroupNext}
        onReorderGroups={handleReorderGroups}
        className={className}
      />

      <ShortcutFormDialog
        open={shortcutDialog.open}
        onOpenChange={handleShortcutDialogOpenChange}
        mode={shortcutDialog.mode}
        initialValues={shortcutInitialValues}
        groups={settings.shortcutGroups}
        onSubmit={handleSubmitShortcut}
      />

      <GroupFormDialog
        open={groupDialog.open}
        onOpenChange={handleGroupDialogOpenChange}
        mode={groupDialog.mode}
        initialTitle={groupDialog.editingGroup?.title}
        onSubmit={handleSubmitGroup}
      />

      <DeleteGroupDialog
        open={deletingGroup !== null}
        onOpenChange={handleDeleteGroupOpenChange}
        group={deletingGroup}
        shortcutCount={deletingGroupShortcutCount}
        onConfirm={handleConfirmDeleteGroup}
      />
    </>
  );
}
