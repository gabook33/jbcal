// 기기 저장본(IndexedDB): 캘린더 목록·일정·할 일과 캘린더별 동기화 표(syncToken)를 저장해 두고,
// 앱을 열면 네트워크를 기다리지 않고 저장본부터 보여 준다. 오프라인에서도 저장본으로 보인다.
// 저장본은 이 기기 브라우저 안에만 있고, 「연결 해제」하면 지운다.
const DB = 'jbcal';
const STORE = 'kv';
let dbp = null;
function db() {
  if (!('indexedDB' in self)) return Promise.reject(new Error('IndexedDB 없음'));
  dbp ??= new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => { dbp = null; no(r.error); };
  });
  return dbp;
}
function tx(mode, fn) {
  return db().then((d) => new Promise((ok, no) => {
    const t = d.transaction(STORE, mode);
    const r = fn(t.objectStore(STORE));
    t.oncomplete = () => ok(r?.result);
    t.onerror = () => no(t.error);
    t.onabort = () => no(t.error);
  }));
}
/** 저장본 읽기(없거나 못 읽으면 null) */
export const cacheGet = (key) => tx('readonly', (s) => s.get(key)).then((v) => v ?? null).catch(() => null);
/** 저장본 쓰기(실패해도 앱은 그대로 동작) */
export const cachePut = (key, val) => tx('readwrite', (s) => s.put(val, key)).catch((e) => console.warn('저장본:', e?.message));
/** 저장본 모두 지우기(연결 해제) */
export const cacheClear = () => tx('readwrite', (s) => s.clear()).catch(() => {});
