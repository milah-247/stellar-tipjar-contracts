"use client";

import { useState } from 'react';
import { PauseControls } from '@/components/admin/PauseControls';
import { usePauseStatus } from '@/hooks/usePauseStatus';

export default function AdminPausePage() {
  // In a real app, this would come from authentication
  const [adminUser] = useState('admin@stellar-tipjar.com');
  const { state } = usePauseStatus();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
            Emergency Pause Controls
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Manage system pause status for security and maintenance purposes.
          </p>
        </div>

        <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <div className="flex items-start gap-3">
            <svg
              className="h-6 w-6 text-yellow-600 dark:text-yellow-500 flex-shrink-0 mt-0.5"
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
              <h3 className="font-semibold text-yellow-900 dark:text-yellow-200">
                Warning: Critical System Controls
              </h3>
              <p className="text-sm text-yellow-800 dark:text-yellow-300 mt-1">
                These controls can halt system operations. Use only in emergency situations
                or during scheduled maintenance. All actions are logged and audited.
              </p>
            </div>
          </div>
        </div>

        <PauseControls
          adminUser={adminUser}
          onPauseChange={() => {
            console.log('Pause state changed:', state);
          }}
        />

        <div className="mt-8 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg">
          <h3 className="font-semibold mb-2">Usage Guidelines:</h3>
          <ul className="list-disc list-inside space-y-1 text-sm text-gray-600 dark:text-gray-400">
            <li>Always provide a clear reason for pausing operations</li>
            <li>Set an estimated resume time when possible</li>
            <li>Use partial pauses to minimize user impact</li>
            <li>Communicate with users about the pause status</li>
            <li>Monitor system logs during pause periods</li>
            <li>Test unpause in staging before production</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
