import { ReactNode } from 'react';

interface VisuallyHiddenProps {
  /** Content to be hidden visually but accessible to screen readers */
  children: ReactNode;
  /** HTML element to render (default: span) */
  as?: 'span' | 'div' | 'p';
}

/**
 * VisuallyHidden component for screen reader only content.
 * Content is hidden visually but remains accessible to assistive technologies.
 *
 * @example
 * <button>
 *   <SearchIcon />
 *   <VisuallyHidden>Search</VisuallyHidden>
 * </button>
 */
export function VisuallyHidden({
  children,
  as: Component = 'span',
}: VisuallyHiddenProps): React.ReactElement {
  return <Component className="sr-only">{children}</Component>;
}
