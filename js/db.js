// 모든 데이터 접근은 이 파일을 거칩니다.
// 나중에 클라우드 동기화를 붙일 때는 이 파일의 구현만 바꾸면 됩니다.
import { uid } from './util.js';

const DB_NAME = 'hojung-life';
const VERSION = 1;
let dbPromise;

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const r = indexedDB.open(DB_NAME, VERSION);
    r.onupgradeneeded = () => {
      const db = r.result;
      const records = db.createObjectStore('records', { keyPath: 'id' });
      records.createIndex('type', 'type');
      db.createObjectStore('kv', { keyPath: 'key' });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  return dbPromise;
}

function run(stores, mode, fn) {
  return open().then(
    (db) =>
      new Promise((resolve, reject) => {
        const t = db.transaction(stores, mode);
        const req = fn(t);
        t.oncomplete = () => resolve(req?.result);
        t.onerror = t.onabort = () => reject(t.error);
      })
  );
}

export const db = {
  /** type을 주면 해당 종류만, 없으면 전체 */
  all(type) {
    return run('records', 'readonly', (t) => {
      const s = t.objectStore('records');
      return type ? s.index('type').getAll(type) : s.getAll();
    });
  },
  get(id) {
    return run('records', 'readonly', (t) => t.objectStore('records').get(id));
  },
  async put(rec) {
    rec.id ||= uid();
    rec.createdAt ||= Date.now();
    rec.updatedAt = Date.now();
    await run('records', 'readwrite', (t) => t.objectStore('records').put(rec));
    return rec;
  },
  del(id) {
    return run('records', 'readwrite', (t) => t.objectStore('records').delete(id));
  },
  async getKV(key, fallback) {
    const r = await run('kv', 'readonly', (t) => t.objectStore('kv').get(key));
    return r ? r.value : fallback;
  },
  setKV(key, value) {
    return run('kv', 'readwrite', (t) => t.objectStore('kv').put({ key, value }));
  },
  async exportAll() {
    const records = await run('records', 'readonly', (t) => t.objectStore('records').getAll());
    const kv = await run('kv', 'readonly', (t) => t.objectStore('kv').getAll());
    return { app: 'hojung-life', version: 1, exportedAt: new Date().toISOString(), records, kv };
  },
  importAll(data) {
    if (!data || data.app !== 'hojung-life' || !Array.isArray(data.records) || !Array.isArray(data.kv)) {
      return Promise.reject(new Error('호정탐구생활 백업 파일이 아니에요.'));
    }
    return run(['records', 'kv'], 'readwrite', (t) => {
      const r = t.objectStore('records');
      const k = t.objectStore('kv');
      r.clear();
      k.clear();
      data.records.forEach((x) => r.put(x));
      data.kv.forEach((x) => k.put(x));
    });
  },
  clearAll() {
    return run(['records', 'kv'], 'readwrite', (t) => {
      t.objectStore('records').clear();
      t.objectStore('kv').clear();
    });
  },
};
