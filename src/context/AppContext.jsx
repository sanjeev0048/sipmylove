import React, { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { isSupabaseConfigured } from '../lib/supabase';
import { authService } from '../services/authService';
import { relationshipService } from '../services/relationshipService';
import { waterService } from '../services/waterService';
import { rewardService } from '../services/rewardService';
import { messageService } from '../services/messageService';
import { memoryService } from '../services/memoryService';
import { reportService } from '../services/reportService';
import { reminderService } from '../services/reminderService';
import { useAuth } from '../hooks/useAuth';
import { useWaterTracking } from '../hooks/useWaterTracking';
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const {
    session,
    user,
    profile,
    partnerProfile,
    relationship,
    setRelationship,
    refreshRelationship,
    authLoading,
    authError,
    setAuthError,
    isPasswordRecovery,
    clearPasswordRecovery
  } = useAuth();

  const [currentPage, setCurrentPage] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('mode') === 'reset' ? 'reset' : 'landing';
  });

  const [loveNotes, setLoveNotes] = useState([]);
  const [memories, setMemories] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [monthlyData, setMonthlyData] = useState([]);
  const [reminders, setReminders] = useState({
    enabled: true,
    morning: '09:00 AM',
    afternoon: '02:00 PM',
    evening: '07:00 PM'
  });
  const [activeRewardModal, setActiveRewardModal] = useState(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [actionError, setActionError] = useState(null);

  const {
    logs,
    dailyGoal,
    setDailyGoal,
    streak,
    milestones,
    unlockedRewards,
    waterLoading,
    hydrateFromBackend
  } = useWaterTracking({ user, profile, relationship });

  const userRole = profile?.role || null;
  const totalConsumed = logs.reduce((acc, curr) => acc + curr.amount, 0);
  const progressPercent = Math.min(Math.round((totalConsumed / dailyGoal) * 100), 100);
  const longestStreak = Math.max(
    streak,
    reportService.computeLongestStreak(monthlyData, dailyGoal)
  );

  const loadMessages = useCallback(async () => {
    if (!relationship?.id) return;
    const msgs = await messageService.getMessages(relationship.id);
    setLoveNotes(
      msgs.map((m) => ({
        id: m.id,
        senderId: m.sender_id,
        sender: m.profiles?.role === 'girlfriend' ? 'Girlfriend' : 'Boyfriend',
        text: m.message,
        read: m.is_read,
        timestamp: new Date(m.created_at).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        })
      }))
    );
  }, [relationship?.id]);

  const loadMemories = useCallback(async () => {
    if (!relationship?.id) return;
    const items = await memoryService.getMemories(relationship.id);
    setMemories(items);
  }, [relationship?.id]);

  const loadReports = useCallback(async () => {
    if (!relationship?.id) return;
    const [weekly, monthly] = await Promise.all([
      reportService.getHydrationReport(relationship.id, dailyGoal, 7),
      reportService.getHydrationReport(relationship.id, dailyGoal, 30)
    ]);
    setWeeklyData(weekly);
    setMonthlyData(monthly);
  }, [relationship?.id, dailyGoal]);

  const loadReminders = useCallback(async () => {
    if (!user?.id) return;
    const data = await reminderService.getReminders(user.id);
    if (data) {
      setReminders({
        enabled: data.enabled,
        morning: data.morning_time || '09:00 AM',
        afternoon: data.afternoon_time || '02:00 PM',
        evening: data.evening_time || '07:00 PM',
        timezone: data.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
      });
    }
  }, [user?.id]);

  // Initial load once authenticated & relationship is resolved
  useEffect(() => {
    if (!user) {
      setLoveNotes([]);
      setMemories([]);
      setWeeklyData([]);
      setMonthlyData([]);
      return;
    }
    loadReminders().catch((err) => setActionError(err.message));

    if (relationship?.id) {
      Promise.all([hydrateFromBackend(), loadMessages(), loadMemories()]).catch((err) =>
        setActionError(err.message)
      );
    }
  }, [user, relationship?.id, hydrateFromBackend, loadMessages, loadMemories, loadReminders]);

  useEffect(() => {
    if (relationship?.id) {
      loadReports().catch((err) => setActionError(err.message));
    }
  }, [relationship?.id, dailyGoal, totalConsumed, loadReports]);

  // Auto-redirect to dashboard if logged in and currently on auth pages,
  // or to reset page when Supabase emits PASSWORD_RECOVERY
  useEffect(() => {
    if (isPasswordRecovery) {
      setCurrentPage('reset');
      return;
    }
    if (user && (currentPage === 'login' || currentPage === 'signup')) {
      setCurrentPage('dashboard');
    }
  }, [user, currentPage, isPasswordRecovery]);

  // Realtime sync scoped to authenticated relationship
  const handleRealtimeChange = useCallback(
    async (table) => {
      try {
        if (
          table === 'water_logs' ||
          table === 'unlocked_rewards' ||
          table === 'rewards' ||
          table === 'daily_goals'
        ) {
          await hydrateFromBackend();
        } else if (table === 'love_messages') {
          await loadMessages();
        } else if (table === 'memories') {
          await loadMemories();
        } else if (table === 'relationships') {
          await refreshRelationship();
        }
      } catch (err) {
        setActionError(err.message);
      }
    },
    [hydrateFromBackend, loadMessages, loadMemories, refreshRelationship]
  );

  const goalOwnerId =
    profile?.role === 'boyfriend' && relationship?.girlfriend_id
      ? relationship.girlfriend_id
      : user?.id;

  useRealtimeUpdates({
    relationshipId: relationship?.id,
    goalOwnerId,
    onDataChanged: handleRealtimeChange
  });

  // Auth actions
  const signUp = async (payload) => {
    setActionError(null);
    return authService.signUp(payload);
  };

  const signIn = async (payload) => {
    setActionError(null);
    return authService.signIn(payload);
  };

  const logout = async () => {
    setActionError(null);
    await authService.signOut();
    setCurrentPage('landing');
  };

  const forgotPassword = async (email) => {
    setActionError(null);
    await authService.forgotPassword(email);
  };

  const resetPassword = async (newPassword) => {
    setActionError(null);
    await authService.resetPassword(newPassword);
    clearPasswordRecovery();
    setCurrentPage('dashboard');
  };

  // Relationship pairing
  const createInvite = async () => {
    setActionError(null);
    const rel = await relationshipService.createInvite();
    setRelationship(rel);
    await refreshRelationship();
    return rel;
  };

  const joinByCode = async (code) => {
    setActionError(null);
    const rel = await relationshipService.joinByCode(code);
    setRelationship(rel);
    await refreshRelationship();
    return rel;
  };

  // Foreground in-browser reminder check while tab is open
  useEffect(() => {
    if (!user || !reminders.enabled || typeof Notification === 'undefined') return;
    let lastNotifiedKey = '';

    const checkReminder = () => {
      if (Notification.permission !== 'granted') return;
      const now = new Date();
      const currentStr = now
        .toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
        .toUpperCase();
      const dateKey = `${now.toDateString()}-${currentStr}`;
      if (lastNotifiedKey === dateKey) return;

      const slots = [reminders.morning, reminders.afternoon, reminders.evening]
        .filter(Boolean)
        .map((s) => s.trim().toUpperCase());

      if (slots.includes(currentStr)) {
        lastNotifiedKey = dateKey;
        new Notification('SipMyLove Hydration Reminder 💧', {
          body: 'Time for a gentle sip of water! Stay happy & healthy ❤️'
        });
      }
    };

    const intervalId = setInterval(checkReminder, 30000);
    return () => clearInterval(intervalId);
  }, [user, reminders.enabled, reminders.morning, reminders.afternoon, reminders.evening]);

  const runAction = async (fn) => {
    setActionError(null);
    try {
      await fn();
      return true;
    } catch (err) {
      setActionError(err?.message || 'An unexpected error occurred.');
      return false;
    }
  };

  // Water tracking actions
  const addWater = async (amount, note = '') => {
    if (!relationship?.id) {
      setActionError('Please create or join your couple space before logging water.');
      return false;
    }
    return runAction(async () => {
      const prevTotal = totalConsumed;
      const result = await waterService.addWaterLog({
        relationshipId: relationship.id,
        amountMl: amount,
        note
      });

      await hydrateFromBackend();

      if (result?.newly_unlocked?.length > 0) {
        const firstUnlocked = result.newly_unlocked[0];
        const relRewards = await rewardService.getRewards(relationship.id);
        const matched = relRewards.find((r) => r.id === firstUnlocked.reward_id);
        if (matched) {
          setActiveRewardModal({
            id: firstUnlocked.id,
            type: matched.reward_type,
            name: matched.reward_name,
            text: matched.message_text,
            emoji: matched.emoji
          });
        }
      }

      if (prevTotal < dailyGoal && prevTotal + Number(amount) >= dailyGoal) {
        setShowCelebration(true);
      }
    });
  };

  const editWater = async (logId, amount, note) =>
    runAction(async () => {
      await waterService.updateWaterLog({ logId, amountMl: amount, note });
      await hydrateFromBackend();
    });

  const deleteWater = async (logId) =>
    runAction(async () => {
      await waterService.deleteWaterLog(logId);
      await hydrateFromBackend();
    });

  const undoLastWater = async () => {
    if (logs.length === 0) return false;
    return deleteWater(logs[0].id);
  };

  const updateDailyGoal = async (newTargetMl) => {
    if (!user?.id) return false;
    return runAction(async () => {
      const updated = await waterService.updateDailyGoal(user.id, newTargetMl);
      setDailyGoal(updated);
      await hydrateFromBackend();
    });
  };

  // Love notes
  const sendLoveNote = async (text) => {
    if (!relationship?.id || !user?.id) return false;
    return runAction(async () => {
      await messageService.sendMessage({
        relationshipId: relationship.id,
        senderId: user.id,
        message: text
      });
      await loadMessages();
    });
  };

  const markNoteAsRead = async (messageId) =>
    runAction(async () => {
      await messageService.markAsRead(messageId);
      await loadMessages();
    });

  // Milestones
  const updateMilestoneText = async (rewardId, newText) =>
    runAction(async () => {
      await rewardService.updateRewardMessage(rewardId, newText);
      await hydrateFromBackend();
    });

  // Memories
  const addMemory = async (payload) => {
    if (!relationship?.id || !user?.id) return false;
    return runAction(async () => {
      await memoryService.createMemory({
        relationshipId: relationship.id,
        userId: user.id,
        ...payload
      });
      await loadMemories();
    });
  };

  const editMemory = async (memoryId, payload) =>
    runAction(async () => {
      await memoryService.updateMemory(memoryId, payload);
      await loadMemories();
    });

  const deleteMemory = async (memory) =>
    runAction(async () => {
      await memoryService.deleteMemory(memory);
      await loadMemories();
    });

  // Reminders
  const saveReminders = async (nextReminders) => {
    if (!user?.id) return false;
    return runAction(async () => {
      await reminderService.upsertReminders(user.id, nextReminders);
      setReminders(nextReminders);
    });
  };

  return (
    <AppContext.Provider
      value={{
        isConfigured: isSupabaseConfigured,
        session,
        user,
        profile,
        partnerProfile,
        userRole,
        relationship,
        authLoading,
        waterLoading,
        error: actionError || authError,
        clearError: () => {
          setActionError(null);
          setAuthError(null);
        },
        currentPage,
        setCurrentPage,
        signUp,
        signIn,
        logout,
        forgotPassword,
        resetPassword,
        createInvite,
        joinByCode,
        dailyGoal,
        updateDailyGoal,
        logs,
        addWater,
        editWater,
        deleteWater,
        undoLastWater,
        totalConsumed,
        progressPercent,
        streak,
        longestStreak,
        loveNotes,
        sendLoveNote,
        markNoteAsRead,
        reminders,
        setReminders,
        saveReminders,
        showCelebration,
        setShowCelebration,
        milestones,
        updateMilestoneText,
        unlockedRewards,
        activeRewardModal,
        setActiveRewardModal,
        memories,
        addMemory,
        editMemory,
        deleteMemory,
        weeklyData,
        monthlyData,
        loadReports
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
