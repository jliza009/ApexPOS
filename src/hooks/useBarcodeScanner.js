import { useEffect, useRef } from 'react';

/**
 * USB barcode scanners act as keyboards — rapid digits/chars ending with Enter.
 * Listens on document when enabled and calls onScan with the scanned string.
 */
export function useBarcodeScanner(onScan, enabled = true) {
  const buffer = useRef('');
  const lastKeyAt = useRef(0);

  useEffect(() => {
    if (!enabled || !onScan) return;

    const onKeyDown = (e) => {
      if (e.target.matches('textarea') || (e.target.matches('input') && e.target.type !== 'search' && !e.target.dataset.barcodeScan)) {
        return;
      }

      const now = Date.now();
      if (now - lastKeyAt.current > 80) buffer.current = '';
      lastKeyAt.current = now;

      if (e.key === 'Enter') {
        const code = buffer.current.trim();
        buffer.current = '';
        if (code.length >= 3) {
          e.preventDefault();
          onScan(code);
        }
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        buffer.current += e.key;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled, onScan]);
}
