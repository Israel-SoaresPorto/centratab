import type { Shortcut } from "@/app/config/shortcuts";
import { cn } from "@/shared/utils/cn";
import { parseSafeHttpUrl } from "@/shared/utils/url";

import { ShortcutIcon } from "./shortcut-icon";

export interface ShortcutCardProps {
  shortcut: Shortcut;
  className?: string;
}

export function ShortcutCard({ shortcut, className }: ShortcutCardProps) {
  const safeUrl = parseSafeHttpUrl(shortcut.url);
  if (!safeUrl) return null;

  return (
    <a
      href={safeUrl.href}
      className={cn(
        "flex flex-col items-center justify-center gap-2.5 rounded-xl p-4 text-center text-card-foreground transition-colors outline-none hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <ShortcutIcon
        url={safeUrl.href}
        title={shortcut.title}
        className="transition-transform hover:scale-105"
      />
      <span className="w-full truncate text-sm font-medium">
        {shortcut.title}
      </span>
    </a>
  );
}
