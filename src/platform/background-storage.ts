export const BACKGROUND_DB_NAME = "centratab-media";
export const BACKGROUND_DB_VERSION = 1;
export const BACKGROUND_STORE_NAME = "backgrounds";
export const BACKGROUND_IMAGE_KEY = "newtab-background";

export const MAX_BACKGROUND_IMAGE_BYTES = 15 * 1024 * 1024;

export const ALLOWED_BACKGROUND_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
] as const;

export type AllowedBackgroundMimeType =
  (typeof ALLOWED_BACKGROUND_MIME_TYPES)[number];

export type BackgroundImageValidationResult =
  { valid: true } | { valid: false; message: string };

/**
 * Erro lançado quando o arquivo de imagem de fundo não atende aos critérios de validação.
 */
export class BackgroundImageValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackgroundImageValidationError";
  }
}

const ALLOWED_MIME_SET: ReadonlySet<string> = new Set(
  ALLOWED_BACKGROUND_MIME_TYPES,
);

/**
 * Valida tipo MIME e tamanho de um arquivo/blob antes de persistir como imagem de fundo.
 */
export function validateBackgroundImageFile(
  file: Pick<Blob, "type" | "size">,
): BackgroundImageValidationResult {
  const mimeType = file.type.trim().toLowerCase();
  if (!ALLOWED_MIME_SET.has(mimeType)) {
    return {
      valid: false,
      message:
        "Formato de imagem não suportado. Use JPEG, PNG, WebP, AVIF ou GIF.",
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      message: "O arquivo de imagem selecionado está vazio.",
    };
  }

  if (file.size > MAX_BACKGROUND_IMAGE_BYTES) {
    return {
      valid: false,
      message: "A imagem excede o limite máximo de 15 MB.",
    };
  }

  return { valid: true };
}

function getIndexedDbFactory(): IDBFactory | null {
  try {
    return typeof globalThis.indexedDB !== "undefined"
      ? globalThis.indexedDB
      : null;
  } catch {
    return null;
  }
}

function openBackgroundDatabase(): Promise<IDBDatabase> {
  const factory = getIndexedDbFactory();
  if (!factory) {
    return Promise.reject(
      new Error("Armazenamento local (IndexedDB) indisponível neste ambiente."),
    );
  }

  return new Promise((resolve, reject) => {
    const request = factory.open(BACKGROUND_DB_NAME, BACKGROUND_DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(BACKGROUND_STORE_NAME)) {
        db.createObjectStore(BACKGROUND_STORE_NAME);
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(
        request.error ??
          new Error("Não foi possível abrir o banco de imagens de fundo."),
      );
    };
  });
}

function runTransaction<T>(
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openBackgroundDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        let requestResult: T;
        let hasRequestResult = false;
        let settled = false;

        const finishResolve = (value: T) => {
          if (settled) return;
          settled = true;
          db.close();
          resolve(value);
        };

        const finishReject = (error: unknown) => {
          if (settled) return;
          settled = true;
          db.close();
          reject(
            error instanceof Error
              ? error
              : new Error("Falha ao acessar o armazenamento de imagem."),
          );
        };

        try {
          const transaction = db.transaction(BACKGROUND_STORE_NAME, mode);
          const store = transaction.objectStore(BACKGROUND_STORE_NAME);
          const request = executor(store);

          request.onsuccess = () => {
            requestResult = request.result;
            hasRequestResult = true;
          };

          request.onerror = () => {
            finishReject(request.error);
          };

          transaction.oncomplete = () => {
            finishResolve(
              hasRequestResult ? requestResult : (undefined as unknown as T),
            );
          };

          transaction.onerror = () => {
            finishReject(transaction.error ?? request.error);
          };

          transaction.onabort = () => {
            finishReject(
              transaction.error ??
                new Error(
                  "A operação de armazenamento da imagem foi cancelada.",
                ),
            );
          };
        } catch (error) {
          finishReject(error);
        }
      }),
  );
}

/**
 * Valida e persiste o `Blob` da imagem de fundo no IndexedDB.
 */
export async function saveBackgroundImage(file: Blob): Promise<void> {
  const validation = validateBackgroundImageFile(file);
  if (!validation.valid) {
    throw new BackgroundImageValidationError(validation.message);
  }

  await runTransaction("readwrite", (store) =>
    store.put(file, BACKGROUND_IMAGE_KEY),
  );
}

/**
 * Carrega o `Blob` salvo da imagem de fundo no IndexedDB.
 * Retorna `null` quando não há imagem salva, o dado está inválido ou IndexedDB não está disponível.
 */
export async function loadBackgroundImage(): Promise<Blob | null> {
  if (!getIndexedDbFactory()) {
    return null;
  }

  try {
    const stored = await runTransaction<unknown>("readonly", (store) =>
      store.get(BACKGROUND_IMAGE_KEY),
    );
    return stored instanceof Blob ? stored : null;
  } catch {
    return null;
  }
}

/**
 * Remove a imagem de fundo salva do IndexedDB.
 */
export async function deleteBackgroundImage(): Promise<void> {
  if (!getIndexedDbFactory()) {
    return;
  }

  await runTransaction("readwrite", (store) =>
    store.delete(BACKGROUND_IMAGE_KEY),
  );
}
