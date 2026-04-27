/**
 * Emergency Pause Manager
 * Provides functionality to halt all operations in case of security issues
 */

export type PauseScope = 
  | 'all'           // Pause everything
  | 'tips'          // Pause tip transactions
  | 'withdrawals'   // Pause withdrawals
  | 'auth'          // Pause authentication
  | 'api'           // Pause API calls
  | 'payments';     // Pause payment processing

export interface PauseState {
  isPaused: boolean;
  pausedScopes: PauseScope[];
  pausedAt: string | null;
  pausedBy: string | null;
  reason: string | null;
  estimatedResumeAt: string | null;
}

export interface PauseEvent {
  type: 'pause' | 'unpause' | 'partial-pause' | 'partial-unpause';
  scope: PauseScope | PauseScope[];
  timestamp: string;
  actor: string;
  reason?: string;
}

type PauseEventListener = (event: PauseEvent) => void;

class PauseManager {
  private state: PauseState;
  private listeners: Set<PauseEventListener>;
  private storageKey = 'stellar-tipjar-pause-state';

  constructor() {
    this.state = this.loadState();
    this.listeners = new Set();
  }

  /**
   * Load pause state from localStorage
   */
  private loadState(): PauseState {
    if (typeof window === 'undefined') {
      return this.getDefaultState();
    }

    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (error) {
      console.error('Failed to load pause state:', error);
    }

    return this.getDefaultState();
  }

  /**
   * Save pause state to localStorage
   */
  private saveState(): void {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.state));
    } catch (error) {
      console.error('Failed to save pause state:', error);
    }
  }

  /**
   * Get default pause state
   */
  private getDefaultState(): PauseState {
    return {
      isPaused: false,
      pausedScopes: [],
      pausedAt: null,
      pausedBy: null,
      reason: null,
      estimatedResumeAt: null,
    };
  }

  /**
   * Emit pause event to all listeners
   */
  private emitEvent(event: PauseEvent): void {
    this.listeners.forEach(listener => {
      try {
        listener(event);
      } catch (error) {
        console.error('Error in pause event listener:', error);
      }
    });

    // Also emit to analytics if available
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', 'pause_event', {
        event_category: 'security',
        event_label: event.type,
        scope: Array.isArray(event.scope) ? event.scope.join(',') : event.scope,
      });
    }
  }

  /**
   * Subscribe to pause events
   */
  public subscribe(listener: PauseEventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Get current pause state
   */
  public getState(): Readonly<PauseState> {
    return { ...this.state };
  }

  /**
   * Check if a specific scope is paused
   */
  public isPaused(scope?: PauseScope): boolean {
    if (!scope) {
      return this.state.isPaused;
    }

    return (
      this.state.pausedScopes.includes('all') ||
      this.state.pausedScopes.includes(scope)
    );
  }

  /**
   * Pause all operations
   */
  public pauseAll(actor: string, reason: string, estimatedResumeAt?: Date): void {
    this.state = {
      isPaused: true,
      pausedScopes: ['all'],
      pausedAt: new Date().toISOString(),
      pausedBy: actor,
      reason,
      estimatedResumeAt: estimatedResumeAt?.toISOString() || null,
    };

    this.saveState();
    this.emitEvent({
      type: 'pause',
      scope: 'all',
      timestamp: new Date().toISOString(),
      actor,
      reason,
    });
  }

  /**
   * Pause specific scopes
   */
  public pause(scopes: PauseScope[], actor: string, reason: string): void {
    const newScopes = [...new Set([...this.state.pausedScopes, ...scopes])];
    
    this.state = {
      ...this.state,
      isPaused: newScopes.length > 0,
      pausedScopes: newScopes,
      pausedAt: this.state.pausedAt || new Date().toISOString(),
      pausedBy: actor,
      reason,
    };

    this.saveState();
    this.emitEvent({
      type: 'partial-pause',
      scope: scopes,
      timestamp: new Date().toISOString(),
      actor,
      reason,
    });
  }

  /**
   * Unpause all operations
   */
  public unpauseAll(actor: string): void {
    const previousState = { ...this.state };
    
    this.state = this.getDefaultState();
    this.saveState();

    this.emitEvent({
      type: 'unpause',
      scope: 'all',
      timestamp: new Date().toISOString(),
      actor,
      reason: `Unpaused from: ${previousState.reason || 'unknown'}`,
    });
  }

  /**
   * Unpause specific scopes
   */
  public unpause(scopes: PauseScope[], actor: string): void {
    const newScopes = this.state.pausedScopes.filter(
      scope => !scopes.includes(scope)
    );

    this.state = {
      ...this.state,
      isPaused: newScopes.length > 0,
      pausedScopes: newScopes,
      pausedAt: newScopes.length > 0 ? this.state.pausedAt : null,
      pausedBy: newScopes.length > 0 ? this.state.pausedBy : null,
      reason: newScopes.length > 0 ? this.state.reason : null,
      estimatedResumeAt: newScopes.length > 0 ? this.state.estimatedResumeAt : null,
    };

    this.saveState();
    this.emitEvent({
      type: 'partial-unpause',
      scope: scopes,
      timestamp: new Date().toISOString(),
      actor,
    });
  }

  /**
   * Check if operation is allowed
   */
  public canPerformOperation(scope: PauseScope): boolean {
    return !this.isPaused(scope);
  }

  /**
   * Get pause message for display
   */
  public getPauseMessage(): string | null {
    if (!this.state.isPaused) {
      return null;
    }

    const scopes = this.state.pausedScopes.join(', ');
    const reason = this.state.reason || 'Security maintenance';
    
    if (this.state.estimatedResumeAt) {
      const resumeDate = new Date(this.state.estimatedResumeAt);
      return `System paused (${scopes}): ${reason}. Expected to resume at ${resumeDate.toLocaleString()}.`;
    }

    return `System paused (${scopes}): ${reason}. Please check back later.`;
  }

  /**
   * Reset to default state (for testing)
   */
  public reset(): void {
    this.state = this.getDefaultState();
    this.saveState();
  }
}

// Export singleton instance
export const pauseManager = new PauseManager();

// Export class for testing
export { PauseManager };
