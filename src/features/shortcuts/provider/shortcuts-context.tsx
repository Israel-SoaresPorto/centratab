import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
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
import type { ShortcutFormValues } from "@/features/shortcuts/shortcut-form-dialog";

const EMPTY_SHORTCUTS: readonly Shortcut[] = [];

export interface ShortcutDialogState {
  open: boolean;
  mode: "create" | "edit";
  editingShortcut: Shortcut | null;
  defaultGroupId: string | null;
}

export interface GroupDialogState {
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

/**
 * Dados derivados de `SettingsProvider` e estado de navegação em pastas.
 * Consumido pela grade e cabeçalho de navegação.
 */
export interface ShortcutsDataContextValue {
  /** Grupo atualmente aberto, ou `null` na visualização Início. */
  activeGroup: ShortcutGroup | null;
  /** ID do grupo ativo (ou `null`), pronto para operações de escopo. */
  scopeGroupId: string | null;
  /** Todos os grupos cadastrados (em ordem de exibição). */
  groups: readonly ShortcutGroup[];
  /** Atalhos visíveis no escopo atual (sem grupo no Início ou do grupo ativo). */
  visibleShortcuts: readonly Shortcut[];
  /** Mapa `groupId -> atalhos do grupo` para prévia 2x2 e contagens. */
  shortcutsByGroup: ReadonlyMap<string, readonly Shortcut[]>;
}

/**
 * Ações de navegação, mutação direta e abertura de modais.
 * Referencialmente estável enquanto `scopeGroupId` não mudar (não invalida `memo`
 * quando modais abrem ou fecham).
 */
export interface ShortcutsActionsContextValue {
  // Navegação
  openGroup: (groupId: string) => void;
  closeGroup: () => void;

  // Gatilhos de modais
  openAddShortcut: () => void;
  openEditShortcut: (shortcut: Shortcut) => void;
  openAddGroup: () => void;
  openRenameGroup: (group: ShortcutGroup) => void;
  requestDeleteGroup: (group: ShortcutGroup) => void;

  // Mutações diretas de atalhos (persistidas via SettingsProvider)
  deleteShortcut: (shortcutId: string) => void;
  moveShortcutPrev: (shortcutId: string) => void;
  moveShortcutNext: (shortcutId: string) => void;
  moveShortcutToGroup: (
    shortcutId: string,
    targetGroupId: string | null,
  ) => void;
  reorderShortcuts: (activeId: string, overId: string) => void;

  // Mutações diretas de grupos (persistidas via SettingsProvider)
  moveGroupPrev: (groupId: string) => void;
  moveGroupNext: (groupId: string) => void;
  reorderGroups: (activeId: string, overId: string) => void;
}

/**
 * Estado e handlers exclusivos dos modais de atalhos e grupos.
 * Isolado para evitar re-render da grade quando diálogos abrem ou fecham.
 */
export interface ShortcutsDialogsContextValue {
  shortcutDialog: ShortcutDialogState;
  shortcutInitialValues: Partial<ShortcutFormValues>;
  setShortcutDialogOpen: (open: boolean) => void;
  submitShortcut: (values: ShortcutFormValues) => void;

  groupDialog: GroupDialogState;
  setGroupDialogOpen: (open: boolean) => void;
  submitGroup: (title: string) => void;

