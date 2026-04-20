import { useEffect, useRef } from 'react';
import { logHistoryAction } from '@/services/history.service';

/** Records a VIEW history event once per loaded project on the dashboard (URL-driven). */
export function useHistoryViewLog(projectId: string | undefined) {
  const loggedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    if (loggedRef.current === projectId) return;
    loggedRef.current = projectId;
    void logHistoryAction({ actionType: 'VIEW', projectId });
  }, [projectId]);
}
