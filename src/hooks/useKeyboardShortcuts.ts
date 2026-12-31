import { useEffect } from 'react';

interface ShortcutOptions {
  onOpenSearch: () => void;
  onEscape: () => void;
}

export function useKeyboardShortcuts({ onOpenSearch, onEscape }: ShortcutOptions): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onOpenSearch();
        return;
      }

      if (event.key === 'Escape') {
        onEscape();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onOpenSearch, onEscape]);
}
