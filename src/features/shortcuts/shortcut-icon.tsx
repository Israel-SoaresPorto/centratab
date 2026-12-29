import { type SyntheticEvent, useState } from "react";
import { DEFAULT_FAVICON_SIZE, getFaviconUrl } from "@/platform/favicon";
import { cn } from "@/shared/utils/cn";

export type ShortcutIconVariant = "default" | "mini";

export interface ShortcutIconProps {
  url: string;
  title: string;
  size?: number;
  variant?: ShortcutIconVariant;
  className?: string;
}

export function getShortcutInitial(title: string): string {
  const trimmed = title.trim();
  if (!trimmed) return "?";

  const firstChar = Array.from(trimmed)[0];
  return firstChar ? firstChar.toLocaleUpperCase("pt-BR") : "?";
}

export function ShortcutIcon({
  url,
  title,
  size = DEFAULT_FAVICON_SIZE,
  variant = "default",
  className,
}: ShortcutIconProps) {
  const faviconUrl = getFaviconUrl(url, size);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const shouldShowImage = faviconUrl !== null && failedUrl !== faviconUrl;
  const isMini = variant === "mini";

  const handleLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    if (event.currentTarget.naturalWidth === 0 && faviconUrl !== null) {
      setFailedUrl(faviconUrl);
    }
  };

  const handleError = () => {
    if (faviconUrl !== null) {
      setFailedUrl(faviconUrl);
    }
  };

  return (
    <span
      aria-hidden="true"
      data-slot="shortcut-icon"
      className={cn(
        isMini
          ? "flex size-4 shrink-0 items-center justify-center rounded-[4px] bg-background/80 text-muted-foreground"
          : "flex size-(--shortcut-icon-size) shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground",
        className,
      )}
    >
      {shouldShowImage ? (
        <img
          src={faviconUrl}
          alt={`Favicon de ${title}`}
          data-slot="shortcut-favicon"
          width={size}
          height={size}
          loading="eager"
          decoding="async"
          draggable={false}
          onLoad={handleLoad}
          onError={handleError}
          className={
            isMini
              ? "size-3.5 rounded-[2px] object-contain"
              : "size-(--shortcut-favicon-size) rounded-sm object-contain"
          }
        />
      ) : (
        <span
          className={
            isMini
              ? "text-[max(0.6875rem,11px)] leading-none font-semibold text-foreground select-none"
              : "text-sm font-semibold text-foreground select-none"
          }
        >
          {getShortcutInitial(title)}
        </span>
      )}
    </span>
  );
}
