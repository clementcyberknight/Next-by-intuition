export function formatUsd(value: number, options?: { decimals?: number; compact?: boolean }) {
  const decimals = options?.decimals ?? 2;

  if (options?.compact) {
    if (Math.abs(value) >= 1_000_000) {
      return `$${(value / 1_000_000).toFixed(2).replace(/\.00$/, '')}M`;
    }
    if (Math.abs(value) >= 1_000) {
      return `$${(value / 1_000).toFixed(2).replace(/\.00$/, '')}K`;
    }
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatNumber(value: number, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat('en-US', options).format(value);
}

export function formatCompact(value: number) {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatPercent(value: number, options?: { sign?: boolean; decimals?: number }) {
  const decimals = options?.decimals ?? 1;
  const sign = options?.sign && value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

export function formatMarketCap(value: number) {
  if (!Number.isFinite(value) || value <= 0) return '$0';
  return `$${formatCompact(value)}`;
}

export function shortAddress(address: string, visible = 4) {
  if (!address) return '';
  if (address.length <= visible * 2 + 3) return address;
  return `${address.slice(0, visible)}…${address.slice(-visible)}`;
}

export function timeAgo(minutes: number) {
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${Math.floor(minutes)}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}
