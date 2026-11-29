const databaseName = "humraaz-demo-media-v1";
const storeName = "attachments";

const openDatabase = () => new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open(databaseName, 1);
  request.onupgradeneeded = () => {
    if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName);
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error || new Error("Could not open local attachment storage."));
});

export const saveDemoAttachment = async (id: string, blob: Blob) => {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(storeName, "readwrite");
      transaction.objectStore(storeName).put(blob, id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error("Could not save this attachment on this device."));
      transaction.onabort = () => reject(transaction.error || new Error("Could not save this attachment on this device."));
    });
  } finally {
    db.close();
  }
};

export const loadDemoAttachment = async (id: string) => {
  const db = await openDatabase();
  try {
    return await new Promise<Blob | undefined>((resolve, reject) => {
      const request = db.transaction(storeName, "readonly").objectStore(storeName).get(id);
      request.onsuccess = () => resolve(request.result as Blob | undefined);
      request.onerror = () => reject(request.error || new Error("Could not read this local attachment."));
    });
  } finally {
    db.close();
  }
};

export const newDemoAttachmentId = () => crypto.randomUUID();
