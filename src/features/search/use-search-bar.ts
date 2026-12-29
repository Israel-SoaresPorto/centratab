import {
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  DEFAULT_SEARCH_PROVIDER_ID,
  getAdjacentSearchProviderId,
  getSearchProviderById,
  type SearchProvider,
  type SearchProviderId,
} from "@/app/config/search";
import { executeSearch, type SearchDisposition } from "@/platform/search";
import { usePanels } from "@/shared/components/expandable-panel/panel-context";

export interface UseSearchBarReturn {
  query: string;
  setQuery: (value: string) => void;
  providerId: SearchProviderId;
  provider: SearchProvider;
  isSelectorOpen: boolean;
  setIsSelectorOpen: (open: boolean) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  selectProvider: (id: SearchProviderId) => void;
  submitSearch: (disposition?: SearchDisposition) => Promise<boolean>;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
  handleFormKeyDown: (event: KeyboardEvent<HTMLFormElement>) => void;
  handleInputKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  const tagName = target.tagName.toLowerCase();
  if (tagName === "input" || tagName === "textarea" || tagName === "select") {
    return true;
  }

  return target.isContentEditable;
}

/**
 * Gerencia o estado local da barra de pesquisa, seleção de provedor e atalhos de teclado.
 */
export function useSearchBar(): UseSearchBarReturn {
  const [query, setQuery] = useState("");
  const [providerId, setProviderId] = useState<SearchProviderId>(
    DEFAULT_SEARCH_PROVIDER_ID,
  );
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { isAnyPanelOpen } = usePanels();

  const provider = getSearchProviderById(providerId);

  const focusInput = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  const selectProvider = useCallback(
    (id: SearchProviderId) => {
      setProviderId(id);
      setIsSelectorOpen(false);
      focusInput();
    },
    [focusInput],
  );

  const submitSearch = useCallback(
    async (disposition: SearchDisposition = "current-tab") => {
      return executeSearch({
        query,
        provider,
        disposition,
      });
    },
    [query, provider],
  );

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      void submitSearch("current-tab");
    },
    [submitSearch],
  );

  const handleFormKeyDown = useCallback(
    (event: KeyboardEvent<HTMLFormElement>) => {
      if (event.altKey && event.key === "ArrowUp") {
        event.preventDefault();
        setProviderId((currentId) =>
          getAdjacentSearchProviderId(currentId, "previous"),
        );
        return;
      }

      if (event.altKey && event.key === "ArrowDown") {
        event.preventDefault();
        setProviderId((currentId) =>
          getAdjacentSearchProviderId(currentId, "next"),
        );
      }
    },
    [],
  );

  const handleInputKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") {
        event.preventDefault();
        const disposition: SearchDisposition =
          event.ctrlKey || event.metaKey ? "new-tab" : "current-tab";
        void submitSearch(disposition);
        return;
      }

      if (event.key === "Escape") {
        if (isSelectorOpen) {
          event.preventDefault();
          setIsSelectorOpen(false);
          focusInput();
          return;
        }

        if (query.length > 0) {
          event.preventDefault();
          setQuery("");
        }
      }
    },
    [focusInput, isSelectorOpen, query.length, submitSearch],
  );

  useEffect(() => {
    if (isAnyPanelOpen) {
      return;
    }

    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isEditableElement(event.target)
      ) {
        return;
      }

      event.preventDefault();
      focusInput();
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [focusInput, isAnyPanelOpen]);

  return {
    query,
    setQuery,
    providerId,
    provider,
    isSelectorOpen,
    setIsSelectorOpen,
    inputRef,
    selectProvider,
    submitSearch,
    handleSubmit,
    handleFormKeyDown,
    handleInputKeyDown,
  };
}
