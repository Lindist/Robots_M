import { useCallback, useEffect, useRef, useState } from 'react';

function normalizeKeyName(raw) {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === ' ' || s === 'spacebar' || s === 'space') return 'space';
  if (s.startsWith('key') && s.length === 4) return s.slice(3);
  return s;
}

function matchesEvent(e, targetNormalized) {
  const codeNorm = normalizeKeyName(e.code);
  const keyNorm = normalizeKeyName(e.key);
  return codeNorm === targetNormalized || keyNorm === targetNormalized;
}

function formatKeyDisplay(e) {
  if (e.code === 'Space') return 'Space';
  if (e.code.startsWith('Key') && e.code.length === 4) return e.code.slice(3);
  return e.key.length === 1 ? e.key.toUpperCase() : e.code || e.key;
}

/**
 * Track live keyboard presses for robot script keyboard.* commands
 * and optionally forward KEY_DOWN / KEY_UP events to the ESP8266 board.
 */
export function useKeyboardInput(active, { forwardRemote = false, onRemoteKeyDown, onRemoteKeyUp } = {}) {
  const [lastKey, setLastKey] = useState('');
  const pressedSetRef = useRef(new Set());
  const lastKeyRef = useRef('');
  const waitersRef = useRef([]);
  const remoteRef = useRef({ forwardRemote, onRemoteKeyDown, onRemoteKeyUp });
  remoteRef.current = { forwardRemote, onRemoteKeyDown, onRemoteKeyUp };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

      const display = formatKeyDisplay(e);
      const normKey = normalizeKeyName(e.key);
      const normCode = normalizeKeyName(e.code);
      pressedSetRef.current.add(normKey);
      pressedSetRef.current.add(normCode);
      lastKeyRef.current = display;
      setLastKey(display);

      if (!e.repeat && remoteRef.current.forwardRemote) {
        remoteRef.current.onRemoteKeyDown?.(display);
      }

      if (active && waitersRef.current.length > 0) {
        const remaining = [];
        for (const waiter of waitersRef.current) {
          if (!waiter.target || matchesEvent(e, waiter.target)) {
            waiter.resolve(display);
          } else {
            remaining.push(waiter);
          }
        }
        waitersRef.current = remaining;
      }
    };

    const onKeyUp = (e) => {
      const display = formatKeyDisplay(e);
      pressedSetRef.current.delete(normalizeKeyName(e.key));
      pressedSetRef.current.delete(normalizeKeyName(e.code));

      if (remoteRef.current.forwardRemote && !['INPUT', 'TEXTAREA'].includes(e.target.tagName)) {
        remoteRef.current.onRemoteKeyUp?.(display);
      }
    };

    const onBlur = () => {
      pressedSetRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [active]);

  const isPressed = useCallback((keyName) => {
    return pressedSetRef.current.has(normalizeKeyName(keyName));
  }, []);

  const getLast = useCallback(() => lastKeyRef.current, []);

  const waitForKey = useCallback((targetKey, signal) => {
    const target = targetKey ? normalizeKeyName(targetKey) : '';
    return new Promise((resolve) => {
      if (signal?.aborted) {
        resolve('');
        return;
      }
      const entry = {
        target,
        resolve: (val) => {
          signal?.removeEventListener('abort', onAbort);
          resolve(val);
        },
      };
      const onAbort = () => {
        waitersRef.current = waitersRef.current.filter((w) => w !== entry);
        resolve('');
      };
      signal?.addEventListener('abort', onAbort, { once: true });
      waitersRef.current.push(entry);
    });
  }, []);

  return { lastKey, isPressed, getLast, waitForKey };
}
