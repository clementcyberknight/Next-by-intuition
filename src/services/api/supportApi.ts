import { apiRequest, getAuthToken, signInWithSolanaWallet } from '@/services/api/client';

export type SupportRequestKind = 'support' | 'feature';

export type SupportRequestInput = {
  walletAddress: string;
  kind: SupportRequestKind;
  message: string;
  email?: string;
};

/** Persists a support or feature request against the signed-in profile. */
export async function submitSupportRequest(input: SupportRequestInput): Promise<void> {
  let token = getAuthToken();
  if (!token) {
    token = await signInWithSolanaWallet(input.walletAddress);
  }

  await apiRequest('/support', {
    method: 'POST',
    token,
    body: {
      kind: input.kind,
      message: input.message.trim(),
      email: input.email?.trim() || undefined,
    },
  });
}
