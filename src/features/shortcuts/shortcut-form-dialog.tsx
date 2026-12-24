import { type FormEvent, useId, useRef, useState } from "react";
import {
  normalizeShortcutTitle,
  normalizeShortcutUrlInput,
  type ShortcutGroup,
} from "@/app/config/shortcuts";
import {
  SHORTCUT_FORM_PANEL_ID,
  useShortcutModalPanel,
} from "@/features/shortcuts/use-shortcut-modal-panel";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/shared/components/ui/select";

const UNGROUPED_VALUE = "__none__";

export interface ShortcutFormValues {
  title: string;
  url: string;
  groupId: string | null;
}

export interface ShortcutFormDialogState extends ShortcutFormValues {
  error: {
    title: string | null;
    url: string | null;
  };
}

export interface ShortcutFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initialValues?: Partial<ShortcutFormValues>;
  groups: readonly ShortcutGroup[];
  onSubmit: (values: ShortcutFormValues) => void;
}

function resolveGroupId(
  groupId: string | null | undefined,
  groups: readonly ShortcutGroup[],
): string | null {
  if (!groupId) return null;
  return groups.some((group) => group.id === groupId) ? groupId : null;
}

/**
 * Modal de criação e edição de atalhos com validação de nome/URL
 * e integração com o `PanelProvider`.
 */
export function ShortcutFormDialog({
  open,
  onOpenChange,
  mode,
  initialValues,
  groups,
  onSubmit,
}: ShortcutFormDialogProps) {
  useShortcutModalPanel(SHORTCUT_FORM_PANEL_ID, open, onOpenChange);

  const titleFieldId = useId();
  const titleErrorId = useId();
  const urlFieldId = useId();
  const urlErrorId = useId();
  const groupFieldId = useId();

  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);

  const [wasOpen, setWasOpen] = useState(open);
  const [title, setTitle] = useState(() => initialValues?.title ?? "");
  const [url, setUrl] = useState(() => initialValues?.url ?? "");
  const [groupId, setGroupId] = useState<string | null>(() =>
    resolveGroupId(initialValues?.groupId, groups),
  );
  const [titleError, setTitleError] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setTitle(initialValues?.title ?? "");
      setUrl(initialValues?.url ?? "");
      setGroupId(resolveGroupId(initialValues?.groupId, groups));
      setTitleError(null);
      setUrlError(null);
    }
  }

  const resolvedGroupId = resolveGroupId(groupId, groups);
  const selectedGroup = resolvedGroupId
    ? (groups.find((group) => group.id === resolvedGroupId) ?? null)
    : null;

  const isEdit = mode === "edit";
  const dialogTitle = isEdit ? "Editar atalho" : "Adicionar atalho";
  const dialogDescription = isEdit
    ? "Atualize o nome, o endereço ou o grupo deste atalho."
    : "Informe o nome e o endereço do site para adicionar à grade.";
  const submitLabel = isEdit ? "Salvar" : "Adicionar";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const titleResult = normalizeShortcutTitle(title);
    const urlResult = normalizeShortcutUrlInput(url);

    setTitleError(titleResult.ok ? null : titleResult.error);
    setUrlError(urlResult.ok ? null : urlResult.error);

    if (!titleResult.ok) {
      titleInputRef.current?.focus();
      return;
    }

    if (!urlResult.ok) {
      urlInputRef.current?.focus();
      return;
    }

    onSubmit({
      title: titleResult.value,
      url: urlResult.value,
      groupId: resolvedGroupId,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => onOpenChange(nextOpen)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>{dialogDescription}</DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-1.5">
            <label
              htmlFor={titleFieldId}
              className="text-sm font-medium text-foreground"
            >
              Nome
            </label>
            <Input
              ref={titleInputRef}
              id={titleFieldId}
              type="text"
              value={title}
              placeholder="Ex.: GitHub"
              aria-invalid={titleError !== null}
              aria-describedby={titleError ? titleErrorId : undefined}
              onChange={(event) => {
                setTitle(event.target.value);
                if (titleError) setTitleError(null);
              }}
            />
            {titleError ? (
              <p
                id={titleErrorId}
                role="alert"
                className="text-xs text-destructive"
              >
                {titleError}
              </p>
            ) : null}
          </div>

          <div className="grid gap-1.5">
            <label
              htmlFor={urlFieldId}
              className="text-sm font-medium text-foreground"
            >
              URL
            </label>
            <Input
              ref={urlInputRef}
              id={urlFieldId}
              type="text"
              inputMode="url"
              autoComplete="off"
              value={url}
              placeholder="https://github.com ou github.com"
              aria-invalid={urlError !== null}
              aria-describedby={urlError ? urlErrorId : undefined}
              onChange={(event) => {
                setUrl(event.target.value);
                if (urlError) setUrlError(null);
              }}
            />
            {urlError ? (
              <p
                id={urlErrorId}
                role="alert"
                className="text-xs text-destructive"
              >
                {urlError}
              </p>
            ) : null}
          </div>

          {groups.length > 0 ? (
            <div className="grid gap-1.5">
              <label
                htmlFor={groupFieldId}
                className="text-sm font-medium text-foreground"
              >
                Grupo
              </label>
              <Select<string>
                value={resolvedGroupId ?? UNGROUPED_VALUE}
                onValueChange={(nextValue) => {
                  setGroupId(
                    !nextValue || nextValue === UNGROUPED_VALUE
                      ? null
                      : nextValue,
                  );
                }}
              >
                <SelectTrigger id={groupFieldId} className="w-full">
                  <span className="truncate">
                    {selectedGroup ? selectedGroup.title : "Sem grupo (Início)"}
                  </span>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  <SelectItem value={UNGROUPED_VALUE}>
                    Sem grupo (Início)
                  </SelectItem>
                  {groups.map((group) => (
                    <SelectItem key={group.id} value={group.id}>
                      {group.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit">{submitLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
