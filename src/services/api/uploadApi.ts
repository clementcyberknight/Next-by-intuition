import type { Market } from '@/features/predict/domain/types';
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
    throw new Error(`Direct R2 upload failed (${putResponse.status}).`);
  }

  input.onStage?.('publishing');
  const closesAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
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

  const completed = await apiRequest<{ job: MediaJobSummary }>('/uploads/complete', {
    method: 'POST',
    token,
    body: {
      rawKey: presigned.key,
      caption: input.caption.trim(),
      topic: input.topic,
      hashtags: input.hashtags,
      durationSec: input.durationSec ? Math.max(1, Math.min(600, Math.round(input.durationSec))) : undefined,
      market: marketPayload,
    },
  });

  return completed.job;
}
