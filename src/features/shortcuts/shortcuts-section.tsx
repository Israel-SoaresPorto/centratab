import { ShortcutsProvider } from "@/features/shortcuts/provider/shortcuts-context";
import { ShortcutsGrid } from "@/features/shortcuts/shortcut-grid";
import { ShortcutsDialogs } from "@/features/shortcuts/shortcuts-dialogs";

export interface ShortcutsSectionProps {
  className?: string;
}

/**
 * Orquestra a grade de atalhos, navegação em pastas, reordenação e modais
 * de criação/edição/exclusão conectados ao `SettingsProvider`.
 */
export function ShortcutsSection({ className }: ShortcutsSectionProps) {
  return (
    <ShortcutsProvider>
      <ShortcutsGrid className={className} />
      <ShortcutsDialogs />
    </ShortcutsProvider>
  );
}
