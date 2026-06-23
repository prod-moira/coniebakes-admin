import { Order, Product, RevenueConfig } from '@/lib/db';

export interface BreakdownRow {
  productName: string;
  variantLabel: string;
  unitsSold: number;
  revenuePerUnit: number;
  totalRevenue: number;
}

export function computeBreakdown(
  orders: Order[],
  products: Product[],
  revenueConfig: RevenueConfig,
  month: number, // 1-indexed (1-12)
  year: number
): BreakdownRow[] {
  const monthStr = `${year}-${String(month).padStart(2, '0')}`;
  
  // Filter completed orders in the selected month
  const filteredOrders = orders.filter(order => {
    return (
      order.status === 'confirmed' &&
      order.deliveryDate &&
      order.deliveryDate.startsWith(monthStr)
    );
  });

  // Aggregate units sold by productName and variantLabel
  const salesMap: Record<string, number> = {};
  filteredOrders.forEach(order => {
    order.items.forEach(item => {
      const key = `${item.productName}::${item.variantLabel}`;
      salesMap[key] = (salesMap[key] || 0) + item.quantity;
    });
  });

  const rows: BreakdownRow[] = [];
  const processedKeys = new Set<string>();

  // First, populate all variants from the products list
  products.forEach(product => {
    product.variants?.forEach(variant => {
      const salesKey = `${product.name}::${variant.label}`;
      const unitsSold = salesMap[salesKey] || 0;
      processedKeys.add(salesKey);

      const configKey = `${product.id}_${variant.label}`;
      const revenuePerUnit = revenueConfig[configKey] || 0;

      rows.push({
        productName: product.name,
        variantLabel: variant.label,
        unitsSold,
        revenuePerUnit,
        totalRevenue: unitsSold * revenuePerUnit,
      });
    });
  });

  // Then, add any remaining sales (e.g. addons or deleted products)
  Object.keys(salesMap).forEach(salesKey => {
    if (!processedKeys.has(salesKey)) {
      const [pName, vLabel] = salesKey.split('::');
      const unitsSold = salesMap[salesKey];
      // Try to find if there is a config key under some matching ID or just check if it exists in config
      // Since we don't have the ID, we can try to guess it, or look for any key ending with `_${vLabel}`
      // Or just look up using a constructed key if they were stored differently.
      // Usually, config key format is `${productId}_${variantLabel}`.
      // We can default to 0 if not found.
      let revenuePerUnit = 0;
      // Search config for keys that end with `_${vLabel}` or try to match
      const configEntries = Object.entries(revenueConfig);
      const matched = configEntries.find(([k]) => k.endsWith(`_${vLabel}`));
      if (matched) {
        revenuePerUnit = matched[1];
      }

      rows.push({
        productName: pName,
        variantLabel: vLabel,
        unitsSold,
        revenuePerUnit,
        totalRevenue: unitsSold * revenuePerUnit,
      });
    }
  });

  return rows;
}
