import { Image } from 'expo-image';
import { createVideoPlayer, setVideoCacheSizeAsync } from 'expo-video';
import { Platform } from 'react-native';

import type { Reel } from '@/features/reels/domain/reelsTypes';
import { kv } from '@/services/storage/mmkv';

export type ReelFeedTab = 'Reels' | 'Friends';

const CACHE_KEY_PREFIX = 'reels:cache:v1:';
const WATCHED_KEY = 'reels:watched:v1';
const MAX_CACHED_REELS = 30;
const MAX_WATCHED_IDS = 200;
const VIDEO_CACHE_BYTES = 250 * 1024 * 1024; // 250 MB native LRU disk cache

let cacheInitialized = false;
const prefetchedVideoUrls = new Set<string>();
const prefetchedThumbUrls = new Set<string>();

/**
 * Configures expo-video's native LRU disk cache size once per session.
 */
export function initReelVideoCache(): void {
  if (cacheInitialized || Platform.OS === 'web') return;
  cacheInitialized = true;
  void setVideoCacheSizeAsync(VIDEO_CACHE_BYTES).catch(() => {
    // Non-fatal if platform does not support custom cache sizing.
  });
}

function readWatchedList(): string[] {
  const raw = kv.getString(WATCHED_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

export function getWatchedReelIds(): Set<string> {
  return new Set(readWatchedList());
}

/**
 * Marks a reel as watched so future sessions prioritize unwatched cached reels first.
 */
export function markReelWatched(reelId: string): void {
  if (!reelId) return;
  const current = readWatchedList();
  const filtered = current.filter((id) => id !== reelId);
  filtered.unshift(reelId);
  if (filtered.length > MAX_WATCHED_IDS) {
    filtered.length = MAX_WATCHED_IDS;
  }
  kv.set(WATCHED_KEY, JSON.stringify(filtered));
}

function cacheKey(tab: ReelFeedTab): string {
  return `${CACHE_KEY_PREFIX}${tab}`;
}

function isValidCachedReel(entry: unknown): entry is Reel {
  if (!entry || typeof entry !== 'object') return false;
  const r = entry as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.caption === 'string' &&
    typeof r.author === 'object' &&
    r.author !== null &&
    typeof r.trade === 'object' &&
    r.trade !== null
  );
}

/**
 * Reads cached reels synchronously from MMKV, ordering unwatched reels first
 * so the user immediately watches videos they haven't seen while fresh ones load.
 */
export function getCachedReels(tab: ReelFeedTab): Reel[] {
  const raw = kv.getString(cacheKey(tab));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter(isValidCachedReel);
    const watched = getWatchedReelIds();
    const unwatched: Reel[] = [];
    const seen: Reel[] = [];
    for (const reel of valid) {
      if (watched.has(reel.id)) {
        seen.push(reel);
      } else {
        unwatched.push(reel);
      }
    }
    return [...unwatched, ...seen];
  } catch {
    return [];
  }
}

/**
 * Persists loaded reels into MMKV (deduped by id, bounded to MAX_CACHED_REELS).
 */
export function saveCachedReels(tab: ReelFeedTab, reels: Reel[]): void {
  const existing = getCachedReels(tab);
  const byId = new Map<string, Reel>();
  for (const reel of reels) {
    byId.set(reel.id, reel);
  }
  for (const reel of existing) {
    if (!byId.has(reel.id)) {
      byId.set(reel.id, reel);
    }
  }
  const merged = Array.from(byId.values()).slice(0, MAX_CACHED_REELS);
  try {
    kv.set(cacheKey(tab), JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors gracefully.
  }
}

/**
 * Merges newly fetched reels into an already-visible cached feed without interrupting
 * the video the user is currently watching.
 */
export function mergeFreshReels(
  currentFeed: Reel[],
  freshReels: Reel[],
  activeReelId: string | null,
  isManualRefresh: boolean,
): Reel[] {
  const watched = getWatchedReelIds();

  // Order fresh reels with unwatched first
  const freshUnwatched: Reel[] = [];
  const freshWatched: Reel[] = [];
  for (const reel of freshReels) {
    if (watched.has(reel.id)) {
      freshWatched.push(reel);
    } else {
      freshUnwatched.push(reel);
    }
  }
  const orderedFresh = [...freshUnwatched, ...freshWatched];

  if (isManualRefresh || currentFeed.length === 0) {
    return orderedFresh;
  }

  // Keep everything up to and including the currently playing reel so scroll & playback never jump.
  const activeIdx = activeReelId
    ? currentFeed.findIndex((r) => r.id === activeReelId)
    : 0;
  const keepCount = activeIdx >= 0 ? activeIdx + 1 : 1;
  const freshById = new Map(freshReels.map((r) => [r.id, r]));

  // Refresh metadata (likes, comments, following) on kept items without changing their order/id.
  const head = currentFeed.slice(0, keepCount).map((item) => freshById.get(item.id) ?? item);
  const headIds = new Set(head.map((item) => item.id));

  // Append all new/remaining fresh reels right after the active reel, then any remaining cached unwatched reels.
  const tail: Reel[] = [];
  const addedIds = new Set(headIds);

  for (const reel of orderedFresh) {
    if (!addedIds.has(reel.id)) {
      tail.push(reel);
      addedIds.add(reel.id);
    }
  }

  for (const reel of currentFeed.slice(keepCount)) {
    if (!addedIds.has(reel.id) && !watched.has(reel.id)) {
      tail.push(reel);
      addedIds.add(reel.id);
    }
  }

  return [...head, ...tail];
}

/**
 * Warms expo-video's native disk cache for upcoming unwatched videos and expo-image's
 * cache for thumbnails so swiping or reopening the app starts playback instantly.
 */
export function prefetchUpcomingReels(reels: Reel[], activeIndex: number): void {
  const start = Math.max(0, activeIndex + 1);
  const thumbWindow = reels.slice(start, start + 4);
  const videoWindow = reels.slice(start, start + 2);

  for (const reel of thumbWindow) {
    const uri =
      typeof reel.image === 'object' && reel.image !== null && 'uri' in reel.image
        ? (reel.image as { uri?: string }).uri
        : undefined;
    if (uri && uri.startsWith('http') && !prefetchedThumbUrls.has(uri)) {
      prefetchedThumbUrls.add(uri);
      void Image.prefetch(uri).catch(() => {});
    }
  }

  if (Platform.OS === 'web') return;

  for (const reel of videoWindow) {
    const url = reel.videoUrl;
    if (!url || !url.startsWith('http') || prefetchedVideoUrls.has(url)) continue;
    prefetchedVideoUrls.add(url);

    try {
      const prefetcher = createVideoPlayer({ uri: url, useCaching: true });
      prefetcher.muted = true;
      prefetcher.loop = false;

      let released = false;
      const cleanup = () => {
        if (released) return;
        released = true;
        clearTimeout(timer);
        sub.remove();
        try {
          prefetcher.release();
        } catch {
          // Already released.
        }
      };

      const sub = prefetcher.addListener('statusChange', ({ status }) => {
        if (status === 'readyToPlay' || status === 'error') {
          cleanup();
        }
      });

      const timer = setTimeout(cleanup, 12_000);
    } catch {
      // Ignore native prefetch errors; player will stream normally when opened.
    }
  }
}
