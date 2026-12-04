import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

import { EMPTY_ENGAGEMENT, parseEngagement, recordStrike, type EngagementState, type StrikeOutcome } from '../lib/engagement';

const KEY = 'blast-radius:engagement';

/**
 * Counts finished strikes (on this device only) to decide when to ask for a
 * rating and when to show the first-strike upgrade nudge. Nothing leaves the device.
 */
export function useEngagement() {
  const state = useRef<EngagementState | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        state.current = parseEngagement(raw);
      })
      .catch(() => {
        state.current = EMPTY_ENGAGEMENT;
      })
      .finally(() => setLoaded(true));
  }, []);

  /** Count a finished strike. Returns null until the saved state has loaded. */
  const strikeFinished = useCallback((isPro: boolean): StrikeOutcome | null => {
    if (!state.current) return null;
    const outcome = recordStrike(state.current, isPro);
    state.current = outcome.next;
    AsyncStorage.setItem(KEY, JSON.stringify(outcome.next)).catch(() => {});
    return outcome;
  }, []);

  return { loaded, strikeFinished };
}
