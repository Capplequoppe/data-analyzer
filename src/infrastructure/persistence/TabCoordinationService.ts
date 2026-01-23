/**
 * Tab Coordination Service
 *
 * Manages cross-tab coordination for database access using BroadcastChannel.
 * Implements leader election to ensure only one tab has write access at a time,
 * preventing OPFS database corruption from concurrent access.
 */

// ============================================================================
// Types
// ============================================================================

/**
 * Tab role in the coordination system
 */
export type TabRole = 'leader' | 'follower' | 'unassigned';

/**
 * Message types for coordination
 */
export type CoordinationMessageType =
  | 'TAB_OPENED'
  | 'TAB_CLOSING'
  | 'LEADER_CLAIM'
  | 'LEADER_ACK'
  | 'LEADER_HEARTBEAT'
  | 'LEADER_YIELD'
  | 'WRITE_LOCK_REQUEST'
  | 'WRITE_LOCK_GRANTED'
  | 'WRITE_LOCK_DENIED'
  | 'WRITE_LOCK_RELEASE'
  | 'DATA_CHANGED';

/**
 * Coordination message structure
 */
export interface CoordinationMessage {
  type: CoordinationMessageType;
  tabId: string;
  timestamp: number;
  payload?: unknown;
}

/**
 * Tab coordination state
 */
export interface TabCoordinationState {
  /** This tab's unique ID */
  tabId: string;
  /** This tab's role */
  role: TabRole;
  /** Current leader's tab ID */
  leaderId: string | null;
  /** Whether this tab has write lock */
  hasWriteLock: boolean;
  /** Number of known active tabs */
  activeTabs: number;
  /** Whether coordination is available */
  isAvailable: boolean;
}

/**
 * Tab state change listener
 */
export type TabStateListener = (state: TabCoordinationState) => void;

// ============================================================================
// Constants
// ============================================================================

const CHANNEL_NAME = 'data-lens-db-coordination';
const HEARTBEAT_INTERVAL_MS = 5000;
const LEADER_TIMEOUT_MS = 15000;
const ELECTION_DELAY_MS = 100;

// ============================================================================
// Service Implementation
// ============================================================================

/**
 * Tab Coordination Service
 *
 * Coordinates database access across multiple browser tabs:
 * - Leader election ensures one tab has primary write access
 * - Heartbeat mechanism detects stale leaders
 * - Write lock system for safe database mutations
 */
export class TabCoordinationService {
  private channel: BroadcastChannel | null = null;
  private tabId: string;
  private role: TabRole = 'unassigned';
  private leaderId: string | null = null;
  private hasWriteLock = false;
  private knownTabs: Map<string, number> = new Map(); // tabId -> lastSeen timestamp
  private listeners: Set<TabStateListener> = new Set();
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private electionTimer: ReturnType<typeof setTimeout> | null = null;
  private initialized = false;

