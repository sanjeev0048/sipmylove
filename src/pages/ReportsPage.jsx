import React, { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useApp } from '../context/AppContext';

const ReportsPage = () => {
  const { weeklyData, monthlyData, totalConsumed, dailyGoal, progressPercent, streak, longestStreak } = useApp();
  const [range, setRange] = useState('weekly');

  const activeData =
    range === 'daily'
      ? weeklyData.slice(-1)
      : range === 'monthly'
        ? monthlyData
        : weeklyData;

  const totalAmount =
    range === 'daily'
      ? totalConsumed
      : activeData.reduce((a, b) => a + b.amount, 0);

  const avgAmount =
    range === 'daily'
      ? totalConsumed
      : activeData.length > 0
        ? Math.round(totalAmount / activeData.length)
        : 0;

  const daysMetGoal = activeData.filter((d) => d.amount >= dailyGoal).length;
  const completionRate =
    range === 'daily'
      ? progressPercent
      : activeData.length > 0
        ? Math.round((daysMetGoal / activeData.length) * 100)
        : 0;

  const bestDay =
    activeData.length > 0
      ? [...activeData].sort((a, b) => b.amount - a.amount)[0]
      : { day: '-', amount: 0 };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
      <div className="text-center max-w-xl mx-auto space-y-3">
        <h1 className="text-3xl font-extrabold text-rose-900 max-md:text-rose-50 font-serif">Hydration Report 📊</h1>
        <p className="text-xs text-rose-500 max-md:text-pink-200/80">
          Daily, weekly, and monthly hydration trends in your local timezone.
        </p>
        <div className="inline-flex flex-wrap justify-center gap-1 bg-rose-100/70 max-md:bg-white/10 p-1 rounded-full md:rounded-2xl border border-rose-200/50 max-md:border-pink-300/20">
          <button
            onClick={() => setRange('daily')}
            className={`px-3 sm:px-4 py-1.5 rounded-full md:rounded-xl text-xs font-bold transition-all ${
              range === 'daily' ? 'bg-white text-rose-600 max-md:bg-gradient-to-r max-md:from-rose-500 max-md:to-fuchsia-500 max-md:text-white shadow-sm' : 'text-rose-400 max-md:text-pink-200/80'
            }`}
          >
            Daily
          </button>
          <button
            onClick={() => setRange('weekly')}
            className={`px-3 sm:px-4 py-1.5 rounded-full md:rounded-xl text-xs font-bold transition-all ${
              range === 'weekly' ? 'bg-white text-rose-600 max-md:bg-gradient-to-r max-md:from-rose-500 max-md:to-fuchsia-500 max-md:text-white shadow-sm' : 'text-rose-400 max-md:text-pink-200/80'
            }`}
          >
            Weekly (7 Days)
          </button>
          <button
            onClick={() => setRange('monthly')}
            className={`px-3 sm:px-4 py-1.5 rounded-full md:rounded-xl text-xs font-bold transition-all ${
              range === 'monthly' ? 'bg-white text-rose-600 max-md:bg-gradient-to-r max-md:from-rose-500 max-md:to-fuchsia-500 max-md:text-white shadow-sm' : 'text-rose-400 max-md:text-pink-200/80'
            }`}
          >
            Monthly (30 Days)
          </button>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white/70 max-md:bg-white/[0.07] backdrop-blur-md p-3.5 sm:p-5 rounded-3xl max-md:rounded-[24px] border border-rose-100 max-md:border-pink-300/20 shadow-sm text-center">
          <p className="text-[11px] sm:text-xs text-rose-400 max-md:text-pink-200/80 font-bold uppercase">
            {range === 'daily' ? 'Today Total' : range === 'monthly' ? 'Monthly Total' : 'Weekly Total'}
          </p>
          <p className="text-xl sm:text-2xl font-black text-rose-900 max-md:text-rose-50 mt-1">
            {totalAmount} <span className="text-xs font-normal">ml</span>
          </p>
        </div>
        <div className="bg-white/70 max-md:bg-white/[0.07] backdrop-blur-md p-3.5 sm:p-5 rounded-3xl max-md:rounded-[24px] border border-rose-100 max-md:border-pink-300/20 shadow-sm text-center">
          <p className="text-[11px] sm:text-xs text-rose-400 max-md:text-pink-200/80 font-bold uppercase">Daily Average</p>
          <p className="text-xl sm:text-2xl font-black text-rose-900 max-md:text-rose-50 mt-1">
            {avgAmount} <span className="text-xs font-normal">ml</span>
          </p>
        </div>
        <div className="bg-white/70 max-md:bg-white/[0.07] backdrop-blur-md p-3.5 sm:p-5 rounded-3xl max-md:rounded-[24px] border border-rose-100 max-md:border-pink-300/20 shadow-sm text-center">
          <p className="text-[11px] sm:text-xs text-rose-400 max-md:text-pink-200/80 font-bold uppercase">Goal Completion</p>
          <p className="text-xl sm:text-2xl font-black text-rose-900 max-md:text-rose-50 mt-1">{completionRate}%</p>
        </div>
        <div className="bg-white/70 max-md:bg-white/[0.07] backdrop-blur-md p-3.5 sm:p-5 rounded-3xl max-md:rounded-[24px] border border-rose-100 max-md:border-pink-300/20 shadow-sm text-center">
          <p className="text-[11px] sm:text-xs text-rose-400 max-md:text-pink-200/80 font-bold uppercase">Streaks</p>
          <p className="text-base sm:text-lg font-black text-rose-900 max-md:text-rose-50 mt-1">
            🔥 {streak}d · 🏆 {longestStreak}d
          </p>
          <p className="text-[10px] text-rose-400 max-md:text-pink-200/75">Best: {bestDay.day} ({bestDay.amount} ml)</p>
        </div>
      </div>

      {/* Recharts Area Chart */}
      <div className="bg-white/80 max-md:bg-white/[0.07] backdrop-blur-md rounded-3xl max-md:rounded-[26px] p-4 sm:p-6 border border-rose-100 max-md:border-pink-300/20 shadow-sm">
        <h3 className="text-sm font-bold text-rose-900 max-md:text-rose-50 mb-6">
          {range === 'daily'
            ? "Today's Hydration Progress"
            : range === 'monthly'
              ? '30-Day Hydration Trend'
              : '7-Day Hydration Trend'}
        </h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={activeData}>
              <defs>
                <linearGradient id="colorHydration" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} width={38} />
              <Tooltip
                contentStyle={{ backgroundColor: '#fff', borderRadius: '16px', border: '1px solid #fecdd3' }}
              />
              <Area type="monotone" dataKey="amount" stroke="#f43f5e" strokeWidth={3} fillOpacity={1} fill="url(#colorHydration)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