  deletingGroup: ShortcutGroup | null;
  deletingGroupShortcutCount: number;
  setDeleteGroupOpen: (open: boolean) => void;
  confirmDeleteGroup: (groupId: string) => void;
}

export interface ShortcutsProviderProps {
  children: ReactNode;
}

export const ShortcutsDataContext =
  createContext<ShortcutsDataContextValue | null>(null);

export const ShortcutsActionsContext =
  createContext<ShortcutsActionsContextValue | null>(null);

export const ShortcutsDialogsContext =
  createContext<ShortcutsDialogsContextValue | null>(null);

/**
 * Provedor de estado da feature de atalhos.
 * Conecta as operações de domínio ao `SettingsProvider` e separa dados,
 * ações e estado de modais em contextos distintos para preservar a memoização
 * da grade e dos cards.
 */
export function ShortcutsProvider({ children }: ShortcutsProviderProps) {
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

  const openGroup = useCallback((groupId: string) => {
    setActiveGroupId(groupId);
  }, []);

  const closeGroup = useCallback(() => {
    setActiveGroupId(null);
  }, []);

  const openAddShortcut = useCallback(() => {
    setShortcutDialog({
      open: true,
      mode: "create",
      editingShortcut: null,
      defaultGroupId: scopeGroupId,
    });
  }, [scopeGroupId]);

  const openEditShortcut = useCallback((shortcut: Shortcut) => {
    setShortcutDialog({
      open: true,
      mode: "edit",
      editingShortcut: shortcut,
      defaultGroupId: shortcut.groupId,
    });
  }, []);

  const setShortcutDialogOpen = useCallback((open: boolean) => {
    setShortcutDialog((current) => ({ ...current, open }));
  }, []);

  const submitShortcut = useCallback(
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

  const deleteShortcut = useCallback(
    (shortcutId: string) => {
      void updateSettings((current) => ({
        ...current,
        shortcuts: removeShortcut(current.shortcuts, shortcutId),
      }));
    },
    [updateSettings],
  );

  const moveShortcutPrev = useCallback(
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

  const moveShortcutNext = useCallback(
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

  const moveShortcutToGroupAction = useCallback(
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

  const reorderShortcuts = useCallback(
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

  const openAddGroup = useCallback(() => {
    setGroupDialog({
      open: true,
      mode: "create",
      editingGroup: null,
    });
  }, []);

  const openRenameGroup = useCallback((group: ShortcutGroup) => {
    setGroupDialog({
      open: true,
      mode: "rename",
      editingGroup: group,
    });
  }, []);

  const setGroupDialogOpen = useCallback((open: boolean) => {
    setGroupDialog((current) => ({ ...current, open }));
  }, []);

  const submitGroup = useCallback(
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

  const requestDeleteGroup = useCallback((group: ShortcutGroup) => {
    setDeletingGroup(group);
  }, []);

  const setDeleteGroupOpen = useCallback((open: boolean) => {
    if (!open) {
      setDeletingGroup(null);
    }
  }, []);

  const confirmDeleteGroup = useCallback(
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

  const moveGroupPrev = useCallback(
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

  const moveGroupNext = useCallback(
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

  const reorderGroups = useCallback(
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

  const dataValue = useMemo<ShortcutsDataContextValue>(
    () => ({
      activeGroup,
      scopeGroupId,
      groups: settings.shortcutGroups,
      visibleShortcuts,
      shortcutsByGroup,
    }),
    [
      activeGroup,
      scopeGroupId,
      settings.shortcutGroups,
      visibleShortcuts,
      shortcutsByGroup,
    ],
  );

  const actionsValue = useMemo<ShortcutsActionsContextValue>(
    () => ({
      openGroup,
      closeGroup,
      openAddShortcut,
      openEditShortcut,
      openAddGroup,
      openRenameGroup,
      requestDeleteGroup,
      deleteShortcut,
      moveShortcutPrev,
      moveShortcutNext,
      moveShortcutToGroup: moveShortcutToGroupAction,
      reorderShortcuts,
      moveGroupPrev,
      moveGroupNext,
      reorderGroups,
    }),
    [
      openGroup,
      closeGroup,
      openAddShortcut,
      openEditShortcut,
      openAddGroup,
      openRenameGroup,
      requestDeleteGroup,
      deleteShortcut,
      moveShortcutPrev,
      moveShortcutNext,
      moveShortcutToGroupAction,
      reorderShortcuts,
      moveGroupPrev,
      moveGroupNext,
      reorderGroups,
    ],
  );

  const dialogsValue = useMemo<ShortcutsDialogsContextValue>(
    () => ({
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
    }),
    [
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
    ],
  );

  return (
    <ShortcutsDataContext.Provider value={dataValue}>
      <ShortcutsActionsContext.Provider value={actionsValue}>
        <ShortcutsDialogsContext.Provider value={dialogsValue}>
          {children}
        </ShortcutsDialogsContext.Provider>
      </ShortcutsActionsContext.Provider>
    </ShortcutsDataContext.Provider>
  );
}

export function useShortcutsData(): ShortcutsDataContextValue {
  const context = useContext(ShortcutsDataContext);
  if (!context) {
    throw new Error(
      "useShortcutsData deve ser utilizado dentro de ShortcutsProvider.",
    );
  }
  return context;
}

export function useShortcutsActions(): ShortcutsActionsContextValue {
  const context = useContext(ShortcutsActionsContext);
  if (!context) {
    throw new Error(
      "useShortcutsActions deve ser utilizado dentro de ShortcutsProvider.",
    );
  }
  return context;
}

export function useShortcutsDialogs(): ShortcutsDialogsContextValue {
  const context = useContext(ShortcutsDialogsContext);
  if (!context) {
    throw new Error(
      "useShortcutsDialogs deve ser utilizado dentro de ShortcutsProvider.",
    );
  }
  return context;
}
