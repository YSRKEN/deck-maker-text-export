export interface AuthCredential {
  token: string;
  uid: string | null;
  expirationTime: number | null;
}

function openDb(idb: IDBFactory, name: string): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    let req: IDBOpenDBRequest;
    try {
      req = idb.open(name);
    } catch {
      return resolve(null);
    }
    req.onsuccess = () => resolve(req.result);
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
  let names: string[] = ["firebaseLocalStorageDb"];
  try {
    const dbs = (await idb.databases?.()) ?? [];
    const found = dbs.map((d) => d.name!).filter((n) => n && /firebase/i.test(n));
    if (found.length) names = found;
  } catch {
    /* databases() 不可なら既定名で試す */
  }
  for (const name of names) {
    const db = await openDb(idb, name);
    if (!db) continue;
    const stores = Array.from(db.objectStoreNames);
    if (!stores.length) { db.close(); continue; }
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