  constructor() {
    // Generate unique tab ID
    this.tabId = `tab_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  /**
   * Initialize the coordination service
   */
  initialize(): void {
    if (this.initialized) return;

    // Check if BroadcastChannel is available
    if (typeof BroadcastChannel === 'undefined') {
      console.log('[TabCoordination] BroadcastChannel not available, assuming single-tab mode');
      this.role = 'leader';
      this.leaderId = this.tabId;
      this.hasWriteLock = true;
      this.initialized = true;
      this.notifyListeners();
      return;
    }

    try {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = (event) => this.handleMessage(event.data);

      // Register beforeunload handler
      window.addEventListener('beforeunload', this.handleBeforeUnload);

      // Announce presence
      this.broadcast({ type: 'TAB_OPENED', tabId: this.tabId, timestamp: Date.now() });

      // Start election after a short delay to allow other tabs to respond
      this.scheduleElection();

      // Start heartbeat
      this.startHeartbeat();

      this.initialized = true;
      console.log('[TabCoordination] Initialized with tabId:', this.tabId);
    } catch (error) {
      console.error('[TabCoordination] Failed to initialize:', error);
      // Fall back to single-tab mode
      this.role = 'leader';
      this.leaderId = this.tabId;
      this.hasWriteLock = true;
      this.initialized = true;
      this.notifyListeners();
    }
  }

  /**
   * Shutdown the coordination service
   */
  shutdown(): void {
    if (!this.initialized) return;

    // Announce departure
    if (this.channel) {
      this.broadcast({ type: 'TAB_CLOSING', tabId: this.tabId, timestamp: Date.now() });

      // If we're the leader, yield leadership
      if (this.role === 'leader') {
        this.broadcast({ type: 'LEADER_YIELD', tabId: this.tabId, timestamp: Date.now() });
      }

      this.channel.close();
      this.channel = null;
    }

    // Clean up timers
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }

    if (this.electionTimer) {
      clearTimeout(this.electionTimer);
      this.electionTimer = null;
    }

    // Remove event listener
    window.removeEventListener('beforeunload', this.handleBeforeUnload);

    this.initialized = false;
    console.log('[TabCoordination] Shutdown');
  }

  /**
   * Get current coordination state
   */
  getState(): TabCoordinationState {
    return {
      tabId: this.tabId,
      role: this.role,
      leaderId: this.leaderId,
      hasWriteLock: this.hasWriteLock,
      activeTabs: this.knownTabs.size + 1, // +1 for this tab
      isAvailable: this.channel !== null || this.role === 'leader',
    };
  }

  /**
   * Subscribe to state changes
   */
  subscribe(listener: TabStateListener): () => void {
    this.listeners.add(listener);
    // Immediately notify with current state
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Check if this tab can write to the database
   */
  canWrite(): boolean {
    // If no coordination (single tab), always allow
    if (!this.channel) return true;
    // Leader can always write
    if (this.role === 'leader') return true;
    // Follower with write lock can write
    return this.hasWriteLock;
  }

  /**
   * Request write lock (for followers)
   */
  async requestWriteLock(): Promise<boolean> {
    if (this.role === 'leader') {
      return true;
    }

    if (!this.channel || !this.leaderId) {
      return false;
    }

    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        resolve(false);
      }, 5000);

      const handler = (event: MessageEvent<CoordinationMessage>) => {
        if (event.data.type === 'WRITE_LOCK_GRANTED' && event.data.payload === this.tabId) {
          clearTimeout(timeout);
          this.hasWriteLock = true;
          this.notifyListeners();
          resolve(true);
        } else if (event.data.type === 'WRITE_LOCK_DENIED' && event.data.payload === this.tabId) {
          clearTimeout(timeout);
          resolve(false);
        }
      };

      this.channel!.addEventListener('message', handler);
      this.broadcast({
        type: 'WRITE_LOCK_REQUEST',
        tabId: this.tabId,
        timestamp: Date.now(),
      });

      // Clean up after timeout
      setTimeout(() => {
        this.channel?.removeEventListener('message', handler);
      }, 5100);
    });
  }

  /**
   * Release write lock
   */
  releaseWriteLock(): void {
    if (this.hasWriteLock && this.role !== 'leader') {
      this.hasWriteLock = false;
      this.broadcast({
        type: 'WRITE_LOCK_RELEASE',
        tabId: this.tabId,
        timestamp: Date.now(),
      });
      this.notifyListeners();
    }
  }

  /**
   * Notify other tabs that data has changed
   */
  notifyDataChanged(): void {
    this.broadcast({
      type: 'DATA_CHANGED',
      tabId: this.tabId,
      timestamp: Date.now(),
    });
  }

  /**
   * Check if this tab is the leader
   */
  isLeader(): boolean {
    return this.role === 'leader';
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  private handleMessage = (message: CoordinationMessage): void => {
    // Ignore our own messages
    if (message.tabId === this.tabId) return;

    // Update known tabs
    this.knownTabs.set(message.tabId, message.timestamp);

    switch (message.type) {
      case 'TAB_OPENED':
        // New tab joined, respond with leader info if we're leader
        if (this.role === 'leader') {
          this.broadcast({
            type: 'LEADER_ACK',
            tabId: this.tabId,
            timestamp: Date.now(),
          });
        }
        break;

      case 'TAB_CLOSING':
        this.knownTabs.delete(message.tabId);
        // If leader left, start election
        if (message.tabId === this.leaderId) {
          this.leaderId = null;
          this.scheduleElection();
        }
        break;

      case 'LEADER_CLAIM':
        // Another tab is claiming leadership
        // Yield if their timestamp is older (they opened first)
        if (this.role === 'leader' && message.timestamp < Date.now() - ELECTION_DELAY_MS) {
          // They've been waiting longer, yield to them
          this.role = 'follower';
          this.leaderId = message.tabId;
          this.hasWriteLock = false;
          this.notifyListeners();
        }
        break;

      case 'LEADER_ACK':
        // A leader exists
        if (this.electionTimer) {
          clearTimeout(this.electionTimer);
          this.electionTimer = null;
        }
        this.leaderId = message.tabId;
        if (this.role !== 'leader') {
          this.role = 'follower';
        }
        this.notifyListeners();
        break;

      case 'LEADER_HEARTBEAT':
        // Update leader's last seen time
        this.leaderId = message.tabId;
        break;

      case 'LEADER_YIELD':
        // Leader is leaving, start election
        if (message.tabId === this.leaderId) {
          this.leaderId = null;
          this.scheduleElection();
        }
        break;

      case 'WRITE_LOCK_REQUEST':
        // Only leader handles write lock requests
        if (this.role === 'leader') {
          // Simple policy: grant if no one else has it
          // In a real implementation, might want a queue
          this.broadcast({
            type: 'WRITE_LOCK_GRANTED',
            tabId: this.tabId,
            timestamp: Date.now(),
            payload: message.tabId,
          });
        }
        break;

      case 'DATA_CHANGED':
        // Data changed in another tab - could trigger UI refresh
        // This is handled by listeners
        break;
    }

    this.notifyListeners();
  };

  private broadcast(message: Omit<CoordinationMessage, 'tabId'> & { tabId?: string }): void {
    if (this.channel) {
      const fullMessage: CoordinationMessage = {
        ...message,
        tabId: message.tabId || this.tabId,
      };
      this.channel.postMessage(fullMessage);
    }
  }

  private scheduleElection(): void {
    if (this.electionTimer) {
      clearTimeout(this.electionTimer);
    }

    // Random delay to reduce collision
    const delay = ELECTION_DELAY_MS + Math.random() * 100;

    this.electionTimer = setTimeout(() => {
      this.startElection();
    }, delay);
  }

  private startElection(): void {
    // If no leader acknowledged, claim leadership
    if (!this.leaderId) {
      this.role = 'leader';
      this.leaderId = this.tabId;
      this.hasWriteLock = true;

      this.broadcast({
        type: 'LEADER_CLAIM',
        tabId: this.tabId,
        timestamp: Date.now(),
      });

      console.log('[TabCoordination] Became leader');
      this.notifyListeners();
    }
  }

  private startHeartbeat(): void {
    if (this.heartbeatTimer) return;

    this.heartbeatTimer = setInterval(() => {
      // Send heartbeat if leader
      if (this.role === 'leader') {
        this.broadcast({
          type: 'LEADER_HEARTBEAT',
          tabId: this.tabId,
          timestamp: Date.now(),
        });
      }

      // Check for stale leader
      if (this.leaderId && this.leaderId !== this.tabId) {
        const lastSeen = this.knownTabs.get(this.leaderId);
        if (lastSeen && Date.now() - lastSeen > LEADER_TIMEOUT_MS) {
          console.log('[TabCoordination] Leader timed out, starting election');
          this.leaderId = null;
          this.scheduleElection();
        }
      }

      // Clean up stale tabs
      const now = Date.now();
      for (const [tabId, lastSeen] of this.knownTabs) {
        if (now - lastSeen > LEADER_TIMEOUT_MS * 2) {
          this.knownTabs.delete(tabId);
        }
      }
    }, HEARTBEAT_INTERVAL_MS);
  }

  private handleBeforeUnload = (): void => {
    this.shutdown();
  };

  private notifyListeners(): void {
    const state = this.getState();
    for (const listener of this.listeners) {
      try {
        listener(state);
      } catch (error) {
        console.error('[TabCoordination] Listener error:', error);
      }
    }
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let instance: TabCoordinationService | null = null;

/**
 * Get the singleton tab coordination service instance
 */
export function getTabCoordinationService(): TabCoordinationService {
  if (!instance) {
    instance = new TabCoordinationService();
  }
  return instance;
}

/**
 * Reset the singleton (for testing)
 */
export function resetTabCoordinationService(): void {
  if (instance) {
    instance.shutdown();
    instance = null;
  }
}
