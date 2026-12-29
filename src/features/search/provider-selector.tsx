import {
  SEARCH_PROVIDERS,
  type SearchProvider,
  type SearchProviderId,
} from "@/app/config/search";
import { SearchProviderIcon } from "@/features/search/search-provider-icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/shared/components/ui/select";
import { cn } from "@/shared/utils/cn";

export interface ProviderSelectorProps {
  selectedProvider: SearchProvider;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectProvider: (id: SearchProviderId) => void;
  className?: string;
}

export function ProviderSelector({
  selectedProvider,
  open,
  onOpenChange,
  onSelectProvider,
  className,
}: ProviderSelectorProps) {
  const handleValueChange = (nextValue: SearchProviderId | null) => {
    if (nextValue) {
      onSelectProvider(nextValue);
    }
  };

  return (
    <Select<SearchProviderId>
      value={selectedProvider.id}
      onValueChange={handleValueChange}
      open={open}
      onOpenChange={(nextOpen) => onOpenChange(nextOpen)}
    >
      <SelectTrigger
        aria-label={`Provedor de pesquisa: ${selectedProvider.name}`}
        className={cn(
          "h-9 cursor-pointer border-0 bg-transparent px-2.5 text-foreground shadow-none hover:bg-accent dark:bg-transparent dark:hover:bg-accent",
          className,
        )}
      >
        <SearchProviderIcon providerId={selectedProvider.id} />
      </SelectTrigger>

      <SelectContent
        side="bottom"
        align="start"
        sideOffset={8}
        alignItemWithTrigger={false}
        className="w-auto min-w-52 p-1"
      >
        {SEARCH_PROVIDERS.map((provider) => (
          <SelectItem
            key={provider.id}
            value={provider.id}
            className="cursor-pointer py-1.5"
          >
            <SearchProviderIcon providerId={provider.id} />
            <span>{provider.name}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
