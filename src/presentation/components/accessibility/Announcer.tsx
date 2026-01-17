import { useEffect, useState } from 'react';

interface AnnouncerProps {
  /** The message to announce to screen readers */
  message: string;
  /** Politeness level for the announcement */
  politeness?: 'polite' | 'assertive';
}

/**
 * Announcer component for dynamic screen reader announcements.
 * Uses ARIA live regions to announce changes to assistive technologies.
 *
 * @example
 * const [announcement, setAnnouncement] = useState('');
 *
 * // After an action completes:
 * setAnnouncement('File uploaded successfully');
 *
 * <Announcer message={announcement} />
 */
export function Announcer({ message, politeness = 'polite' }: AnnouncerProps): React.ReactElement {
  const [announced, setAnnounced] = useState('');

  useEffect(() => {
    if (message) {
      // Clear first to ensure re-announcement of same message
      setAnnounced('');
      const timer = setTimeout(() => setAnnounced(message), 100);
      return (): void => clearTimeout(timer);
    }
  }, [message]);

  return (
    <div role="status" aria-live={politeness} aria-atomic="true" className="sr-only">
      {announced}
    </div>
  );
}
