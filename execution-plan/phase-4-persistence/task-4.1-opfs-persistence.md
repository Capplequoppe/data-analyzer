# Task 4.1: OPFS Persistence Setup

## Summary

Configure DuckDB WASM to use the Origin Private File System (OPFS) for persistent storage, ensuring data survives browser sessions.

## Type

`infrastructure`

## Priority

**Critical** - Data loss on refresh is unacceptable UX

## Description

The Origin Private File System (OPFS) is a modern browser API that provides file system-like storage. DuckDB WASM has native support for OPFS, making it the ideal persistence layer. This task sets up the persistence infrastructure.

### OPFS Benefits

- File-based storage (natural fit for databases)
- Large storage capacity (gigabytes)
- Good performance
- DuckDB has built-in OPFS support

### Browser Support

OPFS is supported in:
- Chrome 86+
- Edge 86+
- Firefox 111+
- Safari 15.2+

For unsupported browsers, fall back to IndexedDB.

## Acceptance Criteria

- [ ] DuckDB WASM configured to use OPFS for database file
- [ ] Database file persists across page refreshes
- [ ] Database file persists across browser restarts
- [ ] **Cross-tab coordination (CRITICAL)**:
  - Multiple tabs accessing the same OPFS database will corrupt data
  - Implement leader election using BroadcastChannel
  - Only one tab holds the DB write lock at a time
  - Read-only mode for secondary tabs
  ```typescript
  const channel = new BroadcastChannel('data-lens-db');

  channel.onmessage = (e) => {
    if (e.data.type === 'LEADER_CLAIM') {
      // Negotiate leadership - older tabs yield
    }
    if (e.data.type === 'WRITE_LOCK_REQUEST') {
      // Coordinate write access
    }
  };

  // On tab open, announce presence
  channel.postMessage({ type: 'TAB_OPENED', timestamp: Date.now() });
  ```
- [ ] `PersistenceService` interface in `src/application/ports/`:
  - `initialize(): Promise<void>` - set up storage
  - `isSupported(): boolean` - check if persistence available
  - `getStorageInfo(): Promise<StorageInfo>` - usage stats
  - `clear(): Promise<void>` - wipe all stored data
- [ ] `StorageInfo` type:
  - `used: number` (bytes)
  - `available: number` (bytes)
  - `backend: 'opfs' | 'indexeddb' | 'memory'`
- [ ] `OPFSPersistenceService` implementation
- [ ] `IndexedDBPersistenceService` fallback implementation
- [ ] Automatic backend selection based on browser support
- [ ] DuckDBService updated to use persistence:
  - Initializes from persisted data if exists
  - Persists changes automatically
- [ ] Storage quota handling:
  - Detect when approaching quota
  - Show warning to user
  - Graceful degradation if quota exceeded
  - Request persistent storage to prevent eviction:
  ```typescript
  async function requestPersistentStorage(): Promise<boolean> {
    if ('storage' in navigator && 'persist' in navigator.storage) {
      return await navigator.storage.persist();
    }
    return false;
  }
  ```
  - Storage warning thresholds: 80% warning, 95% critical
  ```typescript
  async function getStorageHealth(): Promise<'healthy' | 'warning' | 'critical'> {
    const { usage, quota } = await navigator.storage.estimate();
    const percentUsed = (usage / quota) * 100;
    if (percentUsed > 95) return 'critical';
    if (percentUsed > 80) return 'warning';
    return 'healthy';
  }
  ```
- [ ] OPFS Access Handle Pool (AHP) configuration:
  - DuckDB-WASM requires synchronous access handles
  - Configure during initialization:
  ```typescript
  await db.open({
    path: 'opfs://data-lens.duckdb',
    accessMode: 'READ_WRITE',
  });
  ```
- [ ] WAL checkpoint configuration:
  ```sql
  PRAGMA wal_autocheckpoint = 1000;  -- Checkpoint every 1000 pages
  ```
- [ ] Integration tests verify:
  - Data persists across service restarts
  - Fallback works in non-OPFS browsers
  - Storage info is accurate

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      DuckDBService                              │
│                           │                                     │
│                           ▼                                     │
│              ┌────────────────────────┐                         │
│              │   PersistenceService   │◄─── Interface           │
│              └────────────────────────┘                         │
│                     ▲           ▲                               │
│                     │           │                               │
│        ┌────────────┴───┐ ┌────┴────────────────┐               │
│        │ OPFSService    │ │ IndexedDBService    │◄─── Fallback │
│        │ (preferred)    │ │                     │               │
│        └────────────────┘ └─────────────────────┘               │
└─────────────────────────────────────────────────────────────────┘
```

## OPFS Setup Flow

```
App Start
    │
    ▼
Check OPFS Support
    │
    ├─► Supported: Initialize OPFS
    │       │
    │       ▼
    │   Check for existing DB file
    │       │
    │       ├─► Exists: Load into DuckDB
    │       │
    │       └─► Not exists: Create new
    │
    └─► Not Supported: Fall back to IndexedDB
            │
            ▼
        Similar flow with IndexedDB
```

## DuckDB OPFS Configuration

DuckDB WASM supports OPFS through its configuration. Key settings:
- Database path pointing to OPFS location
- Automatic checkpointing for durability
- WAL (Write-Ahead Logging) mode if needed

## Storage Structure

```
OPFS Root
└── data-lens/
    ├── main.duckdb      # Main database file
    ├── main.duckdb.wal  # Write-ahead log (if WAL mode)
    └── metadata.json    # Application metadata
```

## Out of Scope

- Export/Import to files (Tasks 4.3-4.5)
- Cross-device sync
- Backup/restore management

## Dependencies

- Task 2.4 (DuckDB Integration)

## Labels

`phase-4`, `infrastructure`, `persistence`, `critical`
