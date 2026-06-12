'use client';

import { useEffect, useState } from 'react';
import { getRecentOrders, updateOrderStatus, Order } from '@/lib/db';
import { filterOrdersByDate, datesWithOrders } from './orderHelpers';
import { ClipboardList } from 'lucide-react';
import styles from './orders.module.css';
import Papa from 'papaparse';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'confirmed' | 'cancelled'>('all');

  // Calendar state
  const now = new Date();
  const [currentYear, setCurrentYear] = useState(now.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(now.getMonth()); // 0-11

  async function fetchOrders() {
    try {
      setLoading(true);
      const data = await getRecentOrders(100);
      setOrders(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
  }, []);

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  // Generate days in month
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();

  // Create calendar cells
  const calendarCells: (number | null)[] = [];
  for (let i = 0; i < firstDayIndex; i++) {
    calendarCells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    calendarCells.push(d);
  }

  // Group dates with orders
  const activeDates = datesWithOrders(orders);

  // Filter orders for the selected date or list all if none selected
  const filteredOrders = (selectedDate
    ? filterOrdersByDate(orders, selectedDate)
    : orders
  ).filter(order => statusFilter === 'all' || order.status === statusFilter);

  const handleDateClick = (day: number) => {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setSelectedDate(prev => prev === dateStr ? null : dateStr);
  };

  const handleExportCSV = () => {
    if (orders.length === 0) return;
    const exportData = orders.map(order => ({
      'Order ID': order.id,
      'Customer Name': order.customerName,
      'Phone': order.phoneNumber,
      'Social URL': order.socialUrl,
      'Address': order.address,
      'Delivery Date': order.deliveryDate,
      'Items': order.items.map(item => `${item.productName} (${item.variantLabel}) x${item.quantity}`).join(', '),
      'Total': order.total,
      'Status': order.status,
    }));

    const csv = Papa.unparse(exportData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    link.href = url;
    link.setAttribute('download', `coniebakes-orders-${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleUpdateStatus = async (status: 'pending' | 'confirmed' | 'cancelled') => {
    if (!selectedOrder) return;
    try {
      const res = await updateOrderStatus(selectedOrder.id, status);
      if (res.success) {
        // Refresh local state
        const updated = orders.map(o => o.id === selectedOrder.id ? { ...o, status } : o);
        setOrders(updated);
        setSelectedOrder({ ...selectedOrder, status });
      } else {
        alert(res.error || 'Failed to update order status.');
      }
    } catch (err: any) {
      alert(err.message || 'An error occurred.');
    }
  };

  const handleCancelOrder = async () => {
    if (!selectedOrder) return;
    if (confirm('Are you sure you want to cancel this order?')) {
      await handleUpdateStatus('cancelled');
    }
  };

  return (
    <div className={styles.container}>
      {/* Header and Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-montserrat text-3xl font-bold text-[#8B1A1A] dark:text-[#C9A84C]">
            Orders & Calendar
          </h1>
          <p className="text-sm text-[#6E5F5A] dark:text-[#B0BEC5]">
            Manage delivery schedules, order confirmations, and status updates.
          </p>
        </div>
        <div>
          <button
            onClick={handleExportCSV}
            disabled={orders.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#8B1A1A] dark:bg-[#C9A84C] text-white dark:text-black font-semibold rounded-lg text-sm hover:bg-[#A68635] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
          Export CSV
          </button>
        </div>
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
        <div className={styles.splitLayout}>
          {/* Calendar on the Left */}
          <div className={`${styles.calendarSection} bg-white dark:bg-[#1A1514] border border-[#E6DDD0] dark:border-[#C9A84C]/20 rounded-xl p-6 shadow-sm`}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-montserrat text-lg font-bold text-[#8B1A1A] dark:text-[#C9A84C]">
                {MONTH_NAMES[currentMonth]} {currentYear}
              </h2>
              <div className="flex gap-2">
                <button
                  onClick={handlePrevMonth}
                  className="p-2 border border-[#E6DDD0] dark:border-[#C9A84C]/20 rounded-lg text-[#2E2522] dark:text-[#ECEFF1] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  ◀
                </button>
                <button
                  onClick={handleNextMonth}
                  className="p-2 border border-[#E6DDD0] dark:border-[#C9A84C]/20 rounded-lg text-[#2E2522] dark:text-[#ECEFF1] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  ▶
                </button>
              </div>
            </div>

            {/* Weekday headers */}
            <div className="grid grid-cols-7 gap-1 text-center font-montserrat text-xs text-[#6E5F5A] dark:text-[#B0BEC5] py-2 border-b border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-black/5 dark:bg-white/5">
              {WEEKDAYS.map(d => (
                <div key={d}>{d}</div>
              ))}
            </div>

            {/* Grid days */}
            <div className={styles.calendarGrid}>
            {calendarCells.map((day, idx) => {
              if (day === null) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="aspect-ratio min-h-[50px]"
                  />
                );
              }

              const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

              // Map lookup with safe fallback
              const dayData = activeDates.get(dateStr) ?? {
                confirmed: 0,
                pending: 0,
                cancelled: 0,
              };

              // Boolean flags
              const hasConfirmed = dayData.confirmed > 0;
              const hasPending = dayData.pending > 0;
              const hasCancelled = dayData.cancelled > 0;

              const hasOrders = hasConfirmed || hasPending || hasCancelled;

              const isSelected = selectedDate === dateStr;

              const isToday =
                now.getDate() === day &&
                now.getMonth() === currentMonth &&
                now.getFullYear() === currentYear;

              return (
                <div
                  key={`day-${day}`}
                  onClick={() => handleDateClick(day)}
                  className={`${styles.calendarDay} ${
                    isSelected ? styles.selectedDay : ''
                  } ${isToday ? styles.today : ''}`}
                >
                  <span className="text-xs font-semibold">{day}</span>

                  {/* dots */}
                  {hasOrders && (
                    <div className={styles.dotContainer}>
                      {hasPending && (
                        <div className={styles.dotPending} />
                      )}

                      {hasConfirmed && (
                        <div className={styles.dotConfirmed} />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            </div>
          </div>

          {/* Orders sidebar on the Right */}
          <div className={styles.sidebarSection}>
            <div className="bg-white dark:bg-[#1A1514] border border-[#E6DDD0] dark:border-[#C9A84C]/20 rounded-xl p-6 shadow-sm min-h-[400px] flex flex-col">
              <div className="flex items-center justify-between border-b border-[#E6DDD0] dark:border-[#C9A84C]/20 pb-3 mb-4">
                <h2 className="font-montserrat text-lg font-bold text-[#8B1A1A] dark:text-[#C9A84C]">
                  {selectedDate ? `Orders for ${selectedDate}` : 'All Recent Orders'}
                </h2>
                <span className="text-xs font-bold bg-[#E6DDD0] dark:bg-[#C9A84C]/10 text-[#2E2522] dark:text-[#C9A84C] px-2.5 py-1 rounded-full">
                  {filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'}
                </span>
              </div>

              <div className="flex gap-1  mb-4">
                {(['all', 'pending', 'confirmed', 'cancelled'] as const).map(status => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={[
                      'font-montserrat mr-1 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-colors',
                      statusFilter === status
                        ? 'bg-[#8B1A1A] text-white dark:bg-[#C9A84C]  dark:text-black'
                        : 'bg-[#E6DDD0] dark:bg-white/5 text-[#6E5F5A] dark:text-[#B0BEC5] hover:bg-[#C9A84C]/20',
                    ].join(' ')}
                  >
                    {status === 'all' ? 'All' : status}
                  </button>
                ))}
              </div>

              {filteredOrders.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-[#6E5F5A] dark:text-[#B0BEC5] py-12">
                  <ClipboardList className="w-10 h-10 mb-2 text-[#6E5F5A] dark:text-[#B0BEC5]" />
                  <p className="text-sm font-semibold">No orders scheduled</p>
                </div>
              ) : (
                <div className="space-y-4 flex-1 overflow-y-auto pr-1">
                  {filteredOrders.map(order => {
                    const statusClass =
                      order.status === 'confirmed'
                        ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                        : order.status === 'cancelled'
                        ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';

                    return (
                      <div
                        key={order.id}
                        onClick={() => setSelectedOrder(order)}
                        className="p-4 border border-[#E6DDD0] dark:border-[#C9A84C]/20 rounded-lg cursor-pointer transition-all duration-200 hover:border-[#C9A84C] hover:bg-[#FAF9F6]/50 dark:hover:bg-white/5"
                      >
                        <div className="font-montserrat flex justify-between items-start mb-2">
                          <h3 className="font-semibold text-sm text-[#2E2522] dark:text-[#ECEFF1] truncate max-w-[150px]">
                            {order.customerName}
                          </h3>
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${statusClass}`}>
                            {order.status}
                          </span>
                        </div>
                        <div className="flex font-bold justify-between items-center text-xs text-[#6E5F5A] dark:text-[#B0BEC5]">
                          <span>{order.deliveryDate}</span>
                          <span className="font-montserrat font-bold text-sm text-[#8B1A1A] dark:text-[#C9A84C]">
                            ₱{order.total.toLocaleString('en-US')}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-[#1A1514] border border-[#C9A84C] rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6DDD0] dark:border-[#C9A84C]/20">
              <h3 className="font-montserrat text-lg font-bold text-[#8B1A1A] dark:text-[#C9A84C]">
                Order Details
              </h3>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-[#6E5F5A] dark:text-[#B0BEC5] hover:text-[#2E2522] dark:hover:text-white transition-colors text-2xl"
              >
                &times;
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 text-sm text-[#2E2522] dark:text-[#ECEFF1]">
              {/* Customer details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 ">
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5]">
                    Customer Name
                  </span>
                  <span className="font-semibold text-base">{selectedOrder.customerName}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5]">
                    Phone Number
                  </span>
                  <span>{selectedOrder.phoneNumber}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5]">
                    Social URL
                  </span>
                  <a
                    href={selectedOrder.socialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#C9A84C] hover:underline break-all"
                  >
                    {selectedOrder.socialUrl}
                  </a>
                </div>
                {selectedOrder.email && (
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5]">
                      Email
                    </span>
                    <span>{selectedOrder.email}</span>
                  </div>
                )}
                <div className="md:col-span-2">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5]">
                    Address
                  </span>
                  <span>{selectedOrder.address}</span>
                </div>
              </div>

              {/* Delivery and status */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-[#FAF9F6] dark:bg-white/5 rounded-lg border border-[#E6DDD0] dark:border-[#C9A84C]/10">
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5]">
                    Delivery Date
                  </span>
                  <span className="font-semibold">{selectedOrder.deliveryDate}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5]">
                    Delivery Time
                  </span>
                  <span>{selectedOrder.deliveryTime || 'Not Specified'}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5]">
                    Status
                  </span>
                  <span className="font-semibold capitalize">{selectedOrder.status}</span>
                </div>
              </div>

              {/* Items List */}
              <div>
                <h4 className="font-montserrat font-bold text-[#8B1A1A] dark:text-[#C9A84C] mb-3">
                  Items ordered
                </h4>
                <div className="border border-[#E6DDD0] dark:border-[#C9A84C]/20 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#FAF9F6] dark:bg-white/5 border-b border-[#E6DDD0] dark:border-[#C9A84C]/20">
                        <th className="px-4 py-2 text-xs font-bold uppercase text-[#6E5F5A] dark:text-[#B0BEC5]">Item</th>
                        <th className="px-4 py-2 text-xs font-bold uppercase text-[#6E5F5A] dark:text-[#B0BEC5]">Variant</th>
                        <th className="px-4 py-2 text-xs font-bold uppercase text-[#6E5F5A] dark:text-[#B0BEC5] text-center">Qty</th>
                        <th className="px-4 py-2 text-xs font-bold uppercase text-[#6E5F5A] dark:text-[#B0BEC5] text-right">Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.items.map((item, idx) => (
                        <tr key={idx} className="border-b border-[#E6DDD0]/50 dark:border-[#C9A84C]/10">
                          <td className="px-4 py-2 font-semibold">
                            {item.productName}
                            {item.isAddon && (
                              <span className="ml-2 bg-[#C9A84C]/25 text-[#A68635] dark:text-[#C9A84C] text-[9px] font-bold px-1.5 py-0.5 rounded">
                                ADDON
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2 text-[#6E5F5A] dark:text-[#B0BEC5]">
                            {item.variantLabel} {item.unit ? `(${item.unit})` : ''}
                          </td>
                          <td className="px-4 py-2 text-center">{item.quantity}</td>
                          <td className="px-4 py-2 text-right font-semibold">
                            ₱{(item.price * item.quantity).toLocaleString('en-US')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Special instructions */}
              {selectedOrder.specialInstructions && (
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6E5F5A] dark:text-[#B0BEC5] mb-1">
                    Special Instructions
                  </span>
                  <p className="p-3 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-900/50 rounded-lg text-yellow-800 dark:text-yellow-300 italic">
                    "{selectedOrder.specialInstructions}"
                  </p>
                </div>
              )}

              {/* Total */}
              <div className="flex justify-between items-center border-t border-[#E6DDD0] dark:border-[#C9A84C]/20 pt-4">
                <span className="font-montserrat font-bold text-[#8B1A1A] dark:text-[#C9A84C] text-lg">
                  Total Amount
                </span>
                <span className="font-montserrat font-bold text-2xl text-[#8B1A1A] dark:text-[#C9A84C]">
                  ₱{selectedOrder.total.toLocaleString('en-US')}
                </span>
              </div>
            </div>

            {/* Modal Footer (Action buttons) */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-[#E6DDD0] dark:border-[#C9A84C]/20">
              {/* Actions based on current status */}
              {selectedOrder.status === 'pending' && (
                <>
                  <button
                    onClick={() => handleUpdateStatus('confirmed')}
                    className="px-4 py-2 bg-[#388E3C] hover:bg-green-700 text-white font-semibold text-sm rounded-lg transition-colors"
                  >
                    Confirm Order
                  </button>
                  <button
                    onClick={handleCancelOrder}
                    className="px-4 py-2 bg-[#D32F2F] hover:bg-red-700 text-white font-semibold text-sm rounded-lg transition-colors"
                  >
                    Cancel Order
                  </button>
                </>
              )}

              {selectedOrder.status === 'confirmed' && (
                <>
                  <button
                    onClick={() => handleUpdateStatus('pending')}
                    className="px-4 py-2 bg-[#C9A84C] hover:bg-[#A68635] text-white font-semibold text-sm rounded-lg transition-colors"
                  >
                    Revert to Pending
                  </button>
                  <button
                    onClick={handleCancelOrder}
                    className="px-4 py-2 bg-[#D32F2F] hover:bg-red-700 text-white font-semibold text-sm rounded-lg transition-colors"
                  >
                    Cancel Order
                  </button>
                </>
              )}

              {selectedOrder.status === 'cancelled' && (
                <button
                  onClick={() => handleUpdateStatus('pending')}
                  className="px-4 py-2 bg-[#C9A84C] hover:bg-[#A68635] text-white font-semibold text-sm rounded-lg transition-colors"
                >
                  Revert to Pending
                </button>
              )}

              <button
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 bg-[#6E5F5A]/20 hover:bg-[#6E5F5A]/30 text-[#6E5F5A] dark:text-[#B0BEC5] font-semibold text-sm rounded-lg transition-colors border border-transparent dark:border-[#C9A84C]/20"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
