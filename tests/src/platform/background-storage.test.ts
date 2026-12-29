import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ALLOWED_BACKGROUND_MIME_TYPES,
  BACKGROUND_IMAGE_KEY,
  BACKGROUND_STORE_NAME,
  BackgroundImageValidationError,
  deleteBackgroundImage,
  loadBackgroundImage,
  MAX_BACKGROUND_IMAGE_BYTES,
  saveBackgroundImage,
  validateBackgroundImageFile,
} from "@/platform/background-storage";

interface MockIndexedDbOptions {
  failPutError?: Error;
  failOpenError?: Error;
}

function createMockIndexedDb(options: MockIndexedDbOptions = {}) {
  const stores = new Map<string, Map<IDBValidKey, unknown>>();

  const createRequest = <T>() => {
    const req: {
      result: T | undefined;
      error: DOMException | Error | null;
      onsuccess: ((event: Event) => void) | null;
      onerror: ((event: Event) => void) | null;
      onupgradeneeded: ((event: Event) => void) | null;
    } = {
      result: undefined,
      error: null,
      onsuccess: null,
      onerror: null,
      onupgradeneeded: null,
    };
    return req;
  };

  const factory = {
    open: vi.fn((_name: string, _version?: number) => {
      const openReq = createRequest<IDBDatabase>();

      queueMicrotask(() => {
        if (options.failOpenError) {
          openReq.error = options.failOpenError;
          openReq.onerror?.(new Event("error"));
          return;
        }

        const db = {
          objectStoreNames: {
            contains: (storeName: string) => stores.has(storeName),
          },
          createObjectStore: (storeName: string) => {
            if (!stores.has(storeName)) {
              stores.set(storeName, new Map());
            }
          },
          close: vi.fn(),
          transaction: (storeName: string, _mode: IDBTransactionMode) => {
            const storeMap = stores.get(storeName);
            if (!storeMap) {
              throw new Error(`Object store ${storeName} não encontrada.`);
            }

            const tx: {
              error: DOMException | Error | null;
              oncomplete: ((event: Event) => void) | null;
              onerror: ((event: Event) => void) | null;
              onabort: ((event: Event) => void) | null;
              objectStore: () => unknown;
            } = {
              error: null,
              oncomplete: null,
              onerror: null,
              onabort: null,
              objectStore: () => ({
                put: (value: unknown, key: IDBValidKey) => {
                  const req = createRequest<IDBValidKey>();
                  queueMicrotask(() => {
                    if (options.failPutError) {
                      req.error = options.failPutError;
                      tx.error = options.failPutError;
                      req.onerror?.(new Event("error"));
                      tx.onerror?.(new Event("error"));
                      return;
                    }
                    storeMap.set(key, value);
                    req.result = key;
                    req.onsuccess?.(new Event("success"));
                    tx.oncomplete?.(new Event("complete"));
                  });
                  return req;
                },
                get: (key: IDBValidKey) => {
                  const req = createRequest<unknown>();
                  queueMicrotask(() => {
                    req.result = storeMap.get(key);
                    req.onsuccess?.(new Event("success"));
                    tx.oncomplete?.(new Event("complete"));
                  });
                  return req;
                },
                delete: (key: IDBValidKey) => {
                  const req = createRequest<undefined>();
                  queueMicrotask(() => {
                    storeMap.delete(key);
                    req.result = undefined;
                    req.onsuccess?.(new Event("success"));
                    tx.oncomplete?.(new Event("complete"));
                  });
                  return req;
                },
              }),
            };

            return tx;
          },
        } as unknown as IDBDatabase;

        openReq.result = db;
        if (!stores.has(BACKGROUND_STORE_NAME)) {
          openReq.onupgradeneeded?.(new Event("upgradeneeded"));
        }
        openReq.onsuccess?.(new Event("success"));
      });

      return openReq as unknown as IDBOpenDBRequest;
    }),
  } as unknown as IDBFactory;

  return { factory, stores };
}

