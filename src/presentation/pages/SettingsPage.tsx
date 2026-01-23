import {
  AlertTriangle,
  Database,
  Download,
  HardDrive,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import { useState, useEffect, useCallback, useMemo } from 'react';

import type { StorageInfo } from '@application/ports/PersistenceService';

import { getExportService } from '@infrastructure/export/DuckDBExportService';
import { getImportDatabaseService } from '@infrastructure/import/DuckDBImportDatabaseService';
import { getPersistenceService } from '@infrastructure/persistence/OPFSPersistenceService';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Progress,
} from '@presentation/components/ui';
import { ExportDialog } from '@presentation/features/export-import/ExportDialog';
import { ImportDialog } from '@presentation/features/export-import/ImportDialog';
import { useDatabaseContext } from '@presentation/providers/DatabaseProvider';

// ============================================================================
// Helpers
// ============================================================================

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

function getHealthColor(health: string): string {
  switch (health) {
    case 'critical':
      return 'text-destructive';
    case 'warning':
      return 'text-amber-500';
    default:
      return 'text-green-500';
  }
}

// ============================================================================
// Component
// ============================================================================

export function SettingsPage(): React.ReactElement {
  // State
  const [storageInfo, setStorageInfo] = useState<StorageInfo | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  // Database context
  const { service: databaseService, tableRepository, isReady, reinitialize } = useDatabaseContext();

  // Services
  const exportService = useMemo(() => {
    if (!isReady || !databaseService || !tableRepository) return null;
    return getExportService(databaseService, tableRepository);
  }, [isReady, databaseService, tableRepository]);

  const importService = useMemo(() => {
    if (!isReady || !databaseService || !tableRepository) return null;
    return getImportDatabaseService(databaseService, tableRepository);
  }, [isReady, databaseService, tableRepository]);

  // Load storage info
  useEffect(() => {
    const loadStorageInfo = async () => {
      try {
        const persistenceService = getPersistenceService();
        await persistenceService.initialize();
        const info = await persistenceService.getStorageInfo();
        setStorageInfo(info);
      } catch (error) {
        console.error('Failed to load storage info:', error);
      }
    };

    loadStorageInfo();
  }, []);

  // Handle clear all data
  const handleClearAllData = useCallback(async () => {
    setIsClearing(true);
    try {
      const persistenceService = getPersistenceService();
      await persistenceService.clear();
      // Reinitialize database after clearing
      await reinitialize();
      // Reload storage info
      const info = await persistenceService.getStorageInfo();
      setStorageInfo(info);
    } catch (error) {
      console.error('Failed to clear data:', error);
    } finally {
      setIsClearing(false);
    }
  }, [reinitialize]);

  // Handle import complete
  const handleImportComplete = useCallback(() => {
    // Refresh storage info after import
    const loadStorageInfo = async () => {
      try {
        const persistenceService = getPersistenceService();
        const info = await persistenceService.getStorageInfo();
        setStorageInfo(info);
      } catch (error) {
        console.error('Failed to load storage info:', error);
      }
    };
    loadStorageInfo();
  }, []);

  const usagePercent =
    storageInfo && storageInfo.available > 0
      ? Math.round((storageInfo.used / storageInfo.available) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Configure application preferences</p>
      </div>

      {/* Data Management Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Data Management
          </CardTitle>
          <CardDescription>Export, import, and manage your database</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Export/Import Actions */}
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={() => setIsExportOpen(true)}
              disabled={!exportService}
            >
              <Download className="mr-2 h-4 w-4" />
              Export Database
            </Button>
            <Button
              variant="outline"
              onClick={() => setIsImportOpen(true)}
              disabled={!importService}
            >
              <Upload className="mr-2 h-4 w-4" />
              Import Database
            </Button>
          </div>

          {/* Storage Usage */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Storage Usage</span>
            </div>
            {storageInfo ? (
              <div className="space-y-2">
                <Progress value={usagePercent} className="h-2" />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>
                    {formatBytes(storageInfo.used)} used of {formatBytes(storageInfo.available)}
                  </span>
                  <span className={getHealthColor(storageInfo.health)}>
                    {usagePercent}% ({storageInfo.health})
                  </span>
                </div>
                <div className="flex gap-4 text-xs text-muted-foreground">
                  <span>Backend: {storageInfo.backend.toUpperCase()}</span>
                  <span>Persistent: {storageInfo.isPersistent ? 'Yes' : 'No'}</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Loading storage information...</p>
            )}
          </div>

          {/* Danger Zone */}
          <div className="border-t pt-4">
            <h4 className="text-sm font-medium text-destructive mb-3 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Danger Zone
            </h4>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" disabled={isClearing}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  {isClearing ? 'Clearing...' : 'Clear All Data'}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete all your tables,
                    data, and settings. You may want to export your database first.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleClearAllData}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Yes, delete everything
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardContent>
      </Card>

      {/* Application Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Application Settings
          </CardTitle>
          <CardDescription>Manage your preferences</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Additional settings like theme preferences and auto-save interval configuration will be
            added in Phase 9.
          </p>
        </CardContent>
      </Card>

      {/* Export/Import Dialogs */}
      {exportService && (
        <ExportDialog
          open={isExportOpen}
          onOpenChange={setIsExportOpen}
          exportService={exportService}
        />
      )}

      {importService && (
        <ImportDialog
          open={isImportOpen}
          onOpenChange={setIsImportOpen}
          importService={importService}
          onImportComplete={handleImportComplete}
        />
      )}
    </div>
  );
}
