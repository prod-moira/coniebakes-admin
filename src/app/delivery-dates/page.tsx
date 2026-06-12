'use client';

import { useEffect, useState } from 'react';
import { getBlockedDatesConfig, saveBlockedDatesConfig, BlockedDatesConfig } from '@/lib/db';
import styles from './delivery-dates.module.css';

const DAYS_OF_WEEK = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];

export default function DeliveryDatesPage() {
  const [config, setConfig] = useState<BlockedDatesConfig>({
    blockedDays: [],
    blockedDates: [],
    overrideDates: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [newBlockedDate, setNewBlockedDate] = useState('');
  const [newOverrideDate, setNewOverrideDate] = useState('');

  async function loadConfig() {
    try {
      setLoading(true);
      const data = await getBlockedDatesConfig();
      setConfig({
        blockedDays: data.blockedDays || [],
        blockedDates: data.blockedDates || [],
        overrideDates: data.overrideDates || [],
      });
    } catch (err: any) {
      setError(err.message || 'Failed to fetch delivery dates configuration.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadConfig();
  }, []);

  const handleToggleWeekday = async (day: number) => {
    const isBlocked = config.blockedDays.includes(day);
    const updatedDays = isBlocked
      ? config.blockedDays.filter(d => d !== day)
      : [...config.blockedDays, day];

    const updatedConfig = { ...config, blockedDays: updatedDays.sort() };
    
    // optimistic update
    setConfig(updatedConfig);

    try {
      const res = await saveBlockedDatesConfig(updatedConfig);
      if (!res.success) {
        alert(res.error || 'Failed to save configuration.');
        loadConfig(); // rollback
      }
    } catch (err: any) {
      alert(err.message || 'An error occurred.');
      loadConfig(); // rollback
    }
  };

  const handleAddBlockedDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlockedDate) return;
    if (config.blockedDates.includes(newBlockedDate)) {
      alert('This date is already blocked.');
      return;
    }

    const updatedDates = [...config.blockedDates, newBlockedDate].sort();
    const updatedConfig = { ...config, blockedDates: updatedDates };
    setConfig(updatedConfig);
    setNewBlockedDate('');

    try {
      const res = await saveBlockedDatesConfig(updatedConfig);
      if (!res.success) {
        alert(res.error || 'Failed to save configuration.');
        loadConfig();
      }
    } catch (err: any) {
      alert(err.message || 'An error occurred.');
      loadConfig();
    }
  };

  const handleRemoveBlockedDate = async (dateToRemove: string) => {
    const updatedDates = config.blockedDates.filter(d => d !== dateToRemove);
    const updatedConfig = { ...config, blockedDates: updatedDates };
    setConfig(updatedConfig);

    try {
      const res = await saveBlockedDatesConfig(updatedConfig);
      if (!res.success) {
        alert(res.error || 'Failed to save configuration.');
        loadConfig();
      }
    } catch (err: any) {
      alert(err.message || 'An error occurred.');
      loadConfig();
    }
  };

  const handleAddOverrideDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOverrideDate) return;
    if (config.overrideDates.includes(newOverrideDate)) {
      alert('This date is already open by override.');
      return;
    }

    const updatedDates = [...config.overrideDates, newOverrideDate].sort();
    const updatedConfig = { ...config, overrideDates: updatedDates };
    setConfig(updatedConfig);
    setNewOverrideDate('');

    try {
      const res = await saveBlockedDatesConfig(updatedConfig);
      if (!res.success) {
        alert(res.error || 'Failed to save configuration.');
        loadConfig();
      }
    } catch (err: any) {
      alert(err.message || 'An error occurred.');
      loadConfig();
    }
  };

  const handleRemoveOverrideDate = async (dateToRemove: string) => {
    const updatedDates = config.overrideDates.filter(d => d !== dateToRemove);
    const updatedConfig = { ...config, overrideDates: updatedDates };
    setConfig(updatedConfig);

    try {
      const res = await saveBlockedDatesConfig(updatedConfig);
      if (!res.success) {
        alert(res.error || 'Failed to save configuration.');
        loadConfig();
      }
    } catch (err: any) {
      alert(err.message || 'An error occurred.');
      loadConfig();
    }
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div>
        <h1 className="font-montserrat text-3xl font-bold text-[#8B1A1A] dark:text-[#C9A84C]">
          Delivery Dates
        </h1>
        <p className="text-sm text-[#6E5F5A] dark:text-[#B0BEC5] mt-1">
          Configure recurring blocked days, single-date closures, and forced-open delivery dates.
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
          {/* Section 1: Recurring Blocked Weekdays */}
          <div className={styles.section}>
            <h2 className="font-montserrat text-lg font-bold text-[#8B1A1A] dark:text-[#C9A84C] mb-2">
              Recurring Blocked Weekdays
            </h2>
            <p className="text-xs text-[#6E5F5A] dark:text-[#B0BEC5] mb-4">
              Select the days of the week when deliveries are consistently unavailable.
            </p>
            <div className={styles.weekdayGrid}>
              {DAYS_OF_WEEK.map(({ value, label }) => {
                const isChecked = config.blockedDays.includes(value);
                return (
                  <div
                    key={value}
                    onClick={() => handleToggleWeekday(value)}
                    className={`${styles.checkboxCard} ${isChecked ? 'border-[#8B1A1A] dark:border-[#C9A84C] bg-[#8B1A1A]/5 dark:bg-[#C9A84C]/5' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}} // handled by click of parent wrapper
                      className="w-4 h-4 text-[#8B1A1A] accent-[#8B1A1A] dark:accent-[#C9A84C] border-gray-300 rounded cursor-pointer"
                    />
                    <span className="text-xs font-semibold select-none">{label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: One-off Blocked Dates */}
          <div className={styles.section}>
            <h2 className="font-montserrat text-lg font-bold text-[#8B1A1A] dark:text-[#C9A84C] mb-2">
              Specific Blocked Dates
            </h2>
            <p className="text-xs text-[#6E5F5A] dark:text-[#B0BEC5] mb-4">
              Add individual dates when the bakery will be closed or deliveries are paused.
            </p>

            <form onSubmit={handleAddBlockedDate} className="flex gap-3 max-w-md mb-6">
              <input
                type="date"
                value={newBlockedDate}
                onChange={(e) => setNewBlockedDate(e.target.value)}
                required
                className="px-3 py-2 border border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-white dark:bg-[#1A1514] rounded-lg text-sm outline-none focus:border-[#C9A84C] flex-1 text-[#2E2522] dark:text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#8B1A1A] hover:bg-[#661010] text-white font-semibold text-sm rounded-lg transition-colors"
              >
                Block Date
              </button>
            </form>

            <div className={styles.listGrid}>
              {config.blockedDates.length === 0 ? (
                <span className="text-xs text-[#6E5F5A] dark:text-[#B0BEC5] italic">No single-date blockages configured.</span>
              ) : (
                config.blockedDates.map(date => (
                  <div key={date} className={styles.dateBadge}>
                    <span>{date}</span>
                    <button
                      onClick={() => handleRemoveBlockedDate(date)}
                      className="text-red-500 hover:text-red-700 font-bold"
                    >
                      &times;
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Section 3: Force-open Override Dates */}
          <div className={styles.section}>
            <h2 className="font-montserrat text-lg font-bold text-[#8B1A1A] dark:text-[#C9A84C] mb-2">
              Override Open Dates
            </h2>
            <p className="text-xs text-[#6E5F5A] dark:text-[#B0BEC5] mb-4">
              Force specific dates to remain open for deliveries, bypassing any weekday blockage rules above.
            </p>

            <form onSubmit={handleAddOverrideDate} className="flex gap-3 max-w-md mb-6">
              <input
                type="date"
                value={newOverrideDate}
                onChange={(e) => setNewOverrideDate(e.target.value)}
                required
                className="px-3 py-2 border border-[#E6DDD0] dark:border-[#C9A84C]/20 bg-white dark:bg-[#1A1514] rounded-lg text-sm outline-none focus:border-[#C9A84C] flex-1 text-[#2E2522] dark:text-white"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#388E3C] hover:bg-green-700 text-white font-semibold text-sm rounded-lg transition-colors"
              >
                Force Open
              </button>
            </form>

            <div className={styles.listGrid}>
              {config.overrideDates.length === 0 ? (
                <span className="text-xs text-[#6E5F5A] dark:text-[#B0BEC5] italic">No open date overrides configured.</span>
              ) : (
                config.overrideDates.map(date => (
                  <div key={date} className={styles.dateBadge}>
                    <span>{date}</span>
                    <button
                      onClick={() => handleRemoveOverrideDate(date)}
                      className="text-red-500 hover:text-red-700 font-bold"
                    >
                      &times;
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
