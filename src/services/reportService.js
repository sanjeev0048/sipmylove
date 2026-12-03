import { waterService, getLocalDateString } from './waterService';

const buildDateRange = (daysCount) => {
  const dates = [];
  const today = new Date();
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    dates.push({
      dateStr: getLocalDateString(d),
      label:
        daysCount <= 7
          ? d.toLocaleDateString('en-US', { weekday: 'short' })
          : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    });
  }
  return dates;
};

export const reportService = {
  async getHydrationReport(relationshipId, dailyGoal = 5000, daysCount = 7) {
    const range = buildDateRange(daysCount);
    const startDate = range[0].dateStr;
    const endDate = range[range.length - 1].dateStr;

    const logs = await waterService.getLogsInRange(relationshipId, startDate, endDate);
    const totalsByDate = logs.reduce((acc, log) => {
      acc[log.local_date] = (acc[log.local_date] || 0) + log.amount_ml;
      return acc;
    }, {});

    return range.map((item) => ({
      day: item.label,
      date: item.dateStr,
      amount: totalsByDate[item.dateStr] || 0,
      goal: dailyGoal
    }));
  },

  computeLongestStreak(reportRows = [], dailyGoal = 5000) {
    let longest = 0;
    let current = 0;
    for (const row of reportRows) {
      if (row.amount >= dailyGoal) {
        current += 1;
        if (current > longest) longest = current;
      } else {
        current = 0;
      }
    }
    return longest;
  }
};
