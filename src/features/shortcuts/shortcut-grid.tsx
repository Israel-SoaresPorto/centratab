import type { Shortcut } from "@/app/config/shortcuts";
import { cn } from "@/shared/utils/cn";
import { parseSafeHttpUrl } from "@/shared/utils/url";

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
    <section
      aria-label="Atalhos"
      className={cn("w-full max-w-[90%]", className)}
    >
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 justify-center">
        {validShortcuts.map((shortcut) => (
          <li key={shortcut.id}>
            <ShortcutCard shortcut={shortcut} />
          </li>
        ))}
      </ul>
    </section>
  );
}
