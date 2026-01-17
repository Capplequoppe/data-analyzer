import { cn } from '@shared/utils';

interface SkipLinkProps {
  /** The ID of the main content element to skip to */
  targetId?: string;
  /** Custom label for the skip link */
  label?: string;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Skip Link component for keyboard accessibility.
 * Allows keyboard users to skip navigation and jump directly to main content.
 *
 * The link is visually hidden until focused, then appears at the top of the page.
 *
 * @example
 * // In your App or Layout component:
 * <SkipLink targetId="main-content" />
 * <nav>...</nav>
 * <main id="main-content">...</main>
 */
export function SkipLink({
  targetId = 'main-content',
  label = 'Skip to main content',
  className,
}: SkipLinkProps): React.ReactElement {
  return (
    <a href={`#${targetId}`} className={cn('skip-link', className)}>
      {label}
    </a>
  );
}
