'use client';

import { useEffect, useState } from 'react';
import { getRecentOrders, Order } from '@/lib/db';
import {
  groupRevenueByMonth,
  groupOrderCountByMonth,
  groupRevenueByProduct,
  groupOrdersByStatus,
  computeStatCards,
} from './dashboardHelpers';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const COLORS = ['#C9A84C', '#8B1A1A', '#388E3C', '#F57C00', '#1976D2', '#7B1FA2'];
const DONUT_COLORS = {
  Pending: '#F57C00',
  Confirmed: '#388E3C',
  Cancelled: '#D32F2F',
};

export default function DashboardPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    async function fetchData() {
      try {
        const data = await getRecentOrders(100);
        setOrders(data);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch dashboard data.');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (!mounted) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#C9A84C]"></div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#C9A84C]"></div>
      </div>
    );
  }

  // Pre-calculate data
  const stats = computeStatCards(orders);
  const revenueByMonth = groupRevenueByMonth(orders);
  const orderCountByMonth = groupOrderCountByMonth(orders);
  const revenueByProduct = groupRevenueByProduct(orders);
  const ordersByStatus = groupOrdersByStatus(orders);

  const totalStatusCount = ordersByStatus.reduce((acc, curr) => acc + curr.value, 0);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="font-montserrat text-3xl font-bold text-[#8B1A1A] dark:text-[#C9A84C]">
          Overview Dashboard
        </h1>
        <p className="text-sm text-[#6E5F5A] dark:text-[#B0BEC5] mt-1">
          Real-time metrics and sales performance analysis.
        </p>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="bg-[#FFEBEE] dark:bg-[#D32F2F]/20 border border-[#C62828] dark:border-[#D32F2F] text-[#C62828] dark:text-[#FFEBEE] px-4 py-3 rounded-lg text-sm font-medium">
          ⚠️ {error}
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-[#1A1514] border border-[#E6DDD0] dark:border-[#C9A84C]/20 rounded-xl p-6 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5]">
              Orders This Month
            </span>
            <span className="block text-4xl font-bold font-montserrat text-[#8B1A1A] dark:text-[#C9A84C] mt-2">
              {stats.totalThisMonth}
            </span>
          </div>
          <span className="block text-xs text-[#6E5F5A] dark:text-[#90A4AE] mt-4">
            Scheduled for current month
          </span>
        </div>

        <div className="bg-white dark:bg-[#1A1514] border border-[#E6DDD0] dark:border-[#C9A84C]/20 rounded-xl p-6 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5]">
              Projected Revenue
            </span>
            <span className="block text-4xl font-bold font-montserrat text-[#8B1A1A] dark:text-[#C9A84C] mt-2">
              ₱{stats.projectedRevenue.toLocaleString('en-US')}
            </span>
          </div>
          <span className="block text-xs text-[#6E5F5A] dark:text-[#90A4AE] mt-4">
            Total amount from current month orders
          </span>
        </div>

        <div className="bg-white dark:bg-[#1A1514] border border-[#E6DDD0] dark:border-[#C9A84C]/20 rounded-xl p-6 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5]">
              Confirmed Orders
            </span>
            <span className="block text-4xl font-bold font-montserrat text-[#388E3C] dark:text-[#81C784] mt-2">
              {stats.confirmedCount}
            </span>
          </div>
          <span className="block text-xs text-[#6E5F5A] dark:text-[#90A4AE] mt-4">
            All-time confirmed orders count
          </span>
        </div>

        <div className="bg-white dark:bg-[#1A1514] border border-[#E6DDD0] dark:border-[#C9A84C]/20 rounded-xl p-6 shadow-sm flex flex-col justify-between transition-all duration-200 hover:shadow-md">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5]">
              Pending Orders
            </span>
            <span className="block text-4xl font-bold font-montserrat text-[#F57C00] dark:text-[#FFB74D] mt-2">
              {stats.pendingCount}
            </span>
          </div>
          <span className="block text-xs text-[#6E5F5A] dark:text-[#90A4AE] mt-4">
            Awaiting confirmation or delivery
          </span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Monthly Revenue Bar Chart */}
        <div className="bg-white dark:bg-[#1A1514] border border-[#E6DDD0] dark:border-[#C9A84C]/20 rounded-xl p-6 shadow-sm flex flex-col min-h-[400px]">
          <h2 className="font-montserrat text-lg font-bold text-[#8B1A1A] dark:text-[#C9A84C] mb-6">
            Monthly Revenue
          </h2>
          <div className="flex-1 flex items-center justify-center">
            {revenueByMonth.length === 0 ? (
              <span className="text-[#6E5F5A] dark:text-[#B0BEC5] text-sm">
                No order data available
              </span>
            ) : (
              <div className="w-full h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueByMonth} margin={{ left: 10, right: 10 }}>
                    <XAxis dataKey="month" stroke="#B0BEC5" style={{ fontSize: 12 }} />
                    <YAxis
                      stroke="#B0BEC5"
                      style={{ fontSize: 12 }}
                      tickFormatter={(v) => `₱${v}`}
                    />
                    <Tooltip
                      formatter={(value) => [`₱${value}`, 'Revenue']}
                      contentStyle={{
                        backgroundColor: '#1A1514',
                        borderColor: '#C9A84C',
                        color: '#ECEFF1',
                      }}
                    />
                    <Bar dataKey="revenue" fill="#C9A84C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Orders per Month Bar Chart */}
        <div className="bg-white dark:bg-[#1A1514] border border-[#E6DDD0] dark:border-[#C9A84C]/20 rounded-xl p-6 shadow-sm flex flex-col min-h-[400px]">
          <h2 className="font-montserrat text-lg font-bold text-[#8B1A1A] dark:text-[#C9A84C] mb-6">
            Orders per Month
          </h2>
          <div className="flex-1 flex items-center justify-center">
            {orderCountByMonth.length === 0 ? (
              <span className="text-[#6E5F5A] dark:text-[#B0BEC5] text-sm">
                No order data available
              </span>
            ) : (
              <div className="w-full h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={orderCountByMonth} margin={{ left: 10, right: 10 }}>
                    <XAxis dataKey="month" stroke="#B0BEC5" style={{ fontSize: 12 }} />
                    <YAxis stroke="#B0BEC5" style={{ fontSize: 12 }} allowDecimals={false} />
                    <Tooltip
                      formatter={(value) => [value, 'Orders']}
                      contentStyle={{
                        backgroundColor: '#1A1514',
                        borderColor: '#C9A84C',
                        color: '#ECEFF1',
                      }}
                    />
                    <Bar dataKey="count" fill="#8B1A1A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Revenue per Product Bar Chart */}
        <div className="bg-white dark:bg-[#1A1514] border border-[#E6DDD0] dark:border-[#C9A84C]/20 rounded-xl p-6 shadow-sm flex flex-col min-h-[400px]">
          <h2 className="font-montserrat text-lg font-bold text-[#8B1A1A] dark:text-[#C9A84C] mb-6">
            Revenue per Product (Completed Orders)
          </h2>
          <div className="flex-1 flex items-center justify-center">
            {revenueByProduct.length === 0 ? (
              <span className="text-[#6E5F5A] dark:text-[#B0BEC5] text-sm">
                No order data available
              </span>
            ) : (
              <div className="w-full h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueByProduct} margin={{ left: 10, right: 10 }}>
                    <XAxis dataKey="name" stroke="#B0BEC5" style={{ fontSize: 10 }} />
                    <YAxis
                      stroke="#B0BEC5"
                      style={{ fontSize: 12 }}
                      tickFormatter={(v) => `₱${v}`}
                    />
                    <Tooltip
                      formatter={(value) => [`₱${value}`, 'Revenue']}
                      contentStyle={{
                        backgroundColor: '#1A1514',
                        borderColor: '#C9A84C',
                        color: '#ECEFF1',
                      }}
                    />
                    <Bar dataKey="revenue" fill="#388E3C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Order Status Distribution Donut Chart */}
        <div className="bg-white dark:bg-[#1A1514] border border-[#E6DDD0] dark:border-[#C9A84C]/20 rounded-xl p-6 shadow-sm flex flex-col min-h-[400px]">
          <h2 className="font-montserrat text-lg font-bold text-[#8B1A1A] dark:text-[#C9A84C] mb-6">
            Order Status Distribution
          </h2>
          <div className="flex-1 flex items-center justify-center">
            {totalStatusCount === 0 ? (
              <span className="text-[#6E5F5A] dark:text-[#B0BEC5] text-sm">
                No order data available
              </span>
            ) : (
              <div className="w-full h-[300px] flex flex-col sm:flex-row items-center justify-center gap-6">
                <div className="w-1/2 h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={ordersByStatus}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {ordersByStatus.map((entry) => (
                          <Cell
                            key={`cell-${entry.name}`}
                            fill={DONUT_COLORS[entry.name as keyof typeof DONUT_COLORS] || '#B0BEC5'}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1A1514',
                          borderColor: '#C9A84C',
                          color: '#ECEFF1',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-col gap-2">
                  {ordersByStatus.map((entry) => (
                    <div key={entry.name} className="flex items-center gap-3">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{
                          backgroundColor:
                            DONUT_COLORS[entry.name as keyof typeof DONUT_COLORS] || '#B0BEC5',
                        }}
                      />
                      <span className="text-sm font-semibold text-[#6E5F5A] dark:text-[#ECEFF1]">
                        {entry.name}: {entry.value} ({((entry.value / totalStatusCount) * 100).toFixed(0)}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
