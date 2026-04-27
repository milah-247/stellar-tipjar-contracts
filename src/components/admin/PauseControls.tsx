"use client";

import { useState } from 'react';
import { pauseManager, PauseScope } from '@/lib/pause/PauseManager';
import { usePauseStatus } from '@/hooks/usePauseStatus';
import { Button } from '@/components/Button';
import { Card, CardHeader, CardBody, CardFooter } from '@/components/Card';
import { Badge } from '@/components/Badge';

interface PauseControlsProps {
  adminUser: string;
  onPauseChange?: () => void;
}

const SCOPE_LABELS: Record<PauseScope, string> = {
  all: 'All Operations',
  tips: 'Tip Transactions',
  withdrawals: 'Withdrawals',
  auth: 'Authentication',
  api: 'API Calls',
  payments: 'Payment Processing',
};

const SCOPE_DESCRIPTIONS: Record<PauseScope, string> = {
  all: 'Completely halt all system operations',
  tips: 'Prevent users from sending tips',
  withdrawals: 'Block all withdrawal requests',
  auth: 'Disable user authentication',
  api: 'Stop all API requests',
  payments: 'Halt payment processing',
};

export function PauseControls({ adminUser, onPauseChange }: PauseControlsProps) {
  const { state, isPaused, refresh } = usePauseStatus();
  const [reason, setReason] = useState('');
  const [selectedScopes, setSelectedScopes] = useState<PauseScope[]>([]);
  const [estimatedResume, setEstimatedResume] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [actionType, setActionType] = useState<'pause' | 'unpause'>('pause');

  const allScopes: PauseScope[] = ['all', 'tips', 'withdrawals', 'auth', 'api', 'payments'];

  const handlePauseAll = () => {
    setActionType('pause');
    setSelectedScopes(['all']);
    setShowConfirm(true);
  };

  const handlePartialPause = () => {
    if (selectedScopes.length === 0) {
      alert('Please select at least one scope to pause');
      return;
    }
    setActionType('pause');
    setShowConfirm(true);
  };

  const handleUnpauseAll = () => {
    setActionType('unpause');
    setSelectedScopes(['all']);
    setShowConfirm(true);
  };

  const handlePartialUnpause = () => {
    if (selectedScopes.length === 0) {
      alert('Please select at least one scope to unpause');
      return;
    }
    setActionType('unpause');
    setShowConfirm(true);
  };

  const confirmAction = () => {
    if (actionType === 'pause') {
      if (selectedScopes.includes('all')) {
        const resumeDate = estimatedResume ? new Date(estimatedResume) : undefined;
        pauseManager.pauseAll(adminUser, reason || 'Emergency pause', resumeDate);
      } else {
        pauseManager.pause(selectedScopes, adminUser, reason || 'Partial pause');
      }
    } else {
      if (selectedScopes.includes('all')) {
        pauseManager.unpauseAll(adminUser);
      } else {
        pauseManager.unpause(selectedScopes, adminUser);
      }
    }

    setShowConfirm(false);
    setReason('');
    setSelectedScopes([]);
    setEstimatedResume('');
    refresh();
    onPauseChange?.();
  };

  const toggleScope = (scope: PauseScope) => {
    if (scope === 'all') {
      setSelectedScopes(selectedScopes.includes('all') ? [] : ['all']);
    } else {
      setSelectedScopes(prev =>
        prev.includes(scope)
          ? prev.filter(s => s !== scope && s !== 'all')
          : [...prev.filter(s => s !== 'all'), scope]
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Current Status */}
      <Card variant="elevated">
        <CardHeader title="System Pause Status" bordered />
        <CardBody>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Overall Status:</span>
              <Badge color={state.isPaused ? 'error' : 'success'} size="lg">
                {state.isPaused ? 'PAUSED' : 'ACTIVE'}
              </Badge>
            </div>

            {state.isPaused && (
              <>
                <div className="border-t border-gray-200 dark:border-gray-700 pt-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Paused Scopes:</span>
                    <span className="text-sm font-medium">{state.pausedScopes.join(', ')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Paused By:</span>
                    <span className="text-sm font-medium">{state.pausedBy}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Paused At:</span>
                    <span className="text-sm font-medium">
                      {state.pausedAt ? new Date(state.pausedAt).toLocaleString() : 'N/A'}
                    </span>
                  </div>
                  {state.reason && (
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Reason:</span>
                      <span className="text-sm font-medium">{state.reason}</span>
                    </div>
                  )}
                  {state.estimatedResumeAt && (
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Est. Resume:</span>
                      <span className="text-sm font-medium">
                        {new Date(state.estimatedResumeAt).toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Scope Selection */}
      <Card variant="outlined">
        <CardHeader title="Select Scopes" bordered />
        <CardBody>
          <div className="space-y-3">
            {allScopes.map(scope => (
              <label
                key={scope}
                className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors"
              >
                <input
                  type="checkbox"
                  checked={selectedScopes.includes(scope)}
                  onChange={() => toggleScope(scope)}
                  className="mt-1 rounded"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{SCOPE_LABELS[scope]}</span>
                    {isPaused(scope) && (
                      <Badge color="error" size="sm">Paused</Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {SCOPE_DESCRIPTIONS[scope]}
                  </p>
                </div>
              </label>
            ))}
          </div>
        </CardBody>
      </Card>

      {/* Pause Configuration */}
      <Card variant="outlined">
        <CardHeader title="Pause Configuration" bordered />
        <CardBody>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Reason for Pause <span className="text-red-500">*</span>
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Security vulnerability detected, Maintenance required..."
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-800"
                rows={3}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Estimated Resume Time (Optional)
              </label>
              <input
                type="datetime-local"
                value={estimatedResume}
                onChange={(e) => setEstimatedResume(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-800"
              />
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Action Buttons */}
      <Card variant="elevated">
        <CardBody>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <h3 className="font-semibold text-sm text-gray-600 dark:text-gray-400">Pause Actions</h3>
              <Button
                variant="danger"
                onClick={handlePauseAll}
                className="w-full"
                disabled={state.pausedScopes.includes('all')}
              >
                🚨 Emergency Pause All
              </Button>
              <Button
                variant="outline"
                onClick={handlePartialPause}
                className="w-full"
                disabled={selectedScopes.length === 0}
              >
                Pause Selected Scopes
              </Button>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold text-sm text-gray-600 dark:text-gray-400">Unpause Actions</h3>
              <Button
                variant="primary"
                onClick={handleUnpauseAll}
                className="w-full"
                disabled={!state.isPaused}
              >
                ✅ Unpause All
              </Button>
              <Button
                variant="outline"
                onClick={handlePartialUnpause}
                className="w-full"
                disabled={selectedScopes.length === 0 || !state.isPaused}
              >
                Unpause Selected Scopes
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card variant="elevated" className="max-w-md w-full">
            <CardHeader
              title={`Confirm ${actionType === 'pause' ? 'Pause' : 'Unpause'}`}
              bordered
            />
            <CardBody>
              <div className="space-y-4">
                <p className="text-sm">
                  Are you sure you want to {actionType} the following scopes?
                </p>
                <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-lg">
                  <ul className="list-disc list-inside space-y-1">
                    {selectedScopes.map(scope => (
                      <li key={scope} className="text-sm font-medium">
                        {SCOPE_LABELS[scope]}
                      </li>
                    ))}
                  </ul>
                </div>
                {actionType === 'pause' && reason && (
                  <div>
                    <p className="text-sm font-medium mb-1">Reason:</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{reason}</p>
                  </div>
                )}
                <p className="text-xs text-gray-500">
                  This action will be logged and attributed to: <strong>{adminUser}</strong>
                </p>
              </div>
            </CardBody>
            <CardFooter justify="end">
              <Button variant="ghost" onClick={() => setShowConfirm(false)}>
                Cancel
              </Button>
              <Button
                variant={actionType === 'pause' ? 'danger' : 'primary'}
                onClick={confirmAction}
              >
                Confirm {actionType === 'pause' ? 'Pause' : 'Unpause'}
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}
    </div>
  );
}
