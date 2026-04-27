"use client";

import { useState, useEffect } from 'react';
import { pauseManager, PauseState, PauseScope, PauseEvent } from '@/lib/pause/PauseManager';

export interface UsePauseStatusReturn {
  state: PauseState;
  isPaused: (scope?: PauseScope) => boolean;
  canPerformOperation: (scope: PauseScope) => boolean;
  getPauseMessage: () => string | null;
  refresh: () => void;
}

/**
 * Hook to access pause status and check if operations are allowed
 */
export function usePauseStatus(): UsePauseStatusReturn {
  const [state, setState] = useState<PauseState>(pauseManager.getState());

  useEffect(() => {
    // Subscribe to pause events
    const unsubscribe = pauseManager.subscribe((event: PauseEvent) => {
      setState(pauseManager.getState());
    });

    // Initial state sync
    setState(pauseManager.getState());

    return unsubscribe;
  }, []);

  const refresh = () => {
    setState(pauseManager.getState());
  };

  return {
    state,
    isPaused: (scope?: PauseScope) => pauseManager.isPaused(scope),
    canPerformOperation: (scope: PauseScope) => pauseManager.canPerformOperation(scope),
    getPauseMessage: () => pauseManager.getPauseMessage(),
    refresh,
  };
}
