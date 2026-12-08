import type { CommentReply, ReelComment } from '@/features/reels/domain/commentTypes';
import { apiRequest, getAuthToken, signInWithSolanaWallet } from '@/services/api/client';
import { AvatarImages } from '@/shared/data/images';

export type BackendComment = {
  id: string;
  videoId: string;
  parentId: string | null;
  body: string;
  likeCount: number;
  replyCount: number;
  liked?: boolean;
  createdAt: string;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
    walletAddress: string;
  };
};

async function ensureAuthToken(walletAddress: string): Promise<string> {
  const existing = getAuthToken();
  if (existing) return existing;
  if (!walletAddress) {
    throw new Error('Wallet is not ready yet.');
  }
  return signInWithSolanaWallet(walletAddress);
}

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;
  return `${Math.floor(diffSec / 86400)}d`;
}

export function mapBackendComment(
  c: BackendComment,
  creatorHandle?: string,
): ReelComment {
  return {
    id: c.id,
    user: {
      name: c.author.displayName || c.author.username,
      handle: c.author.username,
      avatar: c.author.avatarUrl ? { uri: c.author.avatarUrl } : AvatarImages.you,
      isCreator: Boolean(creatorHandle && c.author.username === creatorHandle),
    },
    text: c.body,
    time: formatRelativeTime(c.createdAt),
    likes: c.likeCount,
    liked: Boolean(c.liked),
    replies: [],
  };
}

export function mapBackendReply(
  c: BackendComment,
  creatorHandle?: string,
): CommentReply {
  return {
    id: c.id,
    user: {
      name: c.author.displayName || c.author.username,
      handle: c.author.username,
      avatar: c.author.avatarUrl ? { uri: c.author.avatarUrl } : AvatarImages.you,
      isCreator: Boolean(creatorHandle && c.author.username === creatorHandle),
    },
    text: c.body,
    time: formatRelativeTime(c.createdAt),
    likes: c.likeCount,
    liked: Boolean(c.liked),
  };
}

export async function likeVideoApi(
  videoId: string,
  walletAddress: string,
): Promise<{ liked: boolean; likeCount: number }> {
  const token = await ensureAuthToken(walletAddress);
  return apiRequest<{ liked: boolean; likeCount: number }>(
    `/videos/${encodeURIComponent(videoId)}/like`,
    { method: 'POST', token },
  );
}

export async function unlikeVideoApi(
  videoId: string,
  walletAddress: string,
): Promise<{ liked: boolean; likeCount: number }> {
  const token = await ensureAuthToken(walletAddress);
  return apiRequest<{ liked: boolean; likeCount: number }>(
    `/videos/${encodeURIComponent(videoId)}/like`,
    { method: 'DELETE', token },
  );
}

export async function followCreatorApi(
  username: string,
  walletAddress: string,
): Promise<{ following: boolean }> {
  const token = await ensureAuthToken(walletAddress);
  return apiRequest<{ following: boolean }>(
    `/creators/${encodeURIComponent(username)}/follow`,
    { method: 'POST', token },
  );
}

export async function unfollowCreatorApi(
  username: string,
  walletAddress: string,
): Promise<{ following: boolean }> {
  const token = await ensureAuthToken(walletAddress);
  return apiRequest<{ following: boolean }>(
    `/creators/${encodeURIComponent(username)}/follow`,
    { method: 'DELETE', token },
  );
}

export async function fetchVideoCommentsApi(
  videoId: string,
  creatorHandle?: string,
): Promise<ReelComment[]> {
  const res = await apiRequest<{ items?: BackendComment[] }>(
    `/videos/${encodeURIComponent(videoId)}/comments?limit=50`,
  );
  const items = Array.isArray(res.items) ? res.items : [];
  return items.map((item) => mapBackendComment(item, creatorHandle));
}

export async function fetchCommentRepliesApi(
  commentId: string,
  creatorHandle?: string,
): Promise<CommentReply[]> {
  const res = await apiRequest<{ items?: BackendComment[] }>(
    `/comments/${encodeURIComponent(commentId)}/replies?limit=50`,
  );
  const items = Array.isArray(res.items) ? res.items : [];
  return items.map((item) => mapBackendReply(item, creatorHandle));
}

export async function postCommentApi(input: {
  videoId: string;
  body: string;
  parentId?: string;
  walletAddress: string;
}): Promise<BackendComment> {
  const token = await ensureAuthToken(input.walletAddress);
  const res = await apiRequest<{ comment: BackendComment }>(
    `/videos/${encodeURIComponent(input.videoId)}/comments`,
    {
      method: 'POST',
      token,
      body: {
        body: input.body,
        ...(input.parentId ? { parentId: input.parentId } : {}),
      },
    },
  );
  return res.comment;
}

export async function deleteCommentApi(
  commentId: string,
  walletAddress: string,
): Promise<void> {
  const token = await ensureAuthToken(walletAddress);
  await apiRequest<{ deleted: boolean }>(
    `/comments/${encodeURIComponent(commentId)}`,
    { method: 'DELETE', token },
  );
}

export async function likeCommentApi(
  commentId: string,
  walletAddress: string,
): Promise<{ liked: boolean; likeCount: number }> {
  const token = await ensureAuthToken(walletAddress);
  return apiRequest<{ liked: boolean; likeCount: number }>(
    `/comments/${encodeURIComponent(commentId)}/like`,
    { method: 'POST', token },
  );
}

export async function unlikeCommentApi(
  commentId: string,
  walletAddress: string,
): Promise<{ liked: boolean; likeCount: number }> {
  const token = await ensureAuthToken(walletAddress);
  return apiRequest<{ liked: boolean; likeCount: number }>(
    `/comments/${encodeURIComponent(commentId)}/like`,
    { method: 'DELETE', token },
  );
}
