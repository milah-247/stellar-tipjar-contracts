import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PauseManager, PauseScope } from '../PauseManager';

describe('PauseManager', () => {
  let pauseManager: PauseManager;

  beforeEach(() => {
    pauseManager = new PauseManager();
    pauseManager.reset();
    localStorage.clear();
  });

  describe('Initial State', () => {
    it('should start with default unpause state', () => {
      const state = pauseManager.getState();
      expect(state.isPaused).toBe(false);
      expect(state.pausedScopes).toEqual([]);
      expect(state.pausedAt).toBeNull();
      expect(state.pausedBy).toBeNull();
      expect(state.reason).toBeNull();
    });
  });

  describe('Pause All', () => {
    it('should pause all operations', () => {
      pauseManager.pauseAll('admin', 'Emergency maintenance');
      
      const state = pauseManager.getState();
      expect(state.isPaused).toBe(true);
      expect(state.pausedScopes).toContain('all');
      expect(state.pausedBy).toBe('admin');
      expect(state.reason).toBe('Emergency maintenance');
    });

    it('should emit pause event', () => {
      const listener = vi.fn();
      pauseManager.subscribe(listener);
      
      pauseManager.pauseAll('admin', 'Test pause');
      
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'pause',
          scope: 'all',
          actor: 'admin',
          reason: 'Test pause',
        })
      );
    });

    it('should set estimated resume time', () => {
      const resumeDate = new Date('2026-12-31T23:59:59Z');
      pauseManager.pauseAll('admin', 'Scheduled maintenance', resumeDate);
      
      const state = pauseManager.getState();
      expect(state.estimatedResumeAt).toBe(resumeDate.toISOString());
    });
  });

  describe('Partial Pause', () => {
    it('should pause specific scopes', () => {
      pauseManager.pause(['tips', 'withdrawals'], 'admin', 'Partial pause');
      
      const state = pauseManager.getState();
      expect(state.isPaused).toBe(true);
      expect(state.pausedScopes).toContain('tips');
      expect(state.pausedScopes).toContain('withdrawals');
      expect(state.pausedScopes).not.toContain('all');
    });

    it('should emit partial-pause event', () => {
      const listener = vi.fn();
      pauseManager.subscribe(listener);
      
      pauseManager.pause(['tips'], 'admin', 'Test');
      
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'partial-pause',
          scope: ['tips'],
        })
      );
    });

    it('should merge with existing paused scopes', () => {
      pauseManager.pause(['tips'], 'admin', 'First pause');
      pauseManager.pause(['withdrawals'], 'admin', 'Second pause');
      
      const state = pauseManager.getState();
      expect(state.pausedScopes).toContain('tips');
      expect(state.pausedScopes).toContain('withdrawals');
    });
  });

  describe('Unpause All', () => {
    it('should unpause all operations', () => {
      pauseManager.pauseAll('admin', 'Test');
      pauseManager.unpauseAll('admin');
      
      const state = pauseManager.getState();
      expect(state.isPaused).toBe(false);
      expect(state.pausedScopes).toEqual([]);
    });

    it('should emit unpause event', () => {
      pauseManager.pauseAll('admin', 'Test');
      
      const listener = vi.fn();
      pauseManager.subscribe(listener);
      
      pauseManager.unpauseAll('admin');
      
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'unpause',
          scope: 'all',
        })
      );
    });
  });

  describe('Partial Unpause', () => {
    it('should unpause specific scopes', () => {
      pauseManager.pause(['tips', 'withdrawals', 'auth'], 'admin', 'Test');
      pauseManager.unpause(['tips'], 'admin');
      
      const state = pauseManager.getState();
      expect(state.pausedScopes).not.toContain('tips');
      expect(state.pausedScopes).toContain('withdrawals');
      expect(state.pausedScopes).toContain('auth');
    });

    it('should emit partial-unpause event', () => {
      pauseManager.pause(['tips', 'withdrawals'], 'admin', 'Test');
      
      const listener = vi.fn();
      pauseManager.subscribe(listener);
      
      pauseManager.unpause(['tips'], 'admin');
      
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'partial-unpause',
          scope: ['tips'],
        })
      );
    });

    it('should fully unpause when all scopes are removed', () => {
      pauseManager.pause(['tips'], 'admin', 'Test');
      pauseManager.unpause(['tips'], 'admin');
      
      const state = pauseManager.getState();
      expect(state.isPaused).toBe(false);
    });
  });

  describe('isPaused', () => {
    it('should return true when all is paused', () => {
      pauseManager.pauseAll('admin', 'Test');
      
      expect(pauseManager.isPaused()).toBe(true);
      expect(pauseManager.isPaused('tips')).toBe(true);
      expect(pauseManager.isPaused('withdrawals')).toBe(true);
    });

    it('should return true for specific paused scope', () => {
      pauseManager.pause(['tips'], 'admin', 'Test');
      
      expect(pauseManager.isPaused('tips')).toBe(true);
      expect(pauseManager.isPaused('withdrawals')).toBe(false);
    });

    it('should return false when not paused', () => {
      expect(pauseManager.isPaused()).toBe(false);
      expect(pauseManager.isPaused('tips')).toBe(false);
    });
  });

  describe('canPerformOperation', () => {
    it('should return false when operation is paused', () => {
      pauseManager.pause(['tips'], 'admin', 'Test');
      
      expect(pauseManager.canPerformOperation('tips')).toBe(false);
    });

    it('should return true when operation is not paused', () => {
      pauseManager.pause(['tips'], 'admin', 'Test');
      
      expect(pauseManager.canPerformOperation('withdrawals')).toBe(true);
    });

    it('should return false for all operations when all is paused', () => {
      pauseManager.pauseAll('admin', 'Test');
      
      expect(pauseManager.canPerformOperation('tips')).toBe(false);
      expect(pauseManager.canPerformOperation('withdrawals')).toBe(false);
      expect(pauseManager.canPerformOperation('auth')).toBe(false);
    });
  });

  describe('getPauseMessage', () => {
    it('should return null when not paused', () => {
      expect(pauseManager.getPauseMessage()).toBeNull();
    });

    it('should return message with reason', () => {
      pauseManager.pauseAll('admin', 'Security issue');
      
      const message = pauseManager.getPauseMessage();
      expect(message).toContain('Security issue');
      expect(message).toContain('all');
    });

    it('should include estimated resume time', () => {
      const resumeDate = new Date('2026-12-31T23:59:59Z');
      pauseManager.pauseAll('admin', 'Maintenance', resumeDate);
      
      const message = pauseManager.getPauseMessage();
      expect(message).toContain('Expected to resume');
    });
  });

  describe('Event Subscription', () => {
    it('should notify subscribers of events', () => {
      const listener = vi.fn();
      pauseManager.subscribe(listener);
      
      pauseManager.pauseAll('admin', 'Test');
      
      expect(listener).toHaveBeenCalled();
    });

    it('should allow unsubscribing', () => {
      const listener = vi.fn();
      const unsubscribe = pauseManager.subscribe(listener);
      
      unsubscribe();
      pauseManager.pauseAll('admin', 'Test');
      
      expect(listener).not.toHaveBeenCalled();
    });

    it('should handle multiple subscribers', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();
      
      pauseManager.subscribe(listener1);
      pauseManager.subscribe(listener2);
      
      pauseManager.pauseAll('admin', 'Test');
      
      expect(listener1).toHaveBeenCalled();
      expect(listener2).toHaveBeenCalled();
    });
  });

  describe('Persistence', () => {
    it('should save state to localStorage', () => {
      pauseManager.pauseAll('admin', 'Test');
      
      const stored = localStorage.getItem('stellar-tipjar-pause-state');
      expect(stored).toBeTruthy();
      
      const state = JSON.parse(stored!);
      expect(state.isPaused).toBe(true);
    });

    it('should load state from localStorage', () => {
      pauseManager.pauseAll('admin', 'Test');
      
      const newManager = new PauseManager();
      const state = newManager.getState();
      
      expect(state.isPaused).toBe(true);
      expect(state.pausedBy).toBe('admin');
    });
  });
});