describe("platform/background-storage", () => {
  const originalIndexedDb = globalThis.indexedDB;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(globalThis, "indexedDB", {
      value: originalIndexedDb,
      configurable: true,
      writable: true,
    });
  });

  it("valida formatos de imagem aceitos e rejeita MIME inválido, vazio ou acima do limite", () => {
    for (const mimeType of ALLOWED_BACKGROUND_MIME_TYPES) {
      expect(
        validateBackgroundImageFile({ type: mimeType, size: 1024 }),
      ).toEqual({ valid: true });
    }

    expect(
      validateBackgroundImageFile({ type: "IMAGE/PNG", size: 2048 }),
    ).toEqual({ valid: true });

    expect(
      validateBackgroundImageFile({ type: "image/svg+xml", size: 500 }),
    ).toEqual({
      valid: false,
      message: expect.stringContaining("Formato de imagem não suportado"),
    });

    expect(
      validateBackgroundImageFile({ type: "text/plain", size: 500 }),
    ).toEqual({
      valid: false,
      message: expect.stringContaining("Formato de imagem não suportado"),
    });

    expect(validateBackgroundImageFile({ type: "image/png", size: 0 })).toEqual(
      {
        valid: false,
        message: expect.stringContaining("vazio"),
      },
    );

    expect(
      validateBackgroundImageFile({
        type: "image/jpeg",
        size: MAX_BACKGROUND_IMAGE_BYTES + 1,
      }),
    ).toEqual({
      valid: false,
      message: expect.stringContaining("15 MB"),
    });
  });

  it("salva, carrega, substitui e remove a imagem de fundo no IndexedDB", async () => {
    const { factory } = createMockIndexedDb();
    Object.defineProperty(globalThis, "indexedDB", {
      value: factory,
      configurable: true,
      writable: true,
    });

    expect(await loadBackgroundImage()).toBeNull();

    const firstBlob = new Blob(["conteudo-1"], { type: "image/png" });
    await saveBackgroundImage(firstBlob);

    const loadedFirst = await loadBackgroundImage();
    expect(loadedFirst).toBeInstanceOf(Blob);
    expect(loadedFirst?.type).toBe("image/png");
    expect(loadedFirst?.size).toBe(firstBlob.size);

    const secondBlob = new Blob(["conteudo-atualizado"], {
      type: "image/webp",
    });
    await saveBackgroundImage(secondBlob);

    const loadedSecond = await loadBackgroundImage();
    expect(loadedSecond?.type).toBe("image/webp");
    expect(loadedSecond?.size).toBe(secondBlob.size);

    await deleteBackgroundImage();
    expect(await loadBackgroundImage()).toBeNull();
  });

  it("rejeita arquivo inválido em saveBackgroundImage antes de abrir o IndexedDB", async () => {
    const { factory } = createMockIndexedDb();
    Object.defineProperty(globalThis, "indexedDB", {
      value: factory,
      configurable: true,
      writable: true,
    });

    const invalidBlob = new Blob(["<svg></svg>"], { type: "image/svg+xml" });

    await expect(saveBackgroundImage(invalidBlob)).rejects.toBeInstanceOf(
      BackgroundImageValidationError,
    );
    expect(factory.open).not.toHaveBeenCalled();
  });

  it("retorna null quando o valor salvo no IndexedDB não é um Blob válido", async () => {
    const { factory, stores } = createMockIndexedDb();
    stores.set(
      BACKGROUND_STORE_NAME,
      new Map([[BACKGROUND_IMAGE_KEY, "dado-corrompido"]]),
    );
    Object.defineProperty(globalThis, "indexedDB", {
      value: factory,
      configurable: true,
      writable: true,
    });

    expect(await loadBackgroundImage()).toBeNull();
  });

  it("propaga erro ao salvar em falha de escrita e aplica fallback seguro quando IndexedDB está indisponível", async () => {
    const failingDb = createMockIndexedDb({
      failPutError: new Error("Quota exceeded"),
    });
    Object.defineProperty(globalThis, "indexedDB", {
      value: failingDb.factory,
      configurable: true,
      writable: true,
    });

    const validBlob = new Blob(["img"], { type: "image/jpeg" });
    await expect(saveBackgroundImage(validBlob)).rejects.toThrow(
      "Quota exceeded",
    );

    Object.defineProperty(globalThis, "indexedDB", {
      value: undefined,
      configurable: true,
      writable: true,
    });

    expect(await loadBackgroundImage()).toBeNull();
    await expect(deleteBackgroundImage()).resolves.toBeUndefined();
    await expect(saveBackgroundImage(validBlob)).rejects.toThrow("IndexedDB");
  });
});
