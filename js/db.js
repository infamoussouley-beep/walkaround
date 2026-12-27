/* WALKAROUND db.js - IndexedDB data layer. All data stays on device. */
(function () {
  'use strict';

  const DB_NAME = 'walkaround';
  const DB_VER = 1;
  const STORE_CARS = 'cars';
  const STORE_SETTINGS = 'settings';
  const STORE_CHECKS = 'checklists';

  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_CARS)) {
          const s = db.createObjectStore(STORE_CARS, { keyPath: 'id' });
          s.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
          db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_CHECKS)) {
          db.createObjectStore(STORE_CHECKS, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Could not open database'));
    });
    return dbPromise;
  }

  function tx(storeNames, mode, fn) {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const t = db.transaction(storeNames, mode);
      let result;
      t.oncomplete = () => resolve(result);
      t.onerror = () => reject(t.error || new Error('Database error'));
      t.onabort = () => reject(t.error || new Error('Database aborted'));
      result = fn(t);
    }));
  }

  function reqToPromise(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function uid() {
    return 'car_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
  }

  function now() { return Date.now(); }

  function defaultCar(name) {
    const t = now();
    return {
      id: uid(),
      name: (name || 'My car').trim() || 'My car',
      createdAt: t,
      updatedAt: t,
      isSample: false,
      source: 'local',
      posted: false,
      truthConfirmed: false,
      details: {
        vin: '', year: '', make: '', model: '', trim: '', engine: '', body: '',
        price: '', mileage: '', titleStatus: '', owners: '', accidents: '', lien: '',
        city: '', contactName: '', contact: '',
        condExterior: '', condInterior: '', condMechanical: '', condTyres: '',
        service: '', problems: '', problemNone: false, reason: '',
        features: [],
        showVin: false
      },
      outsideShots: [], // {id, dataUrl, name, order, ts}
      insideShots: [],  // {id, dataUrl, label, key, note, ts}
      clips: [],        // {id, dataUrl, label, ts, type}
      hotspots: [],     // {id, frameIndex, x, y, note}
      poster: null      // dataUrl
    };
  }

  async function getAllCars() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(STORE_CARS, 'readonly');
      const req = t.objectStore(STORE_CARS).getAll();
      req.onsuccess = () => {
        const list = (req.result || []).filter(c => !c.isSample);
        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function getCar(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(STORE_CARS, 'readonly');
      const req = t.objectStore(STORE_CARS).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveCar(car) {
    car.updatedAt = now();
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(STORE_CARS, 'readwrite');
      t.objectStore(STORE_CARS).put(car);
      t.oncomplete = () => resolve(car);
      t.onerror = () => reject(t.error);
    });
  }

  async function createCar(name) {
    const car = defaultCar(name);
    await saveCar(car);
    return car;
  }

  async function deleteCar(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(STORE_CARS, 'readwrite');
      t.objectStore(STORE_CARS).delete(id);
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  }

  async function deleteAllData() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction([STORE_CARS, STORE_SETTINGS, STORE_CHECKS], 'readwrite');
      t.objectStore(STORE_CARS).clear();
      t.objectStore(STORE_SETTINGS).clear();
      t.objectStore(STORE_CHECKS).clear();
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  }

  async function getSetting(key, fallback) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(STORE_SETTINGS, 'readonly');
      const req = t.objectStore(STORE_SETTINGS).get(key);
      req.onsuccess = () => {
        const row = req.result;
        resolve(row && Object.prototype.hasOwnProperty.call(row, 'value') ? row.value : fallback);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function setSetting(key, value) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(STORE_SETTINGS, 'readwrite');
      t.objectStore(STORE_SETTINGS).put({ key, value });
      t.oncomplete = () => resolve(value);
      t.onerror = () => reject(t.error);
    });
  }

  async function getChecklist(key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(STORE_CHECKS, 'readonly');
      const req = t.objectStore(STORE_CHECKS).get(key);
      req.onsuccess = () => resolve((req.result && req.result.items) || {});
      req.onerror = () => reject(req.error);
    });
  }

  async function setChecklist(key, items) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(STORE_CHECKS, 'readwrite');
      t.objectStore(STORE_CHECKS).put({ key, items });
      t.oncomplete = () => resolve(items);
      t.onerror = () => reject(t.error);
    });
  }

  async function exportBackup() {
    const cars = await getAllCars();
    const settings = await new Promise(async (resolve, reject) => {
      const db = await openDB();
      const t = db.transaction(STORE_SETTINGS, 'readonly');
      const req = t.objectStore(STORE_SETTINGS).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    const checks = await new Promise(async (resolve, reject) => {
      const db = await openDB();
      const t = db.transaction(STORE_CHECKS, 'readonly');
      const req = t.objectStore(STORE_CHECKS).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    return {
      version: 1,
      app: 'walkaround',
      exportedAt: new Date().toISOString(),
      cars,
      settings,
      checks
    };
  }

  async function importBackup(payload) {
    if (!payload || payload.app !== 'walkaround' || !Array.isArray(payload.cars)) {
      throw new Error('That file does not look like a Walkaround backup.');
    }
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const t = db.transaction([STORE_CARS, STORE_SETTINGS, STORE_CHECKS], 'readwrite');
      const carsStore = t.objectStore(STORE_CARS);
      const settingsStore = t.objectStore(STORE_SETTINGS);
      const checksStore = t.objectStore(STORE_CHECKS);
      payload.cars.forEach((car) => {
        if (car && car.id) {
          car.isSample = false;
          car.source = 'local';
          carsStore.put(car);
        }
      });
      (payload.settings || []).forEach((row) => { if (row && row.key) settingsStore.put(row); });
      (payload.checks || []).forEach((row) => { if (row && row.key) checksStore.put(row); });
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
    return true;
  }

  window.DB = {
    openDB,
    uid,
    now,
    defaultCar,
    getAllCars,
    getCar,
    saveCar,
    createCar,
    deleteCar,
    deleteAllData,
    getSetting,
    setSetting,
    getChecklist,
    setChecklist,
    exportBackup,
    importBackup
  };
})();