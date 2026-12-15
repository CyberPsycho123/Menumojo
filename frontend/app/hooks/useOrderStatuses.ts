"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  isOrderStatus,
  orderStatusStorageKey,
  type OrderStatus,
} from "../data/orders";

const storageErrorSnapshot = "!storage-error";
const orderStatusChangeEvent = "menumojo-order-status-change";

function subscribe(onStoreChange: () => void): () => void {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(orderStatusChangeEvent, onStoreChange);

  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(orderStatusChangeEvent, onStoreChange);
  };
}

export function useOrderStatuses(orderIds: string[]): {
  statuses: Partial<Record<string, OrderStatus>>;
  hasStorageError: boolean;
} {
  const idsKey = orderIds.join("|");
  const getSnapshot = useCallback((): string => {
    try {
      return idsKey.split("|").filter(Boolean)
        .map((id) => window.localStorage.getItem(orderStatusStorageKey(id)) ?? "")
        .join("|");
    } catch {
      return storageErrorSnapshot;
    }
  }, [idsKey]);
  const getServerSnapshot = useCallback(() => idsKey.split("|").map(() => "").join("|"), [idsKey]);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (snapshot === storageErrorSnapshot) {
    return { statuses: {}, hasStorageError: true };
  }

  const statuses: Partial<Record<string, OrderStatus>> = {};
  snapshot.split("|").forEach((value, index) => {
    const orderId = idsKey.split("|")[index];
    if (orderId && isOrderStatus(value)) {
      statuses[orderId] = value;
    }
  });

  return { statuses, hasStorageError: false };
}

export function saveOrderStatus(orderId: string, status: OrderStatus): void {
  window.localStorage.setItem(orderStatusStorageKey(orderId), status);
  window.dispatchEvent(new Event(orderStatusChangeEvent));
}
