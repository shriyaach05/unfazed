import { useCallback, useEffect, useState } from 'react';
import { apiGet } from '../api/api';

export default function useEntitlement() {
  const [data, setData] = useState(null);

  const refresh = useCallback(() => apiGet('/subscription/me').then(setData).catch(() => {}), []);
  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    loading: !data,
    can: (key) => data?.features?.[key]?.allowed ?? true, // while loading, don't flash locks; the server still enforces
    feature: (key) => data?.features?.[key],
    // payload for the upgrade modal
    blocked: (key) => ({
      message: data?.features?.[key]?.message,
      upgradeTo: data?.features?.[key]?.upgradeTo,
      currentPlan: data?.tier?.name,
    }),
    refresh,
  };
}