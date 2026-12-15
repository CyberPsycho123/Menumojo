export type OrderStatus = "Preparing" | "On the way" | "Delivered" | "Cancelled";

export type OrderItem = {
  name: string;
  quantity: number;
  unitPrice: number;
};

export type Order = {
  _id: string;
  restaurant: string;
  username: string;
  phonenumber: string;
  image: string;
  placedAt: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  tax: number;
  total: number;
  paymentMethod: string;
  deliveryAddress: string;
};

export const orderStatusStorageKey = (orderId: string): string =>
  `menumojo-order-status-${orderId}`;

export function isOrderStatus(value: string): value is OrderStatus {
  return (
    value === "Preparing" ||
    value === "On the way" ||
    value === "Delivered" ||
    value === "Cancelled"
  );
}
