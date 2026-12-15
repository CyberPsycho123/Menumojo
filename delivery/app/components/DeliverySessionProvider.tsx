"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

export type DeliveryPerson = { username: string; email: string };
export type DeliveryOrder = {
  _id: string;
  placedAt: string;
  status: "Preparing" | "On the way" | "Delivered" | "Cancelled";
  restaurant: string;
  customerName: string;
  customerPhone: string;
  items: Array<{ name: string; quantity: number }>;
  total: number;
  deliveryAddress: string;
  paymentMethod: string;
};

export type DeliveryOrdersResponse = {
  success?: boolean;
  message?: string;
  person?: DeliveryPerson;
  orders?: DeliveryOrder[];
};

type DeliverySession = {
  person: DeliveryPerson | null;
  orders: DeliveryOrder[];
  email: string;
  setSession: (person: DeliveryPerson, orders: DeliveryOrder[], email: string) => void;
  setOrders: (orders: DeliveryOrder[]) => void;
  clearSession: () => void;
};

const DeliverySessionContext = createContext<DeliverySession | null>(null);

export function DeliverySessionProvider({ children }: { children: ReactNode }) {
  const [person, setPerson] = useState<DeliveryPerson | null>(null);
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [email, setEmail] = useState("");

  const setSession = useCallback((nextPerson: DeliveryPerson, nextOrders: DeliveryOrder[], nextEmail: string) => {
    setPerson(nextPerson);
    setOrders(nextOrders);
    setEmail(nextEmail);
  }, []);

  const clearSession = useCallback(() => {
    setPerson(null);
    setOrders([]);
    setEmail("");
  }, []);

  return (
    <DeliverySessionContext.Provider value={{ person, orders, email, setSession, setOrders, clearSession }}>
      {children}
    </DeliverySessionContext.Provider>
  );
}

export function useDeliverySession(): DeliverySession {
  const context = useContext(DeliverySessionContext);
  if (!context) throw new Error("useDeliverySession must be used within DeliverySessionProvider.");
  return context;
}
