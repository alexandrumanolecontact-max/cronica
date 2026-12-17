import { idbDelete, idbGet, idbGetAll, idbPut, STORE_PHOTOS } from './idb';
import { getSupabaseClient } from './supabaseClient';

export interface StoredPhotoRecord {
  path: string; // e.g. 'memories/mem-abc.jpg'
  blob: Blob;
  mimeType: string;
  sizeBytes: number;
  uploadedToCloud: boolean;
  createdAt: string;
}

const BUCKET_NAME = 'cronica-photos';
const objectUrlCache = new Map<string, string>();

/**
 * Compresses an uploaded image file directly into a binary JPEG Blob (33% smaller than base64!)
 * so state JSON never bloats even after 1,000+ daily photos.
 */
export async function compressImageToBlob(
  file: File,
  maxSize = 960,
  quality = 0.78
): Promise<Blob> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });

  const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.drawImage(img, 0, 0, w, h);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
  );
  return blob || file;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header?.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * Stores a photo blob locally in IndexedDB and returns its canonical lightweight `photoPath`.
 * If the user is signed into Supabase, also uploads asynchronously to `cronica-photos/${userId}/${photoPath}`.
 */
export async function savePhotoBlob(
  folder: 'memories' | 'measurements' | 'portfolio' | 'experiences',
  file: File,
  userId?: string | null
): Promise<string> {
  const blob = await compressImageToBlob(file, 960, 0.78);
  const uniqueId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const photoPath = `${folder}/${uniqueId}.jpg`;

  await putPhotoRecord(photoPath, blob, false);

  if (userId) {
    uploadPhotoToCloud(userId, photoPath, blob).catch(() => {
      // Remains marked uploadedToCloud=false and will be retried automatically on next sync!
    });
  }

  return photoPath;
}

export async function putPhotoRecord(
  photoPath: string,
  blob: Blob,
  uploadedToCloud = false
): Promise<void> {
  const rec: StoredPhotoRecord = {
    path: photoPath,
    blob,
    mimeType: blob.type || 'image/jpeg',
    sizeBytes: blob.size,
    uploadedToCloud,
    createdAt: new Date().toISOString(),
  };
  await idbPut(STORE_PHOTOS, rec);
  const existingUrl = objectUrlCache.get(photoPath);
  if (existingUrl) URL.revokeObjectURL(existingUrl);
  objectUrlCache.set(photoPath, URL.createObjectURL(blob));
}

export async function deletePhotoRecord(photoPath: string, userId?: string | null): Promise<void> {
  const existingUrl = objectUrlCache.get(photoPath);
  if (existingUrl) {
    URL.revokeObjectURL(existingUrl);
    objectUrlCache.delete(photoPath);
  }
  await idbDelete(STORE_PHOTOS, photoPath);
  const sb = getSupabaseClient();
  if (sb && userId) {
    await sb.storage.from(BUCKET_NAME).remove([`${userId}/${photoPath}`]).catch(() => {});
  }
}

export async function uploadPhotoToCloud(
  userId: string,
  photoPath: string,
  blobInput?: Blob
): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const rec = blobInput ? null : await idbGet<StoredPhotoRecord>(STORE_PHOTOS, photoPath);
  const blob = blobInput || rec?.blob;
  if (!blob) return false;

  const storagePath = `${userId}/${photoPath}`;
  const { error } = await sb.storage.from(BUCKET_NAME).upload(storagePath, blob, {
    contentType: blob.type || 'image/jpeg',
    upsert: true,
  });
  if (error) return false;

  await putPhotoRecord(photoPath, blob, true);
  return true;
}

/**
 * Uploads any local IndexedDB photo blobs that haven't reached Supabase Storage yet.
 */
export async function syncPendingPhotosToCloud(userId: string): Promise<number> {
  const all = await idbGetAll<StoredPhotoRecord>(STORE_PHOTOS);
  let uploaded = 0;
  for (const rec of all) {
    if (!rec.uploadedToCloud) {
      const ok = await uploadPhotoToCloud(userId, rec.path, rec.blob);
      if (ok) uploaded++;
    }
  }
  return uploaded;
}

/**
 * Resolves a `photoPath` into a fast displayable Object URL:
 *  1) Instant in-memory cache
 *  2) Local IndexedDB Blob store (100% offline!)
 *  3) On-demand download from private Supabase Storage bucket -> cached locally in IndexedDB
 */
export async function resolvePhotoUrl(
  photoPath: string | undefined,
  userId?: string | null
): Promise<string | null> {
  if (!photoPath) return null;
  const cached = objectUrlCache.get(photoPath);
  if (cached) return cached;

  try {
    const localRec = await idbGet<StoredPhotoRecord>(STORE_PHOTOS, photoPath);
    if (localRec?.blob) {
      const url = URL.createObjectURL(localRec.blob);
      objectUrlCache.set(photoPath, url);
      return url;
    }
  } catch {
    // continue to cloud download if available
  }

  const sb = getSupabaseClient();
  if (sb && userId) {
    try {
      const { data, error } = await sb.storage
        .from(BUCKET_NAME)
        .download(`${userId}/${photoPath}`);
      if (!error && data) {
        await putPhotoRecord(photoPath, data, true);
        return objectUrlCache.get(photoPath) || null;
      }
    } catch {
      // offline
    }
  }
  return null;
}

export async function getPhotoStoreStats(): Promise<{
  count: number;
  totalBytes: number;
  pendingUpload: number;
}> {
  try {
    const all = await idbGetAll<StoredPhotoRecord>(STORE_PHOTOS);
    return {
      count: all.length,
      totalBytes: all.reduce((s, r) => s + (r.sizeBytes || 0), 0),
      pendingUpload: all.filter((r) => !r.uploadedToCloud).length,
    };
  } catch {
    return { count: 0, totalBytes: 0, pendingUpload: 0 };
  }
}
