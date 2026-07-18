export interface AuthCredential {
  token: string;
  uid: string | null;
  expirationTime: number | null;
}

// 既存の firebase DB のみを開く。存在しない DB を副作用で作らない
// （空 DB を作ると本物の Firebase SDK の onupgradeneeded が発火せず認証永続化を壊すため）。
function openExisting(idb: IDBFactory, name: string): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    let req: IDBOpenDBRequest;
    let created = false;
    try {
      req = idb.open(name);
    } catch {
      return resolve(null);
    }
    req.onupgradeneeded = () => {
      // この open が DB を新規作成/更新した = 元々存在しなかった
      created = true;
    };
    req.onsuccess = () => {
      const db = req.result;
      if (created) {
        db.close();
        let del: IDBOpenDBRequest | undefined;
        try {
          del = idb.deleteDatabase(name);
        } catch {
          return resolve(null);
        }
        del.onsuccess = () => resolve(null);
        del.onerror = () => resolve(null);
        del.onblocked = () => resolve(null);
        return;
      }
      resolve(db);
    };
    req.onerror = () => resolve(null);
    req.onblocked = () => resolve(null);
  });
}

function readAll(store: IDBObjectStore): Promise<any[]> {
  return new Promise((resolve) => {
    const out: any[] = [];
    const cur = store.openCursor();
    cur.onsuccess = (e) => {
      const c = (e.target as IDBRequest<IDBCursorWithValue>).result;
      if (!c) return resolve(out);
      out.push(c.value);
      c.continue();
    };
    cur.onerror = () => resolve(out);
  });
}

export async function readFirebaseAuth(
  idb: IDBFactory = indexedDB
): Promise<AuthCredential | null> {
  // databases() が使えるなら、それが「firebase DB が存在するか」の権威的な答え。
  // 存在しないなら開かない（副作用で作らない）。使えない環境のみ既定名にフォールバック。
  let names: string[];
  try {
    const dbs = await idb.databases?.();
    if (dbs === undefined) {
      names = ["firebaseLocalStorageDb"];
    } else {
      names = dbs.map((d) => d.name ?? "").filter((n) => n && /firebase/i.test(n));
    }
  } catch {
    names = ["firebaseLocalStorageDb"];
  }

  for (const name of names) {
    const db = await openExisting(idb, name);
    if (!db) continue;
    const stores = Array.from(db.objectStoreNames);
    if (!stores.length) {
      db.close();
      continue;
    }
    const tx = db.transaction(stores, "readonly");
    for (const s of stores) {
      const rows = await readAll(tx.objectStore(s));
      for (const row of rows) {
        const v = row?.value ?? row;
        const tm = v?.stsTokenManager;
        if (tm?.accessToken) {
          db.close();
          return {
            token: tm.accessToken,
            uid: v.uid ?? null,
            expirationTime: tm.expirationTime ?? null,
          };
        }
      }
    }
    db.close();
  }
  return null;
}
