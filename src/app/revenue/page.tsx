'use client';

import { useEffect, useState } from 'react';
import {
  getRecentOrders,
  getAllProducts,
  getRevenueConfig,
  saveRevenueConfig,
  Order,
  Product,
  RevenueConfig,
} from '@/lib/db';
import { computeBreakdown } from './revenueHelpers';
import styles from './revenue.module.css';

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export default function RevenuePage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [revenueConfig, setRevenueConfig] = useState<RevenueConfig>({});
  const [localConfig, setLocalConfig] = useState<RevenueConfig>({});
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Month/year filter state
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  // Year options (past few years and next few)
  const years = Array.from({ length: 6 }, (_, i) => now.getFullYear() - 3 + i);

  async function loadData() {
    try {
      setLoading(true);
      // Fetch 500 recent orders, all products, and current revenue config
      const [fetchedOrders, fetchedProducts, fetchedConfig] = await Promise.all([
        getRecentOrders(500),
        getAllProducts(),
        getRevenueConfig(),
      ]);
      setOrders(fetchedOrders);
      setProducts(fetchedProducts);
      setRevenueConfig(fetchedConfig);
      setLocalConfig(fetchedConfig);
    } catch (err: any) {
      setError(err.message || 'Failed to load revenue data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handlePriceChange = (productId: string, variantLabel: string, val: number) => {
    const key = `${productId}_${variantLabel}`;
    setLocalConfig(prev => ({
      ...prev,
      [key]: val,
    }));
  };

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      const res = await saveRevenueConfig(localConfig);
      if (res.success) {
        setRevenueConfig(localConfig);
        alert('Revenue settings saved successfully!');
      } else {
        alert(res.error || 'Failed to save settings.');
      }
    } catch (err: any) {
      alert(err.message || 'An error occurred.');
    } finally {
      setSaving(false);
    }
  };

  // Compute breakdown in-memory
  const breakdownRows = computeBreakdown(
    orders,
    products,
    revenueConfig,
    selectedMonth,
    selectedYear
  );

  const totalBreakdownRevenue = breakdownRows.reduce((acc, curr) => acc + curr.totalRevenue, 0);
  const totalUnitsSold = breakdownRows.reduce((acc, curr) => acc + curr.unitsSold, 0);

  return (
    <div className={styles.container}>
      {/* Header */}
      <div>
        <h1 className="font-montserrat text-3xl font-bold text-[#8B1A1A] dark:text-[#C9A84C]">
          Revenue & Financials
        </h1>
        <p className="text-sm text-[#6E5F5A] dark:text-[#B0BEC5] mt-1">
          Configure unit revenue profiles and view financial breakdowns of completed orders.
        </p>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="bg-[#FFEBEE] dark:bg-[#D32F2F]/20 border border-[#C62828] dark:border-[#D32F2F] text-[#C62828] dark:text-[#FFEBEE] px-4 py-3 rounded-lg text-sm font-medium">
          ⚠️ {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#C9A84C]"></div>
        </div>
      ) : (
        <>
          {/* Section 1: Revenue Settings (Desktop-Only / Admin Panel Layout) */}
          <div className={styles.section}>
            <div className="flex items-center justify-between border-b border-[#E6DDD0] dark:border-[#C9A84C]/20 pb-3 mb-6">
              <div>
                <h2 className="font-montserrat text-lg font-bold text-[#8B1A1A] dark:text-[#C9A84C]">
                  Revenue Settings
                </h2>
                <p className="text-xs text-[#6E5F5A] dark:text-[#B0BEC5]">
                  Configure the revenue (earnings) per unit for each product variant.
                </p>
              </div>
              <button
                onClick={handleSaveConfig}
                disabled={saving}
                className="px-4 py-2 bg-[#8B1A1A] hover:bg-[#661010] text-white font-semibold text-sm rounded-lg transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>

            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Product Name</th>
                    <th>Variant Label</th>
                    <th>Unit</th>
                    <th>Revenue Per Unit (₱)</th>
                  </tr>
                </thead>
                <tbody>
                  {products.flatMap(product =>
                    product.variants?.map((variant, idx) => {
                      const configKey = `${product.id}_${variant.label}`;
                      const currentVal = localConfig[configKey] !== undefined ? localConfig[configKey] : 0;
                      return (
                        <tr key={`${product.id}-${variant.label}`}>
                          {idx === 0 ? (
                            <td
                              rowSpan={product.variants.length}
                              className="font-semibold align-top border-r border-[#E6DDD0] dark:border-[#C9A84C]/10 pr-4"
                            >
                              {product.name}
                            </td>
                          ) : null}
                          <td className="text-[#6E5F5A] dark:text-[#B0BEC5]">{variant.label}</td>
                          <td className="text-xs text-[#6E5F5A] dark:text-[#B0BEC5]">{variant.unit}</td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              value={currentVal || ''}
                              onChange={(e) =>
                                handlePriceChange(product.id, variant.label, Number(e.target.value))
                              }
                              className={styles.input}
                              placeholder="0"
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 2: Revenue Breakdown */}
          <div className={styles.section}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#E6DDD0] dark:border-[#C9A84C]/20 pb-3 mb-6 gap-4">
              <div>
                <h2 className="font-montserrat text-lg font-bold text-[#8B1A1A] dark:text-[#C9A84C]">
                  Revenue Breakdown
                </h2>
                <p className="text-xs text-[#6E5F5A] dark:text-[#B0BEC5]">
                  Financial performance details grouped by product variant.
                </p>
              </div>

              {/* Filters */}
              <div className="flex items-center gap-3">
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="px-3 py-2 border border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-white dark:bg-[#1A1514] rounded-lg text-xs outline-none focus:border-[#C9A84C] text-[#2E2522] dark:text-white"
                >
                  {MONTHS.map(m => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="px-3 py-2 border border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-white dark:bg-[#1A1514] rounded-lg text-xs outline-none focus:border-[#C9A84C] text-[#2E2522] dark:text-white"
                >
                  {years.map(y => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Total summary boxes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="p-4 bg-[#FAF9F6] dark:bg-white/5 border border-[#E6DDD0] dark:border-[#C9A84C]/10 rounded-xl">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5]">
                  Units Sold (Completed)
                </span>
                <span className="text-2xl font-bold font-montserrat mt-1 block">
                  {totalUnitsSold} units
                </span>
              </div>
              <div className="p-4 bg-[#FAF9F6] dark:bg-white/5 border border-[#E6DDD0] dark:border-[#C9A84C]/10 rounded-xl">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5]">
                  Total Segment Revenue
                </span>
                <span className="text-2xl font-bold font-montserrat text-[#388E3C] dark:text-[#81C784] mt-1 block">
                  ₱{totalBreakdownRevenue.toLocaleString('en-US')}
                </span>
              </div>
            </div>

            {/* Breakdown Table */}
            <div className={styles.tableContainer}>
              {breakdownRows.length === 0 ? (
                <div className="text-center py-12 text-[#6E5F5A] dark:text-[#B0BEC5] italic">
                  No completed orders found for this segment.
                </div>
              ) : (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Product Name</th>
                      <th>Variant Label</th>
                      <th>Units Sold</th>
                      <th>Revenue Per Unit</th>
                      <th>Total Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {breakdownRows.map((row, idx) => (
                      <tr key={`${row.productName}-${row.variantLabel}-${idx}`}>
                        <td className="font-semibold">{row.productName}</td>
                        <td className="text-[#6E5F5A] dark:text-[#B0BEC5]">{row.variantLabel}</td>
                        <td>{row.unitsSold}</td>
                        <td>₱{row.revenuePerUnit.toLocaleString('en-US')}</td>
                        <td className="font-bold text-[#8B1A1A] dark:text-[#C9A84C]">
                          ₱{row.totalRevenue.toLocaleString('en-US')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
