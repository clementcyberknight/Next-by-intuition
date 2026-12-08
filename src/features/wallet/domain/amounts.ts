/** Currency formatting used by the send/receive/swap surfaces. */
export function formatDollar(usd: number): string {
  if (!Number.isFinite(usd) || usd <= 0) return '$0.00';
  if (usd < 0.01) return `$${usd.toFixed(4)}`;
  return `$${usd.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function trimTrailingZeros(value: string): string {
  return value.includes('.') ? value.replace(/0+$/, '').replace(/\.$/, '') : value;
}

export function formatTokenAmount(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '0';
  if (amount < 0.0001) return amount.toFixed(6);
  if (amount < 1) return trimTrailingZeros(amount.toFixed(4));
  if (amount < 1000) return trimTrailingZeros(amount.toFixed(2));
  return amount.toLocaleString('en-US', {
    maximumFractionDigits: 2,
  });
}
