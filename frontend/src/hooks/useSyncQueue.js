import { useCallback, useEffect, useRef, useState } from "react";

const QUEUE_STORAGE_KEY = "dinesync_sync_queue_v1";
const APPLIED_STORAGE_KEY = "dinesync_applied_keys_v1";

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Simulated offline-first cloud sync queue with idempotency keys.
 * - Listens to browser online/offline events
 * - Allows manual offline toggle for testing during service demos
 * - Ensures every queued decision is applied exactly once on reconnect
 */
export function useSyncQueue(onApplyAction, onNotify) {
  const [networkOnline, setNetworkOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [syncState, setSyncState] = useState("synced"); // "synced" | "offline" | "syncing"
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date());
  const [queue, setQueue] = useState(() => readJson(QUEUE_STORAGE_KEY, []));
  const appliedRef = useRef(new Set(readJson(APPLIED_STORAGE_KEY, [])));
  const flushingRef = useRef(false);

  const isOnline = networkOnline && !simulatedOffline;

  useEffect(() => {
    try {
      window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
    } catch {
      // Ignore storage quota issues in restricted browsers
    }
  }, [queue]);

  const persistApplied = useCallback(() => {
    try {
      window.localStorage.setItem(
        APPLIED_STORAGE_KEY,
        JSON.stringify(Array.from(appliedRef.current).slice(-200))
      );
    } catch {
      // Ignore storage errors
    }
  }, []);

  const flushQueue = useCallback(async () => {
    if (flushingRef.current || queue.length === 0) {
      setSyncState("synced");
      return;
    }

    flushingRef.current = true;
    setSyncState("syncing");

    // Simulate network round-trip acknowledgment
    await new Promise((resolve) => setTimeout(resolve, 850));

    let appliedCount = 0;
    queue.forEach((item) => {
      if (!appliedRef.current.has(item.idempotencyKey)) {
        appliedRef.current.add(item.idempotencyKey);
        onApplyAction(item);
        appliedCount += 1;
      }
    });

    persistApplied();
    setQueue([]);
    flushingRef.current = false;
    setLastSyncedAt(new Date());
    setSyncState("synced");

    if (appliedCount > 0) {
      onNotify?.(
        appliedCount === 1
          ? "1 queued action synced once."
          : `${appliedCount} queued actions synced once.`
      );
    }
  }, [queue, onApplyAction, onNotify, persistApplied]);

  useEffect(() => {
    const handleOnline = () => setNetworkOnline(true);
    const handleOffline = () => setNetworkOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!isOnline) {
      setSyncState("offline");
    } else if (queue.length > 0) {
      flushQueue();
    } else {
      setSyncState("synced");
    }
  }, [isOnline, queue.length, flushQueue]);

  const dispatchAction = useCallback(
    (action) => {
      const idempotencyKey =
        action.idempotencyKey ||
        `idem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      if (!isOnline) {
        setQueue((prev) => {
          // Deduplicate same orderId + type while offline
          if (
            prev.some(
              (item) =>
                item.idempotencyKey === idempotencyKey ||
                (item.orderId === action.orderId && item.type === action.type)
            )
          ) {
            return prev;
          }
          return [...prev, { ...action, idempotencyKey, queuedAt: new Date().toISOString() }];
        });
        onNotify?.(`Offline: ${action.orderId} saved as Pending sync.`);
        return { queued: true, idempotencyKey };
      }

      if (appliedRef.current.has(idempotencyKey)) {
        return { queued: false, duplicate: true, idempotencyKey };
      }

      appliedRef.current.add(idempotencyKey);
      persistApplied();
      onApplyAction({ ...action, idempotencyKey });
      return { queued: false, idempotencyKey };
    },
    [isOnline, onApplyAction, onNotify, persistApplied]
  );

  const toggleSimulatedOffline = useCallback(() => {
    setSimulatedOffline((prev) => !prev);
  }, []);

  const isOrderPendingSync = useCallback(
    (orderId) => queue.some((item) => item.orderId === orderId),
    [queue]
  );

    return {
    isOnline,
    simulatedOffline,
    syncState,
    lastSyncedAt,
    pendingCount: queue.length,
    queue,
    dispatchAction,
    flushQueue,
    toggleSimulatedOffline,
    isOrderPendingSync,
  };
}
