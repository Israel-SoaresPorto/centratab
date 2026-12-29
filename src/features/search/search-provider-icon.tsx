import { Search } from "lucide-react";
import type { SearchProviderId } from "@/app/config/search";
import { cn } from "@/shared/utils/cn";

export interface SearchProviderIconProps {
  providerId: SearchProviderId;
  className?: string;
}

export function SearchProviderIcon({
  providerId,
  className,
}: SearchProviderIconProps) {
  const baseClassName = cn("size-4 shrink-0", className);

  switch (providerId) {
    case "browser-default":
      return (
        <Search
          aria-hidden="true"
          data-provider-icon={providerId}
          className={cn(baseClassName, "text-muted-foreground")}
        />
      );

    case "google":
      return (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
          data-provider-icon={providerId}
          className={baseClassName}
        >
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09a6.97 6.97 0 0 1 0-4.18V7.07H2.18a11 11 0 0 0 0 9.86l3.66-2.84Z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
          />
        </svg>
      );

    case "bing":
      return (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
          data-provider-icon={providerId}
          className={baseClassName}
        >
          <path
            fill="#008373"
            d="M5 3v15.4l4.2 2.6 9.8-5.6v-4.2l-6.8-2.4 1.8 4.4-4.8 2.8V5.4L5 3Z"
          />
          <path fill="#00A88F" d="M9.2 16 19 11.2v4.2L9.2 21 5 18.4 9.2 16Z" />
        </svg>
      );

    case "duckduckgo":
      return (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
          data-provider-icon={providerId}
          className={baseClassName}
        >
          <circle cx="12" cy="12" r="10.5" fill="#DE5833" />
          <path
            fill="#FFFFFF"
            d="M12.2 6.2c-2.3 0-4 1.6-4 3.9 0 1.4.6 2.5 1.4 3.3l-.9 3.6c1 .6 2.2 1 3.5 1 1.5 0 2.9-.5 4-1.4l-.8-3.2c.6-.8 1-1.9 1-3.1 0-2.4-1.8-4.1-4.2-4.1Z"
          />
          <circle cx="10.5" cy="10" r="0.9" fill="#222222" />
          <circle cx="13.5" cy="10" r="0.9" fill="#222222" />
          <path
            fill="#F5B82E"
            d="M11.1 11.7c.7-.4 2.8-.5 4.2.1.5.2.5.9 0 1.2-1.2.6-3.1.6-4.2.1-.4-.2-.4-1.1 0-1.4Z"
          />
          <path
            fill="#388E3C"
            d="M9.8 15.1 12 16l2.2-.9v1.5L12 15.8l-2.2.8v-1.5Z"
          />
        </svg>
      );

    case "youtube":
      return (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
          data-provider-icon={providerId}
          className={baseClassName}
        >
          <path
            fill="#FF0000"
            d="M21.8 8a2.75 2.75 0 0 0-1.94-1.95C18.14 5.6 12 5.6 12 5.6s-6.14 0-7.86.45A2.75 2.75 0 0 0 2.2 8 28.9 28.9 0 0 0 1.75 12a28.9 28.9 0 0 0 .45 4 2.75 2.75 0 0 0 1.94 1.95c1.72.45 7.86.45 7.86.45s6.14 0 7.86-.45A2.75 2.75 0 0 0 21.8 16a28.9 28.9 0 0 0 .45-4 28.9 28.9 0 0 0-.45-4Z"
          />
          <path fill="#FFFFFF" d="M10 15.1V8.9L15.4 12 10 15.1Z" />
        </svg>
      );

    case "github":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
          data-provider-icon={providerId}
          className={cn(baseClassName, "text-foreground")}
        >
          <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05a9.3 9.3 0 0 1 5 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.27 10.27 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z" />
        </svg>
      );

    case "wikipedia-pt":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
          data-provider-icon={providerId}
          className={cn(baseClassName, "text-foreground")}
        >
          <path d="M2.2 6h4.1v1.1l-1.1.2 3.1 7.6 2-4.6-1.4-3-1.1-.2V6h4.2v1.1l-1 .2 1.3 3 1.4-3-1.1-.2V6h3.7v1.1l-1.1.2-2 4.3 1.6 3.5 2.9-7.8-1.1-.2V6h3.7v1.1l-1.1.2L15.1 18h-1.3l-2.3-5-2.3 5H7.9L3.3 7.3 2.2 7.1V6Z" />
        </svg>
      );
  }
}
