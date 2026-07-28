import React from 'react';

export function useToast() {
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  return { toastMsg, showToast: setToastMsg };
}
