import type { Shortcut } from "@/app/types";
import { parseSafeHttpUrl } from "@/platform/favicon";
import { cn } from "@/shared/utils/cn";

import { ShortcutCard } from "./shortcut-card";

export interface ShortcutsGridProps {
  shortcuts: readonly Shortcut[];
  className?: string;
}

export function ShortcutsGrid({ shortcuts, className }: ShortcutsGridProps) {
  const validShortcuts = shortcuts.filter(
    (shortcut) => parseSafeHttpUrl(shortcut.url) !== null,
  );

  return (
    <section aria-label="Atalhos" className={cn("w-full max-w-xl", className)}>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {validShortcuts.map((shortcut) => (
          <li key={shortcut.id}>
            <ShortcutCard shortcut={shortcut} />
          </li>
        ))}
      </ul>
    </section>
  );
}
