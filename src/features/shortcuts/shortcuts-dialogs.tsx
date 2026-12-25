import { DeleteGroupDialog } from "@/features/shortcuts/delete-group-dialog";
import { GroupFormDialog } from "@/features/shortcuts/group-form-dialog";
import {
  useShortcutsData,
  useShortcutsDialogs,
} from "@/features/shortcuts/provider/shortcuts-context";
import { ShortcutFormDialog } from "@/features/shortcuts/shortcut-form-dialog";

/**
 * Conecta o estado e handlers de modais do `ShortcutsProvider` aos
 * componentes controlados de diálogo de atalhos e grupos.
 */
export function ShortcutsDialogs() {
  const { groups } = useShortcutsData();
  const {
    shortcutDialog,
    shortcutInitialValues,
    setShortcutDialogOpen,
    submitShortcut,
    groupDialog,
    setGroupDialogOpen,
    submitGroup,
    deletingGroup,
    deletingGroupShortcutCount,
    setDeleteGroupOpen,
    confirmDeleteGroup,
  } = useShortcutsDialogs();

  return (
    <>
      <ShortcutFormDialog
        open={shortcutDialog.open}
        onOpenChange={setShortcutDialogOpen}
        mode={shortcutDialog.mode}
        initialValues={shortcutInitialValues}
        groups={groups}
        onSubmit={submitShortcut}
      />

      <GroupFormDialog
        open={groupDialog.open}
        onOpenChange={setGroupDialogOpen}
        mode={groupDialog.mode}
        initialTitle={groupDialog.editingGroup?.title}
        onSubmit={submitGroup}
      />

      <DeleteGroupDialog
        open={deletingGroup !== null}
        onOpenChange={setDeleteGroupOpen}
        group={deletingGroup}
        shortcutCount={deletingGroupShortcutCount}
        onConfirm={confirmDeleteGroup}
      />
    </>
  );
}
