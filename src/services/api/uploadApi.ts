import type { Market } from '@/features/predict/domain/types';
import { addUploadedReelLocal } from '@/features/reels/services/reelLibrary';
import { apiRequest, getAuthToken, signInWithSolanaWallet } from '@/services/api/client';
import {
  mapJupiterEventToMarket,
  type BackendJupiterEvent,
} from '@/services/api/jupiterApi';

export type ReelTopic = 'crypto' | 'tech' | 'politics' | 'celebrity' | 'other';

export type UploadStage = 'authenticating' | 'presigning' | 'uploading' | 'publishing';

export type MediaJobSummary = {
  id: string;
  status: 'queued' | 'processing' | 'ready' | 'failed';
  videoId?: string | null;
};

export async function searchJupiterMarkets(query: string): Promise<Market[]> {
  const trimmed = query.trim();
  const path = trimmed
    ? `/jupiter/prediction/search?q=${encodeURIComponent(trimmed)}`
    : '/jupiter/prediction/events?filter=trending&limit=25';
  const res = await apiRequest<{ events: BackendJupiterEvent[] }>(path, { token: null });
  return res.events
    .map(mapJupiterEventToMarket)
    .filter((m): m is Market => m !== null);
}

export async function uploadAndPublishReel(input: {
  walletAddress: string;
  videoUri: string;
  caption: string;
  topic: ReelTopic;
  hashtags: string[];
  durationSec?: number;
  linkedMarket?: Market | null;
  onStage?: (stage: UploadStage) => void;
}): Promise<MediaJobSummary> {
  let token = getAuthToken();
  if (!token) {
    input.onStage?.('authenticating');
    token = await signInWithSolanaWallet(input.walletAddress);
  }

  input.onStage?.('presigning');
  const presigned = await apiRequest<{
    key: string;
    uploadUrl: string;
    publicUrl?: string;
    contentType: string;
  }>('/uploads/presign', {
    method: 'POST',
    token,
    body: {
      kind: 'video',
      contentType: 'video/mp4',
    },
  });

  input.onStage?.('uploading');
  const fileResponse = await fetch(input.videoUri);
  const blob = await fileResponse.blob();

  const putResponse = await fetch(presigned.uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': presigned.contentType,
    },
    body: blob,
  });

  if (!putResponse.ok) {
    throw new Error(`Upload failed (${putResponse.status}).`);
  }

  input.onStage?.('publishing');
  const closesAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
  const durationSec = input.durationSec
    ? Math.max(1, Math.min(600, Math.round(input.durationSec)))
    : undefined;
  const marketPayload = input.linkedMarket
    ? {
        question:
          input.linkedMarket.title.length >= 8
            ? input.linkedMarket.title.slice(0, 280)
            : `${input.linkedMarket.title} prediction`,
        closesAt,
        jupiterMarketId: input.linkedMarket.id,
      }
    : undefined;

  // If the server gave us a direct public CDN URL, publish immediately via POST /videos
  // so the reel appears in the feed and Profile -> Videos right away.
  if (presigned.publicUrl) {
    const published = await apiRequest<{ reel?: { id?: string } }>('/videos', {
      method: 'POST',
      token,
      body: {
        caption: input.caption.trim(),
        topic: input.topic,
        hashtags: input.hashtags,
        videoUrl: presigned.publicUrl,
        durationSec,
        r2Key: presigned.key,
        market: marketPayload,
      },
    });
    const videoId = published.reel?.id ?? presigned.key;
    addUploadedReelLocal({
      id: videoId,
      caption: input.caption.trim(),
      thumbnailUrl: null,
      videoUrl: presigned.publicUrl,
      views: 0,
      createdAt: Date.now(),
    });
    return {
      id: videoId,
      status: 'ready',
      videoId,
    };
  }

  const completed = await apiRequest<{ job: MediaJobSummary }>('/uploads/complete', {
    method: 'POST',
    token,
    body: {
      rawKey: presigned.key,
      caption: input.caption.trim(),
      topic: input.topic,
      hashtags: input.hashtags,
      durationSec,
      market: marketPayload,
    },
  });

  addUploadedReelLocal({
    id: completed.job.videoId ?? completed.job.id,
    caption: input.caption.trim(),
    thumbnailUrl: null,
    videoUrl: input.videoUri,
    views: 0,
    createdAt: Date.now(),
  });

  return completed.job;
}
