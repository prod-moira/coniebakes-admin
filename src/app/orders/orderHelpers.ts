import { Order } from '@/lib/db';

export function filterOrdersByDate(orders: Order[], date: string): Order[] {
  return orders.filter(order => order.deliveryDate === date);
}

export function datesWithOrders(orders: Order[]) {
  const dates = new Map<
    string,
    { confirmed: number; pending: number; cancelled: number }
  >();

  orders.forEach(order => {
    if (!order.deliveryDate) return;

    const date = order.deliveryDate;

    if (!dates.has(date)) {
      dates.set(date, {
        confirmed: 0,
        pending: 0,
        cancelled: 0,
      });
    }

    const entry = dates.get(date)!;

    switch (order.status) {
      case 'confirmed':
        entry.confirmed += 1;
        break;
      case 'pending':
        entry.pending += 1;
        break;
      case 'cancelled':
        entry.cancelled += 1;
        break;
    }
  });

  return dates;
}
