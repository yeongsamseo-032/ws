(function (global) {
  'use strict';

  const DB_NAME = 'wakespeak_music_db';
  const STORE_NAME = 'tracks';
  const DB_VERSION = 1;

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB not supported'));
        return;
      }
      const req = global.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
    });
  }

  function cleanTitle(fileName) {
    return String(fileName || '내 기기 음악')
      .replace(/\.[^/.]+$/, '')
      .trim() || '내 기기 음악';
  }

  function formatSize(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
    return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  }

  async function saveTrack(file) {
    if (!file) throw new Error('No file selected');
    const id = `track-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const record = {
      id,
      name: cleanTitle(file.name),
      fileName: file.name || 'audio',
      mimeType: file.type || 'audio/mpeg',
      size: file.size || 0,
      addedAt: Date.now(),
      blob: file
    };
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => {
        db.close();
        resolve({
          id: record.id,
          name: record.name,
          fileName: record.fileName,
          mimeType: record.mimeType,
          size: record.size,
          sizeLabel: formatSize(record.size),
          addedAt: record.addedAt
        });
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error || new Error('Failed to save audio'));
      };
    });
  }

  async function listTracks() {
    try {
      const db = await openDb();
      return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => {
          db.close();
          const items = (req.result || [])
            .map((r) => ({
              id: r.id,
              name: r.name,
              fileName: r.fileName,
              mimeType: r.mimeType,
              size: r.size,
              sizeLabel: formatSize(r.size),
              addedAt: r.addedAt
            }))
            .sort((a, b) => b.addedAt - a.addedAt);
          resolve(items);
        };
        req.onerror = () => {
          db.close();
          resolve([]);
        };
      });
    } catch (_e) {
      return [];
    }
  }

  async function getTrack(id) {
    if (!id) return null;
    try {
      const db = await openDb();
      return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => {
          db.close();
          resolve(req.result || null);
        };
        req.onerror = () => {
          db.close();
          resolve(null);
        };
      });
    } catch (_e) {
      return null;
    }
  }

  async function deleteTrack(id) {
    if (!id) return;
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error || new Error('Failed to delete audio'));
      };
    });
  }

  global.WakeSpeakMusicDB = Object.freeze({
    saveTrack,
    listTracks,
    getTrack,
    deleteTrack,
    formatSize
  });
})(window);
