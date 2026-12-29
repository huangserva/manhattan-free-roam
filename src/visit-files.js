// Serialized into the public map bootstrap by packDistricts. No imports:
// the two compressed grids should be in flight while the game JS arrives.
// Only content-addressed binary assets go here. No user data or HTML.
export function visitFiles(base, grids) {
  let db, idb, fresh = false;
  try {
    if (!globalThis.isSecureContext || !globalThis.crypto?.subtle || !globalThis.indexedDB) return;
    idb = globalThis.indexedDB;
  } catch { return; }

  const absolute = path => new URL(path, document.baseURI).href;
  const name = 'manhattan-blobs:' + absolute(base);
  const maps = new Map(grids.map(([file, size]) => [absolute(base + file), size]));
  const packs = new Set();
  const opened = new Promise(resolve => {
    let done = false;
    function finish(value) {
      if (done) { value?.close(); return; }
      done = true;
      clearTimeout(timer);
      db = value;
      resolve(value);
    }
    const timer = setTimeout(finish, 250);
    const request = idb.open(name, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('assets');
      fresh = true;
    };
    request.onerror = request.onblocked = () => finish();
    request.onsuccess = () => {
      const connection = request.result;
      connection.onversionchange = () => connection.close();
      finish(connection);
    };
    globalThis.addEventListener?.('pagehide', () => { db?.close(); finish(); }, { once: true });
  }).catch(() => null);

  // Never wait indefinitely for private storage, quota or a locked tab.
  async function query(mode, action) {
    const connection = await opened;
    if (!connection) return;
    // Reads are on the first-frame path. Writes are fire-and-forget:
    // a shader compilation can defer a completion event by hundreds of ms.
    return new Promise(resolve => {
      let tx;
      const timer = setTimeout(() => {
        resolve();
        try { tx?.abort(); } catch {}
      }, mode === 'readonly' ? 325 : 8000);
      function end(value) { clearTimeout(timer); resolve(value); }
      try {
        tx = connection.transaction('assets', mode);
        tx.onabort = tx.onerror = () => end();
        tx.oncomplete = () => end();
        const request = action(tx.objectStore('assets'));
        if (mode === 'readonly') request.onsuccess = () => end(request.result);
      } catch { end(); }
    });
  }
  // A first-time visitor cannot have an older copy to read. Avoid making
  // their downloads wait behind unrelated writes in the same database.
  const written = new Set();
  const read = url => !fresh || written.has(url)
    ? query('readonly', store => store.get(url)) : undefined;
  function write(url, data) {
    written.add(url);
    return query('readwrite', store => store.put(data, url));
  }

  async function check(data, url) {
    if (!(data instanceof ArrayBuffer) || data.byteLength !== maps.get(url)) return false;
    const id = url.match(/-([a-f0-9]{16})\.bin$/);
    if (!id) return false;
    try {
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data), 0, 8);
      return Array.from(hash, x => x.toString(16).padStart(2,'0')).join('') === id[1];
    } catch { return false; }
  }
  async function grid(path) {
    const url = absolute(path);
    if (!maps.has(url)) return fetch(path);
    if (!(await opened)) return fetch(path);
    const data = await read(url);
    if (await check(data, url)) return new Response(data);
    const response = await fetch(path, data ? {cache:'reload'} : {});
    if (response.ok) {
      try {
        response.clone().arrayBuffer().then(async body => {
          if (await check(body, url)) await write(url, body);
        }).catch(() => {});
      } catch {}
    }
    return response;
  }

  // web-models already validates each pack before reading its contents.
  // Keep using the older store for existing hits and on-demand closeups.
  // Only one store receives each new download.
  async function models(previous, manifest) {
    for (const [path] of manifest) {
      if (/\/models-[a-f0-9]{16}\.bin$/.test(path)) packs.add(absolute(base + path));
    }
    const [legacy, connection] = await Promise.all([previous, opened]);
    if (!connection) return legacy;
    return {
      async match(path) {
        const url = absolute(path);
        const bytes = packs.has(url) && await read(url);
        if (bytes instanceof ArrayBuffer) return new Response(bytes);
        return legacy?.match(path);
      },
      async put(path, response) {
        const url = absolute(path);
        if (!packs.has(url)) return legacy?.put(path, response);
        return write(url, await response.arrayBuffer());
      },
      async keys() {
        // Called after the first view. Walk keys only, never re-read models.
        query('readwrite', store => {
          const request = store.openKeyCursor();
          request.onsuccess = () => {
            const cursor = request.result;
            if (!cursor) return;
            try {
              if (!maps.has(cursor.key) && !packs.has(cursor.key)) store.delete(cursor.key);
              cursor.continue();
            } catch { /* A closing page may have ended this transaction. */ }
          };
        });
        return legacy?.keys() ?? [];
      },
      delete(key) { return legacy?.delete(key); }
    };
  }
  return { grid, models };
}
