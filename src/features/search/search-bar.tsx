import { X } from "lucide-react";
import { ProviderSelector } from "@/features/search/provider-selector";
import { useSearchBar } from "@/features/search/use-search-bar";
import { cn } from "@/shared/utils/cn";

export interface SearchBarProps {
  className?: string;
}

export function SearchBar({ className }: SearchBarProps) {
  const {
    query,
    setQuery,
    provider,
    isSelectorOpen,
    setIsSelectorOpen,
    inputRef,
    selectProvider,
    handleSubmit,
    handleFormKeyDown,
    handleInputKeyDown,
  } = useSearchBar();

  const handleClear = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: jsdom e React ainda não reconhecem a tag <search> com role implícita
    <form
      role="search"
      aria-label="Pesquisa na web"
      data-slot="search-bar"
      onSubmit={handleSubmit}
      onKeyDown={handleFormKeyDown}
      className={cn(
        "flex w-full max-w-xl items-center gap-1 rounded-xl border border-border bg-card px-1.5 py-1.5 shadow-xs transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25",
        className,
      )}
    >
      <ProviderSelector
        selectedProvider={provider}
        open={isSelectorOpen}
        onOpenChange={setIsSelectorOpen}
        onSelectProvider={selectProvider}
      />

      <span aria-hidden="true" className="h-5 w-px shrink-0 bg-border" />

      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={handleInputKeyDown}
        placeholder={provider.placeholder}
        aria-label={provider.placeholder}
        autoComplete="off"
        spellCheck={false}
        className="h-9 w-full min-w-0 bg-transparent px-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />

      {query.length > 0 && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Limpar pesquisa"
          className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      )}
    </form>
  );
}
