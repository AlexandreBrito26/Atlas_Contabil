/**
 * Mini camada de IndexedDB (sem dependências).
 * Banco "altus-contabil", store "kv": guarda dados, plano e perfil por chave.
 * Se o IndexedDB não existir (modo privado antigo), cai para localStorage.
 */
const DB = 'altus-contabil'
const STORE = 'kv'
const VERSION = 1

let dbPromise: Promise<IDBDatabase> | null = null

function abrir(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('sem IndexedDB'))
    const req = indexedDB.open(DB, VERSION)
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE) }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
    req.onblocked = () => reject(new Error('IndexedDB bloqueado'))
  })
  dbPromise.catch(() => { dbPromise = null })
  return dbPromise
}

function tx<T>(modo: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return abrir().then((db) => new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, modo)
    const r = fn(t.objectStore(STORE))
    t.oncomplete = () => resolve(r.result)
    t.onerror = () => reject(t.error)
    t.onabort = () => reject(t.error)
  }))
}

const LS = 'altus-contabil:idb-fallback:'

export async function idbGet<T>(key: string): Promise<T | undefined> {
  try { return await tx<T>('readonly', (s) => s.get(key) as IDBRequest<T>) }
  catch {
    try { const raw = localStorage.getItem(LS + key); return raw ? (JSON.parse(raw) as T) : undefined } catch { return undefined }
  }
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  try { await tx('readwrite', (s) => s.put(value, key)) }
  catch { try { localStorage.setItem(LS + key, JSON.stringify(value)) } catch { /* sem espaço */ } }
}

export async function idbDel(key: string): Promise<void> {
  try { await tx('readwrite', (s) => s.delete(key)) } catch { /* ignora */ }
  try { localStorage.removeItem(LS + key) } catch { /* ignora */ }
}

/** Quanto o navegador está usando / permite (quando suportado). */
export async function espaco(): Promise<{ usado: number; total: number } | null> {
  try {
    const e = await navigator.storage?.estimate?.()
    return e && e.usage !== undefined && e.quota ? { usado: e.usage, total: e.quota } : null
  } catch { return null }
}

/** Pede ao navegador para não apagar os dados sozinho quando faltar espaço. */
export async function pedirPersistencia(): Promise<boolean> {
  try { return (await navigator.storage?.persist?.()) ?? false } catch { return false }
}
