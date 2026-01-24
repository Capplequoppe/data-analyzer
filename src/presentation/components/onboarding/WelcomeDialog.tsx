/**
 * WelcomeDialog
 *
 * Onboarding dialog shown to first-time users.
 * Offers quick start options and introduces key features.
 */

import { FileSpreadsheet, PlayCircle, X } from 'lucide-react';
import * as React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@presentation/components/ui';

const ONBOARDING_KEY = 'data_lens_onboarding_completed';

interface WelcomeDialogProps {
  onImportData?: () => void;
}

export function WelcomeDialog({ onImportData }: WelcomeDialogProps): React.ReactElement | null {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  // Check if user has completed onboarding
  useEffect(() => {
    const hasCompletedOnboarding = localStorage.getItem(ONBOARDING_KEY);
    if (!hasCompletedOnboarding) {
      // Small delay to let the app render first
      const timer = setTimeout(() => setIsOpen(true), 500);
      return () => clearTimeout(timer);
    }
  }, []);

  const completeOnboarding = useCallback(() => {
    localStorage.setItem(ONBOARDING_KEY, 'true');
    setIsOpen(false);
  }, []);

  const handleImportData = useCallback(() => {
    completeOnboarding();
    if (onImportData) {
      onImportData();
    } else {
      navigate('/tables');
    }
  }, [completeOnboarding, onImportData, navigate]);

  const handleTrySampleData = useCallback(() => {
    completeOnboarding();
    // Navigate to tables page - sample data loading would be handled there
    navigate('/tables?sample=true');
  }, [completeOnboarding, navigate]);

  const handleSkip = useCallback(() => {
    completeOnboarding();
  }, [completeOnboarding]);

  if (!isOpen) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="text-center pb-2">
          <DialogTitle className="text-2xl">Welcome to Data Lens</DialogTitle>
          <DialogDescription className="text-base">
            Transform your data into insights, all in your browser
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <div className="rounded-lg bg-muted/50 p-4 mb-6">
            <ol className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="font-medium text-foreground">1.</span>
                <span>Import your CSV files</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-medium text-foreground">2.</span>
                <span>Build queries to analyze your data</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-medium text-foreground">3.</span>
                <span>Create visualizations and dashboards</span>
              </li>
            </ol>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Card
              className="cursor-pointer hover:border-primary transition-colors"
              onClick={handleImportData}
            >
              <CardHeader className="pb-2">
                <div className="rounded-full bg-primary/10 w-10 h-10 flex items-center justify-center mb-2">
                  <FileSpreadsheet className="h-5 w-5 text-primary" />
                </div>
                <CardTitle className="text-base">Import Data</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>Start with your own CSV files</CardDescription>
              </CardContent>
            </Card>

            <Card
              className="cursor-pointer hover:border-primary transition-colors"
              onClick={handleTrySampleData}
            >
              <CardHeader className="pb-2">
                <div className="rounded-full bg-primary/10 w-10 h-10 flex items-center justify-center mb-2">
                  <PlayCircle className="h-5 w-5 text-primary" />
                </div>
                <CardTitle className="text-base">Try Sample Data</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>Explore with a demo dataset</CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="flex justify-center pt-2">
          <Button variant="ghost" onClick={handleSkip} className="text-muted-foreground">
            <X className="h-4 w-4 mr-2" />
            Skip for now
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Hook to manually trigger the welcome dialog
 */
export function useWelcomeDialog(): {
  resetOnboarding: () => void;
  hasCompletedOnboarding: boolean;
} {
  const [hasCompleted, setHasCompleted] = useState(() => {
    return localStorage.getItem(ONBOARDING_KEY) === 'true';
  });

  const resetOnboarding = useCallback(() => {
    localStorage.removeItem(ONBOARDING_KEY);
    setHasCompleted(false);
    // Reload to show welcome dialog
    window.location.reload();
  }, []);

  return {
    resetOnboarding,
    hasCompletedOnboarding: hasCompleted,
  };
}

export default WelcomeDialog;
