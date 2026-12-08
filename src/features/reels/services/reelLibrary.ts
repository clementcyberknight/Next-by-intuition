import type { Reel } from '@/features/reels/domain/reelsTypes';
import { kv } from '@/services/storage/mmkv';

export type StoredReelTile = {
  id: string;
  caption: string;
  thumbnailUrl: string | null;
  videoUrl: string | null;
  views: number;
  createdAt: number;
};

const LIKED_KEY = 'reels:library:liked:v1';
const SAVED_KEY = 'reels:library:saved:v1';
const UPLOADED_KEY = 'reels:library:uploaded:v1';
const MAX_ITEMS = 60;

function readList(key: string): StoredReelTile[] {
  const raw = kv.getString(key);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredReelTile =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as StoredReelTile).id === 'string',
    );
  } catch {
    return [];
  }
}

function writeList(key: string, items: StoredReelTile[]): void {
  try {
    kv.set(key, JSON.stringify(items.slice(0, MAX_ITEMS)));
  } catch {
    // Ignore storage errors gracefully.
  }
}

function extractThumbUrl(reel: Reel): string | null {
  const uri =
    typeof reel.image === 'object' && reel.image !== null && 'uri' in reel.image
      ? (reel.image as { uri?: string }).uri
      : undefined;
  if (!uri || uri.endsWith('.mp4') || uri.endsWith('.mov')) return null;
  return uri;
}

export function reelToStoredTile(reel: Reel): StoredReelTile {
  return {
    id: reel.id,
    caption: reel.caption,
    thumbnailUrl: extractThumbUrl(reel),
    videoUrl: reel.videoUrl ?? null,
    views: reel.likes,
    createdAt: Date.now(),
  };
}

export function getSavedReels(): StoredReelTile[] {
  return readList(SAVED_KEY);
}

export function isReelSaved(reelId: string): boolean {
  return readList(SAVED_KEY).some((item) => item.id === reelId);
}

export function toggleReelSaved(reel: Reel): boolean {
  const list = readList(SAVED_KEY);
  const exists = list.some((item) => item.id === reel.id);
  if (exists) {
    writeList(
      SAVED_KEY,
      list.filter((item) => item.id !== reel.id),
    );
    return false;
  }
  writeList(SAVED_KEY, [reelToStoredTile(reel), ...list]);
  return true;
}

export function getLikedReelsLocal(): StoredReelTile[] {
  return readList(LIKED_KEY);
}

export function isReelLikedLocal(reelId: string): boolean {
  return readList(LIKED_KEY).some((item) => item.id === reelId);
}

export function setReelLikedLocal(reel: Reel, liked: boolean): void {
  const list = readList(LIKED_KEY).filter((item) => item.id !== reel.id);
  if (liked) {
    list.unshift(reelToStoredTile(reel));
  }
  writeList(LIKED_KEY, list);
}

export function getUploadedReelsLocal(): StoredReelTile[] {
  return readList(UPLOADED_KEY);
}

export function addUploadedReelLocal(tile: StoredReelTile): void {
  const list = readList(UPLOADED_KEY).filter((item) => item.id !== tile.id);
  list.unshift(tile);
  writeList(UPLOADED_KEY, list);
}
