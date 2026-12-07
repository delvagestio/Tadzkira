import {
  ALLOWED_AUDIO_MIME_TYPES,
  MAX_CUSTOM_AUDIO_BYTES,
} from "../shared/constants";
import type { AudioSlot, CustomAudioMetadata } from "../shared/types";

const DB_NAME = "tadzkira-audio-db";
const DB_VERSION = 1;
const STORE_NAME = "custom_audio_files";

export interface StoredCustomAudio extends CustomAudioMetadata {
  blob: Blob;
}

export function validateCustomAudioFile(file: {
  name: string;
  type: string;
  size: number;
}): { valid: true } | { valid: false; reason: string } {
  if (file.size <= 0) {
    return { valid: false, reason: "File audio kosong." };
  }
  if (file.size > MAX_CUSTOM_AUDIO_BYTES) {
    return { valid: false, reason: "Ukuran file maksimal 15 MB." };
  }
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt =
    lowerName.endsWith(".mp3") ||
    lowerName.endsWith(".ogg") ||
    lowerName.endsWith(".wav") ||
    lowerName.endsWith(".webm");
  const hasAllowedMime = (ALLOWED_AUDIO_MIME_TYPES as readonly string[]).includes(
    file.type.toLowerCase()
  );

  if (!hasAllowedMime && !hasAllowedExt) {
    return {
      valid: false,
      reason: "Format audio harus MP3, OGG, WAV, atau WebM.",
    };
  }
  return { valid: true };
}

export function validateHttpsAudioUrl(rawUrl: string): {
  valid: true;
  normalizedUrl: string;
} | {
  valid: false;
  reason: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: "URL streaming tidak boleh kosong." };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return {
        valid: false,
        reason: "URL streaming wajib menggunakan protokol HTTPS yang aman.",
      };
    }
    return { valid: true, normalizedUrl: parsed.toString() };
  } catch {
    return { valid: false, reason: "Format URL streaming tidak valid." };
  }
}

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB tidak tersedia pada lingkungan ini."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "slot" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Gagal membuka database audio lokal."));
  });
}

export async function saveCustomAudioFile(
  slot: AudioSlot,
  file: File
): Promise<CustomAudioMetadata> {
  const validation = validateCustomAudioFile(file);
  if (!validation.valid) {
    throw new Error(validation.reason);
  }

  const db = await openAudioDb();
  const record: StoredCustomAudio = {
    slot,
    fileName: file.name,
    mimeType: file.type || "audio/mpeg",
    sizeBytes: file.size,
    uploadedAt: new Date().toISOString(),
    blob: file,
  };

  return await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put(record);
    tx.oncomplete = () => {
      db.close();
      resolve({
        slot: record.slot,
        fileName: record.fileName,
        mimeType: record.mimeType,
        sizeBytes: record.sizeBytes,
        uploadedAt: record.uploadedAt,
      });
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Gagal menyimpan file audio ke IndexedDB."));
    };
  });
}

export async function getCustomAudioFile(
  slot: AudioSlot
): Promise<StoredCustomAudio | null> {
  const db = await openAudioDb();
  return await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(slot);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as StoredCustomAudio | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error("Gagal membaca file audio dari IndexedDB."));
    };
  });
}

export async function deleteCustomAudioFile(slot: AudioSlot): Promise<void> {
  const db = await openAudioDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.delete(slot);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Gagal menghapus file audio dari IndexedDB."));
    };
  });
}
