import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Toaster, toast } from 'sonner';

import { Entity, ValueObject } from '@domain/shared';

import { SkipLink } from '@presentation/components/accessibility';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Badge,
  Skeleton,
  Alert,
  AlertDescription,
  AlertTitle,
} from '@presentation/components/ui';

// Verify path aliases work by using domain classes
class TestEntity extends Entity<string> {
  constructor(id: string) {
    super(id);
  }
}

interface TestProps {
  value: string;
}

class TestValue extends ValueObject<TestProps> {
  get value(): string {
    return this.props.value;
  }

  protected getEqualityComponents(): unknown[] {
    return [this.props.value];
  }
}

function App(): React.ReactElement {
  const [isDark, setIsDark] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Create instances to verify domain classes work
  const entity = new TestEntity('test-id');
  const value = new TestValue({ value: 'test' });

  // Toggle dark mode
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Simulate loading state
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1500);
    return (): void => clearTimeout(timer);
  }, []);

  const handleShowToast = (): void => {
    toast.success('Toast notification works!', {
      description: 'shadcn/ui components are configured correctly.',
    });
  };

  return (
    <>
      <SkipLink targetId="main-content" />
      <Toaster richColors position="top-right" />

      <div className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border">
          <div className="container mx-auto flex items-center justify-between p-4">
            <h1 className="text-2xl font-bold">Data Lens</h1>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsDark(!isDark)}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
          </div>
        </header>

        <main id="main-content" className="container mx-auto p-6 space-y-6">
          <Alert>
            <AlertTitle>UI Foundation Complete</AlertTitle>
            <AlertDescription>
              shadcn/ui components are installed and configured with Tailwind CSS.
            </AlertDescription>
          </Alert>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* Component Demo Card */}
            <Card>
              <CardHeader>
                <CardTitle>Button Variants</CardTitle>
                <CardDescription>Different button styles available</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Button>Default</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="destructive">Destructive</Button>
              </CardContent>
            </Card>

            {/* Form Elements Card */}
            <Card>
              <CardHeader>
                <CardTitle>Form Elements</CardTitle>
                <CardDescription>Input and label components</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="demo-input">Sample Input</Label>
                  <Input id="demo-input" placeholder="Type something..." />
                </div>
                <Button onClick={handleShowToast}>Show Toast</Button>
              </CardContent>
            </Card>

            {/* Loading States Card */}
            <Card>
              <CardHeader>
                <CardTitle>Loading States</CardTitle>
                <CardDescription>Skeleton components for loading</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {isLoading ? (
                  <>
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-8 w-24" />
                  </>
                ) : (
                  <>
                    <p>Content loaded!</p>
                    <Badge>Ready</Badge>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Domain Verification Card */}
            <Card>
              <CardHeader>
                <CardTitle>Domain Layer</CardTitle>
                <CardDescription>Verify domain classes work</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <p>
                  <span className="font-medium">Entity ID:</span> {entity.id}
                </p>
                <p>
                  <span className="font-medium">Value:</span> {value.value}
                </p>
                <Badge variant="outline">Path aliases working</Badge>
              </CardContent>
            </Card>

            {/* Badge Variants Card */}
            <Card>
              <CardHeader>
                <CardTitle>Badge Variants</CardTitle>
                <CardDescription>Different badge styles</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Badge>Default</Badge>
                <Badge variant="secondary">Secondary</Badge>
                <Badge variant="outline">Outline</Badge>
                <Badge variant="destructive">Destructive</Badge>
              </CardContent>
            </Card>

            {/* Theme Card */}
            <Card>
              <CardHeader>
                <CardTitle>Theme Support</CardTitle>
                <CardDescription>Dark mode is {isDark ? 'enabled' : 'disabled'}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Toggle the theme using the button in the header. CSS variables automatically
                  adjust colors for each theme.
                </p>
              </CardContent>
            </Card>
          </div>

          <footer className="text-center text-sm text-muted-foreground pt-8">
            Browser-based data analysis tool powered by DuckDB
          </footer>
        </main>
      </div>
    </>
  );
}

export default App;
