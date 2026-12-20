import { useState, type SyntheticEvent } from "react";
import { DEFAULT_FAVICON_SIZE, getFaviconUrl } from "@/platform/favicon";
import { cn } from "@/shared/utils/cn";

export interface ShortcutIconProps {
  url: string;
  title: string;
  size?: number;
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
  className,
}: ShortcutIconProps) {
  const faviconUrl = getFaviconUrl(url, size);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const shouldShowImage = faviconUrl !== null && failedUrl !== faviconUrl;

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
      className={cn(
        "flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground",
        className,
      )}
    >
      {shouldShowImage ? (
        <img
          src={faviconUrl}
          alt={`Favicon de ${title}`}
          width={size}
          height={size}
          loading="eager"
          decoding="async"
          onLoad={handleLoad}
          onError={handleError}
          style={{ filter: "var(--favicon-filter)" }}
          className="size-8 rounded-sm object-contain"
        />
      ) : (
        <span
          className="text-sm font-semibold text-foreground select-none"
        >
          {getShortcutInitial(title)}
        </span>
      )}
    </span>
  );
}
