import { useState, useCallback } from 'react';
import { waterService } from '../services/waterService';
import { rewardService } from '../services/rewardService';

export const useWaterTracking = ({ user, profile, relationship }) => {
  const [logs, setLogs] = useState([]);
  const [dailyGoal, setDailyGoal] = useState(5000);
  const [streak, setStreak] = useState(0);
  const [milestones, setMilestones] = useState([]);
  const [unlockedRewards, setUnlockedRewards] = useState([]);
  const [waterLoading, setWaterLoading] = useState(false);

  const hydrateFromBackend = useCallback(async () => {
    if (!user || !relationship?.id) return;
    setWaterLoading(true);
    try {
      const targetOwnerId =
        profile?.role === 'boyfriend' && relationship.girlfriend_id
          ? relationship.girlfriend_id
          : user.id;

      const [todayLogs, goal, currentStreak, relRewards, unlocked] = await Promise.all([
        waterService.getLogsByDate(relationship.id),
        waterService.getDailyGoal(targetOwnerId),
        waterService.getStreak(targetOwnerId),
        rewardService.getRewards(relationship.id),
        rewardService.getUnlockedRewards(relationship.id)
      ]);

      setLogs(
        todayLogs.map((l) => ({
          id: l.id,
          amount: l.amount_ml,
          note: l.note,
          loggedAt: l.logged_at,
          timestamp: new Date(l.logged_at).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
          })
        }))
      );
      setDailyGoal(goal);
      setStreak(currentStreak);
      setMilestones(
        relRewards
          .filter((r) => r.milestone_ml !== null)
          .map((r) => ({
            id: r.id,
            threshold: r.milestone_ml,
            type: r.reward_type,
            name: r.reward_name,
            emoji: r.emoji,
            text: r.message_text
          }))
      );
      setUnlockedRewards(
        unlocked.map((u) => ({
          id: u.id,
          rewardId: u.reward_id,
          type: u.rewards?.reward_type || 'gift',
          name: u.rewards?.reward_name || 'Romantic Reward',
          emoji: u.rewards?.emoji || '🎁',
          text: u.rewards?.message_text || '',
          date: u.unlock_date,
          unlockedAt: new Date(u.unlocked_at).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
          })
        }))
      );
    } finally {
      setWaterLoading(false);
    }
  }, [user, profile?.role, relationship?.id, relationship?.girlfriend_id]);

  return {
    logs,
    setLogs,
    dailyGoal,
    setDailyGoal,
    streak,
    milestones,
    unlockedRewards,
    waterLoading,
    hydrateFromBackend
  };
};
