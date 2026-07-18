import { describe, it, expect, beforeEach } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { readFirebaseAuth } from "../src/services/auth";

function seed(idb: IDBFactory, record: any): Promise<void> {
  return new Promise((resolve, reject) => {
    const open = idb.open("firebaseLocalStorageDb", 1);
    open.onupgradeneeded = () => {
      open.result.createObjectStore("firebaseLocalStorage", { keyPath: "fbase_key" });
    };
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("firebaseLocalStorage", "readwrite");
      tx.objectStore("firebaseLocalStorage").put(record);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
    open.onerror = () => reject(open.error);
  });
}

describe("readFirebaseAuth", () => {
  let idb: IDBFactory;
  beforeEach(() => { idb = new IDBFactory(); });

  it("returns token/uid/expiration from stsTokenManager", async () => {
    await seed(idb, {
      fbase_key: "firebase:authUser:APIKEY:[DEFAULT]",
      value: { uid: "user-123", stsTokenManager: { accessToken: "tok-abc", refreshToken: "r", expirationTime: 1784389766245 } },
    });
    const cred = await readFirebaseAuth(idb);
    expect(cred).toEqual({ token: "tok-abc", uid: "user-123", expirationTime: 1784389766245 });
  });

  it("returns null when no firebase db / token", async () => {
    const cred = await readFirebaseAuth(idb);
    expect(cred).toBeNull();
  });

  it("does not create a stray database when none exists", async () => {
    const cred = await readFirebaseAuth(idb);
    expect(cred).toBeNull();
    const dbs = await idb.databases();
    expect(dbs.filter((d) => /firebase/i.test(d.name ?? ""))).toHaveLength(0);
  });

  it("cleans up any DB it must create when databases() is unavailable", async () => {
    const orig = idb.databases;
    // 旧ブラウザ経路の再現: databases() 非対応
    (idb as unknown as { databases?: unknown }).databases = undefined;
    try {
      const cred = await readFirebaseAuth(idb);
      expect(cred).toBeNull();
    } finally {
      idb.databases = orig;
    }
    const dbs = await idb.databases();
    expect(dbs.filter((d) => /firebase/i.test(d.name ?? ""))).toHaveLength(0);
  });
});
