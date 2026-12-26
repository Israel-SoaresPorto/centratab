import { type RenderResult, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { vi } from "vitest";
import {
  ShortcutsActionsContext,
  type ShortcutsActionsContextValue,
  ShortcutsDataContext,
  type ShortcutsDataContextValue,
} from "@/features/shortcuts/provider/shortcuts-context";

export function createShortcutsDataValue(
  overrides: Partial<ShortcutsDataContextValue> = {},
): ShortcutsDataContextValue {
  const activeGroup = overrides.activeGroup ?? null;
  return {
    activeGroup,
    scopeGroupId: overrides.scopeGroupId ?? activeGroup?.id ?? null,
    groups: overrides.groups ?? [],
    visibleShortcuts: overrides.visibleShortcuts ?? [],
    shortcutsByGroup: overrides.shortcutsByGroup ?? new Map(),
  };
}

export function createShortcutsActionsMock(
  overrides: Partial<ShortcutsActionsContextValue> = {},
): ShortcutsActionsContextValue {
  return {
    openGroup: vi.fn(),
    closeGroup: vi.fn(),
    openAddShortcut: vi.fn(),
    openEditShortcut: vi.fn(),
    openAddGroup: vi.fn(),
    openRenameGroup: vi.fn(),
    requestDeleteGroup: vi.fn(),
    deleteShortcut: vi.fn(),
    moveShortcutPrev: vi.fn(),
    moveShortcutNext: vi.fn(),
    moveShortcutToGroup: vi.fn(),
    reorderShortcuts: vi.fn(),
    moveGroupPrev: vi.fn(),
    moveGroupNext: vi.fn(),
    reorderGroups: vi.fn(),
    ...overrides,
  };
}

export interface RenderWithShortcutsContextOptions {
  data?: Partial<ShortcutsDataContextValue>;
  actions?: Partial<ShortcutsActionsContextValue>;
}

export interface RenderWithShortcutsContextResult extends RenderResult {
  data: ShortcutsDataContextValue;
  actions: ShortcutsActionsContextValue;
}

interface ShortcutsTestProviderProps {
  data: ShortcutsDataContextValue;
  actions: ShortcutsActionsContextValue;
  children: ReactNode;
}

function ShortcutsTestProvider({
  data,
  actions,
  children,
}: ShortcutsTestProviderProps) {
  return (
    <ShortcutsDataContext.Provider value={data}>
      <ShortcutsActionsContext.Provider value={actions}>
        {children}
      </ShortcutsActionsContext.Provider>
    </ShortcutsDataContext.Provider>
  );
}

export function renderWithShortcutsContext(
  ui: ReactNode,
  options: RenderWithShortcutsContextOptions = {},
): RenderWithShortcutsContextResult {
  const data = createShortcutsDataValue(options.data);
  const actions = createShortcutsActionsMock(options.actions);

  const result = render(
    <ShortcutsTestProvider data={data} actions={actions}>
      {ui}
    </ShortcutsTestProvider>,
  );

  return {
    ...result,
    rerender: (nextUi) =>
      result.rerender(
        <ShortcutsTestProvider data={data} actions={actions}>
          {nextUi}
        </ShortcutsTestProvider>,
      ),
    data,
    actions,
  };
}
