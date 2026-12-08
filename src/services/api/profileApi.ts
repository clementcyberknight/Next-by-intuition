import { apiRequest, getAuthToken, signInWithSolanaWallet } from '@/services/api/client';

export type BackendProfile = {
  id: string;
  walletAddress: string;
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  onboardingCompleted: boolean;
  followerCount: number;
  followingCount: number;
  isFollowing?: boolean;
};

export type BackendProfileVideo = {
  video: {
    id: string;
    caption: string;
    videoUrl: string;
    thumbnailUrl: string | null;
    viewCount: number;
    likeCount: number;
  };
};

export type BackendUserView = {
  user: BackendProfile;
  stats?: {
    videoCount?: number;
  };
  videos?: {
    items?: BackendProfileVideo[];
  };
};

async function ensureToken(walletAddress: string): Promise<string> {
  const existing = getAuthToken();
  if (existing) return existing;
  if (!walletAddress) throw new Error('Wallet not ready.');
  return signInWithSolanaWallet(walletAddress);
}

export async function fetchMyProfile(walletAddress: string): Promise<BackendProfile> {
  const token = await ensureToken(walletAddress);
  const res = await apiRequest<{ profile: BackendProfile }>('/me', { token });
  return res.profile;
}

export async function updateMyProfile(
  walletAddress: string,
  updates: {
    username?: string;
    displayName?: string;
    bio?: string | null;
    avatarUrl?: string | null;
  },
): Promise<BackendProfile> {
  const token = await ensureToken(walletAddress);
  const res = await apiRequest<{ profile: BackendProfile }>('/me', {
    method: 'PATCH',
    token,
    body: updates,
  });
  return res.profile;
}

/**
 * Uploads a profile picture straight to Cloudflare R2 (never through the API
 * server) and returns the public CDN URL to store as `avatarUrl`.
 */
export async function uploadAvatar(input: {
  walletAddress: string;
  uri: string;
  contentType: string;
}): Promise<string> {
  const token = await ensureToken(input.walletAddress);
  const presigned = await apiRequest<{
    key: string;
    uploadUrl: string;
    contentType: string;
    publicUrl: string;
  }>('/uploads/presign', {
    method: 'POST',
    token,
    body: { kind: 'avatar', contentType: input.contentType },
  });

  const fileResponse = await fetch(input.uri);
  const blob = await fileResponse.blob();
  const putResponse = await fetch(presigned.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': presigned.contentType },
    body: blob,
  });
  if (!putResponse.ok) {
    throw new Error(`Avatar upload failed (${putResponse.status}).`);
  }

  return presigned.publicUrl;
}

/** Fast server-side check used by the first-run username field. */
export async function checkUsernameAvailability(
  username: string,
): Promise<{ available: boolean; valid: boolean }> {
  const value = encodeURIComponent(username.trim().replace(/^@/, '').toLowerCase());
  return apiRequest<{ available: boolean; valid: boolean }>(
    `/usernames/${value}/available`,
    { token: null },
  );
}

/** Claims the first-run username and marks onboarding complete on the backend. */
export async function completeUsernameOnboarding(
  walletAddress: string,
  username: string,
): Promise<BackendProfile> {
  const token = await ensureToken(walletAddress);
  const res = await apiRequest<{ profile: BackendProfile }>('/me/onboarding', {
    method: 'POST',
    token,
    body: { username: username.trim().replace(/^@/, '').toLowerCase() },
  });
  return res.profile;
}

export async function fetchUserProfileByHandle(
  username: string,
): Promise<BackendUserView> {
  return apiRequest<BackendUserView>(
    `/users/${encodeURIComponent(username.replace(/^@/, ''))}`,
  );
}

export async function fetchUserFollowers(username: string): Promise<BackendProfile[]> {
  const res = await apiRequest<{ items?: BackendProfile[] }>(
    `/users/${encodeURIComponent(username.replace(/^@/, ''))}/followers`,
  );
  return Array.isArray(res.items) ? res.items : [];
}

export async function fetchUserFollowing(username: string): Promise<BackendProfile[]> {
  const res = await apiRequest<{ items?: BackendProfile[] }>(
    `/users/${encodeURIComponent(username.replace(/^@/, ''))}/following`,
  );
  return Array.isArray(res.items) ? res.items : [];
}

export async function fetchCreatorVideos(creatorId: string): Promise<BackendProfileVideo[]> {
  const res = await apiRequest<{ items?: BackendProfileVideo[] }>(
    `/feed?creatorId=${encodeURIComponent(creatorId)}&limit=30`,
  );
  return Array.isArray(res.items) ? res.items : [];
}
