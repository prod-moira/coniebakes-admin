import { Order } from '@/lib/db';

export function filterOrdersByDate(orders: Order[], date: string): Order[] {
  return orders.filter(order => order.deliveryDate === date);
}

export function datesWithOrders(orders: Order[]): Set<string> {
  const dates = new Set<string>();
  orders.forEach(order => {
    if (order.deliveryDate) {
      dates.add(order.deliveryDate);
    }
  });
  return dates;
}
