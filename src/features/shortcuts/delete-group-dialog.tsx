import type { ShortcutGroup } from "@/app/config/shortcuts";
import {
  DELETE_GROUP_PANEL_ID,
  useShortcutModalPanel,
} from "@/features/shortcuts/use-shortcut-modal-panel";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";

export interface DeleteGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group: ShortcutGroup | null;
  shortcutCount: number;
  onConfirm: (groupId: string) => void;
}

function getDeleteDescription(shortcutCount: number): string {
  if (shortcutCount === 0) {
    return "Este grupo está vazio e será removido.";
  }

  if (shortcutCount === 1) {
    return "O atalho deste grupo será movido para o Início (sem grupo), sem perda de dados.";
  }

  return `Os ${shortcutCount} atalhos deste grupo serão movidos para o Início (sem grupo), sem perda de dados.`;
}

/**
 * Confirmação de exclusão de grupo de atalhos usando `AlertDialog`.
 */
export function DeleteGroupDialog({
  open,
  onOpenChange,
  group,
  shortcutCount,
  onConfirm,
}: DeleteGroupDialogProps) {
  const isOpen = open && group !== null;
  useShortcutModalPanel(DELETE_GROUP_PANEL_ID, isOpen, onOpenChange);

  const handleConfirm = () => {
    if (!group) return;
    onConfirm(group.id);
    onOpenChange(false);
  };

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(nextOpen) => onOpenChange(nextOpen)}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {group ? `Excluir grupo "${group.title}"?` : "Excluir grupo?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {getDeleteDescription(shortcutCount)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={handleConfirm}>
            Excluir grupo
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
