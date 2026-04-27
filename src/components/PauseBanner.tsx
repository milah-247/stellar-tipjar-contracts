"use client";

import { usePauseStatus } from '@/hooks/usePauseStatus';
import { Alert } from '@/components/Alert';

/**
 * Banner component to display pause status to users
 */
export function PauseBanner() {
  const { state, getPauseMessage } = usePauseStatus();

  if (!state.isPaused) {
    return null;
  }

  const message = getPauseMessage();

  return (
    <div className="fixed top-0 left-0 right-0 z-50">
      <Alert variant="error" className="rounded-none border-x-0 border-t-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <svg
              className="h-6 w-6 flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <div>
              <p className="font-semibold">System Maintenance</p>
              <p className="text-sm">{message}</p>
            </div>
          </div>
        </div>
      </Alert>
    </div>
  );
}
