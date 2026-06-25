// src/app/hooks/useStudySession.ts
import { useEffect, useRef } from 'react';
import { useAnalyticsStore } from '../../store/analyticsStore';
import type { LogActivityPayload } from '../../types/analytics';

const HEARTBEAT_INTERVAL_MS = 30_000;


export function useStudySession() {
  const { startSession, sendHeartbeat, endSession } = useAnalyticsStore();
  const sessionIdRef = useRef<number | null>(null);
  const intervalRef  = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let cancelled = false;

    const begin = async () => {
      const session = await startSession();
      if (!session || cancelled) return;
      sessionIdRef.current = session.id;
      intervalRef.current  = setInterval(() => {
        if (sessionIdRef.current) sendHeartbeat(sessionIdRef.current);
      }, HEARTBEAT_INTERVAL_MS);
    };

    begin();

    return () => {
      cancelled = true;
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (sessionIdRef.current) endSession(sessionIdRef.current);
    };
  }, []);
}

export function logActivity(payload: LogActivityPayload) {
  useAnalyticsStore.getState().logActivity(payload);
}