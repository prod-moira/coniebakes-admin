import { Order } from '@/lib/db';

export function groupRevenueByMonth(orders: Order[]): { month: string; revenue: number }[] {
  const map: Record<string, number> = {};
  orders.forEach(order => {
    if (!order.deliveryDate) return;
    const monthKey = order.deliveryDate.substring(0, 7); // YYYY-MM
    if (!map[monthKey]) {
      map[monthKey] = 0;
    }
    map[monthKey] += order.total;
  });
  
  return Object.keys(map)
    .sort()
    .map(key => {
      const [year, month] = key.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1, 1);
      const monthLabel = date.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      return {
        month: monthLabel,
        revenue: map[key]
      };
    });
}

export function groupOrderCountByMonth(orders: Order[]): { month: string; count: number }[] {
  const map: Record<string, number> = {};
  orders.forEach(order => {
    if (!order.deliveryDate) return;
    const monthKey = order.deliveryDate.substring(0, 7); // YYYY-MM
    if (!map[monthKey]) {
      map[monthKey] = 0;
    }
    map[monthKey] += 1;
  });
  
  return Object.keys(map)
    .sort()
    .map(key => {
      const [year, month] = key.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1, 1);
      const monthLabel = date.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      return {
        month: monthLabel,
        count: map[key]
      };
    });
}

export function groupRevenueByProduct(orders: Order[]): { name: string; revenue: number }[] {
  const map: Record<string, number> = {};
  const completedOrders = orders.filter(o => o.status === 'confirmed');
  completedOrders.forEach(order => {
    order.items.forEach(item => {
      const prodName = item.productName || 'Unknown Product';
      if (!map[prodName]) {
        map[prodName] = 0;
      }
      map[prodName] += (item.price * item.quantity);
    });
  });
  
  return Object.keys(map).map(name => ({
    name,
    revenue: map[name]
  }));
}

export function groupOrdersByStatus(orders: Order[]): { name: string; value: number }[] {
  const map: Record<string, number> = {
    pending: 0,
    confirmed: 0,
    cancelled: 0
  };
  orders.forEach(order => {
    if (order.status in map) {
      map[order.status]++;
    }
  });
  
  return [
    { name: 'Pending', value: map.pending },
    { name: 'Confirmed', value: map.confirmed },
    { name: 'Cancelled', value: map.cancelled }
  ];
}

export function computeStatCards(orders: Order[]): {
  totalThisMonth: number;
  projectedRevenue: number;
  confirmedCount: number;
  pendingCount: number;
} {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
  const currentMonthPrefix = `${currentYear}-${currentMonth}`; // "YYYY-MM"
  
  let totalThisMonth = 0;
  let projectedRevenue = 0;
  let confirmedCount = 0;
  let pendingCount = 0;
  
  orders.forEach(order => {
    if (order.deliveryDate && order.deliveryDate.startsWith(currentMonthPrefix)) {
      totalThisMonth++;
      projectedRevenue += order.total;
    }
    if (order.status === 'confirmed') {
      confirmedCount++;
    } else if (order.status === 'pending') {
      pendingCount++;
    }
  });
  
  return {
    totalThisMonth,
    projectedRevenue,
    confirmedCount,
    pendingCount
  };
}
