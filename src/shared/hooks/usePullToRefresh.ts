import { useCallback, useState } from 'react';

import { selectionFeedback } from '@/shared/utils/feedback';

const MIN_REFRESH_MS = 650;

/**
 * Shared pull-to-refresh state with haptic feedback and a minimum spin duration
 * so fast local/cached refreshes still feel smooth and responsive.
 */
export function usePullToRefresh(onRefresh?: () => Promise<void> | void) {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    selectionFeedback();
    setRefreshing(true);
    const start = Date.now();
    try {
      await onRefresh?.();
    } finally {
      const elapsed = Date.now() - start;
      if (elapsed < MIN_REFRESH_MS) {
        await new Promise((resolve) => setTimeout(resolve, MIN_REFRESH_MS - elapsed));
      }
      setRefreshing(false);
    }
  }, [onRefresh]);

  return { refreshing, onRefresh: handleRefresh };
}
