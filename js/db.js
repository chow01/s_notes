const DB_NAME = 'ScriptureNotesDB';
const DB_VERSION = 1;

let db = null;

async function openDB() {
  if (db) return db;
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const d = e.target.result;
      if (!d.objectStoreNames.contains('notes')) {
        d.createObjectStore('notes', { keyPath: 'id' });
      }
      if (!d.objectStoreNames.contains('settings')) {
        d.createObjectStore('settings', { keyPath: 'key' });
      }
    };
    req.onsuccess = (e) => { db = e.target.result; resolve(db); };
    req.onerror = () => reject(req.error);
  });
}

async function getNote(id) {
  const d = await openDB();
  return new Promise((resolve) => {
    const tx = d.transaction('notes', 'readonly');
    const req = tx.objectStore('notes').get(id);
    req.onsuccess = () => resolve(req.result?.content || '');
    req.onerror = () => resolve('');
  });
}

async function saveNote(id, content) {
  const d = await openDB();
  return new Promise((resolve) => {
    const tx = d.transaction('notes', 'readwrite');
    tx.objectStore('notes').put({ id, content, updated: Date.now() });
    tx.oncomplete = resolve;
  });
}

async function getAllNotes() {
  const d = await openDB();
  return new Promise((resolve) => {
    const tx = d.transaction('notes', 'readonly');
    const req = tx.objectStore('notes').getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => resolve([]);
  });
}

async function importNotes(notesArray) {
  const d = await openDB();
  return new Promise((resolve) => {
    const tx = d.transaction('notes', 'readwrite');
    const store = tx.objectStore('notes');
    notesArray.forEach(n => store.put(n));
    tx.oncomplete = resolve;
  });
}

async function getSetting(key) {
  const d = await openDB();
  return new Promise((resolve) => {
    const tx = d.transaction('settings', 'readonly');
    const req = tx.objectStore('settings').get(key);
    req.onsuccess = () => resolve(req.result?.value);
    req.onerror = () => resolve(null);
  });
}

async function setSetting(key, value) {
  const d = await openDB();
  return new Promise((resolve) => {
    const tx = d.transaction('settings', 'readwrite');
    tx.objectStore('settings').put({ key, value });
    tx.oncomplete = resolve;
  });
}

async function hasNote(id) {
  const d = await openDB();
  return new Promise((resolve) => {
    const tx = d.transaction('notes', 'readonly');
    const req = tx.objectStore('notes').get(id);
    req.onsuccess = () => resolve(!!(req.result?.content?.trim()));
    req.onerror = () => resolve(false);
  });
}

async function getNotePreview(id) {
  const content = await getNote(id);
  return content ? content.trim().substring(0, 60) : '';
}
