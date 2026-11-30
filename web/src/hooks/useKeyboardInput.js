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
  const code = e.code || '';
  const key = e.key || '';
  if (code === 'Space') return 'Space';
  if (code.startsWith('Key') && code.length === 4) return code.slice(3);
  return key.length === 1 ? key.toUpperCase() : code || key;
}

function isEditableTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target.isContentEditable);
}

/**
 * Track live keyboard presses across the whole window for robot script keyboard.* commands
 * and optionally forward KEY_DOWN / KEY_UP events to the ESP8266 board.
 */
export function useKeyboardInput(active, { forwardRemote = false, onRemoteKeyDown, onRemoteKeyUp } = {}) {
  const [lastKey, setLastKey] = useState('');
  const pressedSetRef = useRef(new Set());
  const remotePressedRef = useRef(new Map());
  const lastKeyRef = useRef('');
  const waitersRef = useRef([]);
  const remoteRef = useRef({ forwardRemote, onRemoteKeyDown, onRemoteKeyUp });
  remoteRef.current = { forwardRemote, onRemoteKeyDown, onRemoteKeyUp };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (isEditableTarget(e.target)) return;

      const display = formatKeyDisplay(e);
      const normKey = normalizeKeyName(e.key);
      const normCode = normalizeKeyName(e.code);

      if ((active || remoteRef.current.forwardRemote) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.code === 'Space' || e.code?.startsWith('Arrow') || active) {
          e.preventDefault();
        }
      }

      if (normKey) pressedSetRef.current.add(normKey);
      if (normCode) pressedSetRef.current.add(normCode);
      lastKeyRef.current = display;
      setLastKey(display);

      if (!e.repeat && remoteRef.current.forwardRemote) {
        const trackKey = normCode || normKey;
        if (trackKey) remotePressedRef.current.set(trackKey, display);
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
      const normKey = normalizeKeyName(e.key);
      const normCode = normalizeKeyName(e.code);
      pressedSetRef.current.delete(normKey);
      pressedSetRef.current.delete(normCode);

      const trackKey = normCode || normKey;
      const wasRemotePressed = trackKey ? remotePressedRef.current.has(trackKey) : false;
      if (trackKey) remotePressedRef.current.delete(trackKey);

      if (wasRemotePressed || (remoteRef.current.forwardRemote && !isEditableTarget(e.target))) {
        remoteRef.current.onRemoteKeyUp?.(display);
      }
    };

    const onBlur = () => {
      pressedSetRef.current.clear();
      if (remotePressedRef.current.size > 0) {
        for (const display of remotePressedRef.current.values()) {
          remoteRef.current.onRemoteKeyUp?.(display);
        }
        remotePressedRef.current.clear();
      }
    };

    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('keyup', onKeyUp, { capture: true });
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keyup', onKeyUp, { capture: true });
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
