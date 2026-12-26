import { act, render, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { createDefaultUserSettings } from "@/app/settings/schema";
import {
  SettingsProvider,
  useSettings,
} from "@/features/settings/settings-context";
import {
  type ShortcutsActionsContextValue,
  type ShortcutsDialogsContextValue,
  ShortcutsProvider,
  useShortcutsActions,
  useShortcutsData,
  useShortcutsDialogs,
} from "@/features/shortcuts/provider/shortcuts-context";
import { loadSettings, saveSettings } from "@/platform/storage";

function LoadedGate({ children }: { children: ReactNode }) {
  const { isLoaded } = useSettings();
  if (!isLoaded) return null;
  return <ShortcutsProvider>{children}</ShortcutsProvider>;
}

function LoadedShortcutsWrapper({ children }: { children: ReactNode }) {
  return (
    <SettingsProvider>
      <LoadedGate>{children}</LoadedGate>
    </SettingsProvider>
  );
}

interface DataConsumerProps {
  onRender: () => void;
}

function DataConsumer({ onRender }: DataConsumerProps) {
  useShortcutsData();
  onRender();
  return null;
}

interface ActionsConsumerProps {
  onRender: (actions: ShortcutsActionsContextValue) => void;
}

function ActionsConsumer({ onRender }: ActionsConsumerProps) {
  const actions = useShortcutsActions();
  onRender(actions);
  return null;
}

interface DialogsConsumerProps {
  onRender: (dialogs: ShortcutsDialogsContextValue) => void;
}

function DialogsConsumer({ onRender }: DialogsConsumerProps) {
  const dialogs = useShortcutsDialogs();
  onRender(dialogs);
  return null;
}

describe("ShortcutsProvider e hooks de contexto", () => {
  it("lança erro explícito quando os hooks são usados fora de ShortcutsProvider", () => {
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    expect(() => renderHook(() => useShortcutsData())).toThrow(
      "useShortcutsData deve ser utilizado dentro de ShortcutsProvider.",
    );
    expect(() => renderHook(() => useShortcutsActions())).toThrow(
      "useShortcutsActions deve ser utilizado dentro de ShortcutsProvider.",
    );
    expect(() => renderHook(() => useShortcutsDialogs())).toThrow(
      "useShortcutsDialogs deve ser utilizado dentro de ShortcutsProvider.",
    );

    consoleErrorSpy.mockRestore();
  });

  it("deriva atalhos visíveis por escopo e volta automaticamente ao Início quando o grupo ativo é removido", async () => {
    await saveSettings({
      ...createDefaultUserSettings(),
      shortcutGroups: [{ id: "work", title: "Trabalho" }],
      shortcuts: [
        {
          id: "root-1",
          title: "GitHub",
          url: "https://github.com/",
          groupId: null,
        },
        {
          id: "work-1",
          title: "Jira",
          url: "https://jira.example.com/",
          groupId: "work",
        },
      ],
    });

    const { result } = renderHook(
      () => ({
        data: useShortcutsData(),
        actions: useShortcutsActions(),
        dialogs: useShortcutsDialogs(),
      }),
      { wrapper: LoadedShortcutsWrapper },
    );

    await waitFor(() => {
      expect(result.current).not.toBeNull();
    });

    expect(result.current.data.activeGroup).toBeNull();
    expect(result.current.data.visibleShortcuts.map((s) => s.id)).toEqual([
      "root-1",
    ]);
    expect(
      result.current.data.shortcutsByGroup.get("work")?.map((s) => s.id),
    ).toEqual(["work-1"]);

    act(() => {
      result.current.actions.openGroup("work");
    });

    expect(result.current.data.activeGroup?.id).toBe("work");
    expect(result.current.data.scopeGroupId).toBe("work");
    expect(result.current.data.visibleShortcuts.map((s) => s.id)).toEqual([
      "work-1",
    ]);

    act(() => {
      result.current.dialogs.confirmDeleteGroup("work");
    });

    await waitFor(async () => {
      const saved = await loadSettings();
      expect(saved.shortcutGroups).toEqual([]);
    });

    expect(result.current.data.activeGroup).toBeNull();
    expect(result.current.data.scopeGroupId).toBeNull();
    expect(result.current.data.visibleShortcuts.map((s) => s.id)).toEqual([
      "root-1",
      "work-1",
    ]);
  });

  it("não re-renderiza consumidores de dados e ações quando modais abrem ou fecham", async () => {
    const onDataRender = vi.fn();
    let latestActions: ShortcutsActionsContextValue | null = null;
    let latestDialogs: ShortcutsDialogsContextValue | null = null;
    const onActionsRender = vi.fn((actions: ShortcutsActionsContextValue) => {
      latestActions = actions;
    });
    const onDialogsRender = vi.fn((dialogs: ShortcutsDialogsContextValue) => {
      latestDialogs = dialogs;
    });

    render(
      <LoadedShortcutsWrapper>
        <DataConsumer onRender={onDataRender} />
        <ActionsConsumer onRender={onActionsRender} />
        <DialogsConsumer onRender={onDialogsRender} />
      </LoadedShortcutsWrapper>,
    );

    await waitFor(() => {
      expect(latestActions).not.toBeNull();
      expect(latestDialogs).not.toBeNull();
    });

    const initialDataRenders = onDataRender.mock.calls.length;
    const initialActionsRenders = onActionsRender.mock.calls.length;
    const initialDialogsRenders = onDialogsRender.mock.calls.length;

    act(() => {
      latestActions?.openAddShortcut();
    });
    act(() => {
      latestDialogs?.setShortcutDialogOpen(false);
    });
    act(() => {
      latestActions?.openAddGroup();
    });

    expect(onDataRender).toHaveBeenCalledTimes(initialDataRenders);
    expect(onActionsRender).toHaveBeenCalledTimes(initialActionsRenders);
    expect(onDialogsRender.mock.calls.length).toBeGreaterThan(
      initialDialogsRenders,
    );
  });
});
