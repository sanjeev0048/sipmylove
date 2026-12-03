import React, { useState } from 'react';
import { Heart, Droplets, Gift, Clock, Trash2, Edit3, Check, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import ThreeWaterGlassCanvas from '../components/three/ThreeWaterGlassCanvas';
import RelationshipPairingCard from '../components/relationship/RelationshipPairingCard';

const GirlfriendDashboard = () => {
  const {
    user,
    dailyGoal,
    updateDailyGoal,
    totalConsumed,
    progressPercent,
    streak,
    logs,
    addWater,
    editWater,
    deleteWater,
    undoLastWater,
    loveNotes,
    markNoteAsRead,
    milestones,
    unlockedRewards,
    setCurrentPage
  } = useApp();

  const [customInput, setCustomInput] = useState('');
  const [goalInput, setGoalInput] = useState('');
  const [editingGoal, setEditingGoal] = useState(false);
  const [editingLogId, setEditingLogId] = useState(null);
  const [editAmount, setEditAmount] = useState('');
  const [editNote, setEditNote] = useState('');
  const [waterBusy, setWaterBusy] = useState(false);
  const remaining = Math.max(dailyGoal - totalConsumed, 0);

  const getDynamicMessage = () => {
    if (progressPercent === 0) return 'Your first sip of the day awaits! ❤️';
    if (progressPercent < 50) return "You're doing amazing, beautiful! Keep going ✨";
    if (progressPercent < 100) return 'One more step towards taking care of yourself! 💗';
    return 'So incredibly proud of you, my love! Goal completed! 🎉';
  };

  const handleAddWater = async (amount, note) => {
    if (waterBusy) return false;
    setWaterBusy(true);
    try {
      return await addWater(amount, note);
    } finally {
      setWaterBusy(false);
    }
  };

  const handleCustomSubmit = async (e) => {
    e.preventDefault();
    if (!customInput.trim() || waterBusy) return;
    const ok = await handleAddWater(Number(customInput), 'Custom sip 🌸');
    if (ok) setCustomInput('');
  };

  const handleSaveGoal = async (e) => {
    e.preventDefault();
    if (!goalInput.trim() || waterBusy) return;
    setWaterBusy(true);
    try {
      const ok = await updateDailyGoal(Number(goalInput));
      if (ok) {
        setEditingGoal(false);
        setGoalInput('');
      }
    } finally {
      setWaterBusy(false);
    }
  };

  const startEditLog = (item) => {
    setEditingLogId(item.id);
    setEditAmount(String(item.amount));
    setEditNote(item.note);
  };

  const saveEditLog = async (logId) => {
    if (waterBusy) return;
    setWaterBusy(true);
    try {
      const ok = await editWater(logId, Number(editAmount), editNote);
      if (ok) setEditingLogId(null);
    } finally {
      setWaterBusy(false);
    }
  };

  const handleDeleteLog = async (logId) => {
    if (waterBusy) return;
    setWaterBusy(true);
    try {
      await deleteWater(logId);
    } finally {
      setWaterBusy(false);
    }
  };

  const handleUndoLast = async () => {
    if (waterBusy) return;
    setWaterBusy(true);
    try {
      await undoLastWater();
    } finally {
      setWaterBusy(false);
    }
  };

  const latestPartnerNote = loveNotes.find((n) => n.senderId !== user?.id) || loveNotes[0];

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
      {/* Header Greeting Banner */}
      <div className="bg-gradient-to-r from-rose-400 via-pink-400 to-rose-300 max-md:from-rose-600/90 max-md:via-pink-600/85 max-md:to-fuchsia-600/90 rounded-3xl max-md:rounded-[28px] p-5 sm:p-8 text-white shadow-xl shadow-rose-200/60 max-md:shadow-[0_14px_40px_-10px_rgba(236,72,153,0.45)] max-md:border max-md:border-pink-300/25 relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-rose-100 font-bold mb-1">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </p>
            <h1 className="text-2xl sm:text-4xl font-extrabold font-serif">Good Morning, Beautiful ❤️</h1>
            <p className="text-sm text-rose-50 mt-2 font-medium max-w-lg">
              "{getDynamicMessage()}"
            </p>
          </div>
          <div className="bg-white/20 backdrop-blur-sm rounded-2xl px-4 py-3 text-center shrink-0">
            <p className="text-[10px] uppercase tracking-wider font-bold text-rose-100">Current Streak</p>
            <p className="text-2xl font-black">🔥 {streak}d</p>
          </div>
        </div>
      </div>

      {/* Pairing Card (if not yet paired) */}
      <RelationshipPairingCard />

      {/* Milestone Affection Progression Bar */}
      <div className="bg-white/80 backdrop-blur-md rounded-3xl max-md:rounded-[26px] p-4 sm:p-6 border border-rose-100 max-md:bg-white/[0.07] max-md:border-pink-300/20 max-md:shadow-[0_10px_32px_-12px_rgba(217,70,239,0.3)] shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-rose-500 max-md:text-pink-300" />
            <h3 className="text-sm font-bold text-rose-900 max-md:text-rose-50">Romantic Rewards Milestone Path</h3>
          </div>
          <button
            onClick={() => setCurrentPage('collection')}
            className="text-xs font-bold text-rose-600 hover:text-rose-700 max-md:text-pink-300 underline"
          >
            View My Collection ({unlockedRewards.length}) →
          </button>
        </div>

        {/* Milestone Steps Bar */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2">
          {milestones.map((m) => {
            const effectiveThreshold = Math.min(m.threshold, dailyGoal);
            const isUnlocked = totalConsumed >= effectiveThreshold;
            return (
              <div
                key={m.id || m.type}
                className={`flex flex-col items-center p-2 rounded-2xl border text-center transition-all ${
                  isUnlocked
                    ? 'bg-rose-50 border-rose-300 max-md:bg-pink-500/20 max-md:border-pink-300/40 shadow-sm scale-105'
                    : 'bg-slate-50 border-slate-200 max-md:bg-white/5 max-md:border-pink-300/15 opacity-60'
                }`}
              >
                <span className="text-xl mb-1">{m.emoji}</span>
                <span className="text-[10px] font-bold text-rose-900 max-md:text-rose-50 truncate w-full">{m.name}</span>
                <span className="text-[9px] text-rose-400 max-md:text-pink-200/80">{effectiveThreshold}ml</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main 3D Hydration Progress Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        {/* 3D Glass Renderer */}
        <div className="bg-white/70 backdrop-blur-md rounded-3xl max-md:rounded-[28px] p-4 border border-rose-100 max-md:bg-white/[0.07] max-md:border-pink-300/20 max-md:shadow-[0_14px_40px_-10px_rgba(244,63,94,0.32)] shadow-sm flex flex-col items-center justify-center">
          <div className="w-full flex items-center justify-between md:justify-center mb-1 px-1">
            <h2 className="text-xs font-bold text-rose-900 max-md:text-pink-200 uppercase tracking-wider">Interactive 3D Glass</h2>
            {/* Mobile Circular Progress Ring Indicator */}
            <div className="md:hidden flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 border border-pink-300/25">
              <svg className="w-6 h-6 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="3.5" />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="#fb7185"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={`${Math.round((progressPercent / 100) * 94.25)} 94.25`}
                />
              </svg>
              <span className="text-xs font-extrabold text-rose-100">{progressPercent}%</span>
            </div>
          </div>
          <div className="w-full max-md:rounded-[22px] max-md:bg-gradient-to-b max-md:from-rose-500/10 max-md:to-fuchsia-500/10 max-md:border max-md:border-pink-300/15 overflow-hidden">
            <ThreeWaterGlassCanvas fillPercent={progressPercent} heightClass="h-[260px] sm:h-[320px]" />
          </div>

          {/* Quick Metrics */}
          <div className="w-full grid grid-cols-3 gap-2 mt-3 text-center border-t border-rose-100 max-md:border-pink-300/15 pt-3">
            <div className="max-md:bg-white/5 max-md:rounded-2xl max-md:py-2">
              <p className="text-[10px] text-rose-400 max-md:text-pink-200/75 uppercase font-semibold">Consumed</p>
              <p className="text-base font-extrabold text-rose-900 max-md:text-rose-50">
                {totalConsumed} <span className="text-xs font-normal">ml</span>
              </p>
            </div>
            <div className="max-md:bg-white/5 max-md:rounded-2xl max-md:py-2">
              <p className="text-[10px] text-rose-400 max-md:text-pink-200/75 uppercase font-semibold">Goal</p>
              <button
                type="button"
                onClick={() => {
                  setGoalInput(String(dailyGoal));
                  setEditingGoal((prev) => !prev);
                }}
                className="text-base font-extrabold text-rose-900 hover:text-rose-600 max-md:text-rose-50 underline decoration-dotted"
                title="Customize healthy daily goal"
              >
                {dailyGoal} <span className="text-xs font-normal">ml</span>
              </button>
            </div>
            <div className="max-md:bg-white/5 max-md:rounded-2xl max-md:py-2">
              <p className="text-[10px] text-rose-400 max-md:text-pink-200/75 uppercase font-semibold">Remaining</p>
              <p className="text-base font-extrabold text-rose-900 max-md:text-rose-50">
                {remaining} <span className="text-xs font-normal">ml</span>
              </p>
            </div>
          </div>

          {editingGoal && (
            <form onSubmit={handleSaveGoal} className="w-full flex flex-wrap sm:flex-nowrap gap-2 mt-3 pt-2 border-t border-rose-100">
              <input
                type="number"
                min={500}
                max={5000}
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                placeholder="500 - 5000 ml"
                className="flex-1 min-w-0 px-3 py-1.5 text-xs border border-rose-200 rounded-xl"
              />
              <button
                type="submit"
                disabled={waterBusy}
                className="px-3 py-1.5 bg-rose-500 text-white text-xs font-bold rounded-xl disabled:opacity-60"
              >
                Save Goal
              </button>
            </form>
          )}
        </div>

        {/* Quick Add Actions */}
        <div className="bg-white/70 backdrop-blur-md rounded-3xl max-md:rounded-[28px] p-4 sm:p-6 border border-rose-100 max-md:bg-white/[0.07] max-md:border-pink-300/20 max-md:shadow-[0_12px_36px_-10px_rgba(217,70,239,0.3)] shadow-sm flex flex-col justify-between space-y-5 sm:space-y-6">
          <div>
            <h2 className="text-base font-bold text-rose-900 max-md:text-rose-50 mb-1">Drink Water Now 💧</h2>
            <p className="text-xs text-rose-500 max-md:text-pink-200/80">Tap below to fill your 3D glass and unlock boyfriend rewards.</p>
          </div>

          {/* Primary Big Button */}
          <button
            type="button"
            disabled={waterBusy}
            onClick={() => handleAddWater(250, 'Standard Glass 🥛')}
            className="w-full py-4 sm:py-5 bg-gradient-to-r from-rose-500 via-pink-500 to-rose-400 max-md:to-fuchsia-500 hover:opacity-95 disabled:opacity-60 text-white font-extrabold text-base sm:text-lg rounded-full md:rounded-2xl shadow-lg shadow-rose-300/80 max-md:shadow-[0_10px_28px_rgba(244,63,94,0.45)] transform active:scale-95 transition-all flex items-center justify-center gap-3"
          >
            <Droplets className="w-6 h-6 fill-white" />
            <span>{waterBusy ? 'Logging...' : 'I Drank Water (+250 ml) 💖'}</span>
          </button>

          {/* Preset Buttons */}
          <div>
            <label className="text-xs font-bold text-rose-700 max-md:text-pink-200 block mb-2">Quick Presets</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[100, 150, 250, 500].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={waterBusy}
                  onClick={() => handleAddWater(amt, `Quick +${amt}ml`)}
                  className="py-2.5 bg-rose-50 hover:bg-rose-100 disabled:opacity-60 border border-rose-200 text-rose-700 max-md:bg-white/10 max-md:border-pink-300/25 max-md:text-pink-100 max-md:hover:bg-white/15 text-xs font-bold rounded-full md:rounded-xl active:scale-95 transition-all"
                >
                  +{amt} ml
                </button>
              ))}
            </div>
          </div>

          {/* Custom Input Form & Undo */}
          <form onSubmit={handleCustomSubmit} className="flex flex-wrap sm:flex-nowrap gap-2">
            <input
              type="number"
              min={1}
              max={2000}
              placeholder="Custom ml..."
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              className="flex-1 min-w-0 px-4 py-2 border border-rose-200 rounded-full md:rounded-xl text-xs max-md:bg-white/10 max-md:border-pink-300/25 max-md:text-white max-md:placeholder:text-pink-200/50 focus:outline-none focus:ring-2 focus:ring-rose-300"
            />
            <button
              type="submit"
              disabled={waterBusy}
              className="px-5 py-2 bg-rose-900 max-md:bg-gradient-to-r max-md:from-pink-500 max-md:to-fuchsia-500 text-white text-xs font-bold rounded-full md:rounded-xl hover:bg-rose-800 disabled:opacity-60 transition-colors"
            >
              Add
            </button>
            {logs.length > 0 && (
              <button
                type="button"
                disabled={waterBusy}
                onClick={handleUndoLast}
                className="px-4 py-2 bg-slate-100 text-slate-600 max-md:bg-white/10 max-md:text-pink-100 max-md:border max-md:border-pink-300/20 text-xs font-bold rounded-full md:rounded-xl hover:bg-slate-200 disabled:opacity-60 transition-colors"
                title="Undo last log"
              >
                Undo
              </button>
            )}
          </form>
        </div>
      </div>

      {/* Love Note from Boyfriend Widget */}
      {latestPartnerNote && (
        <div className="bg-gradient-to-r from-pink-100/80 via-rose-50 to-pink-50 p-4 sm:p-6 rounded-3xl border border-pink-200/60 shadow-sm relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-2xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-md">
                <Heart className="w-5 h-5 fill-white" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold text-rose-900 text-sm">Note From {latestPartnerNote.sender}</span>
                  <span className="text-[10px] text-rose-400 bg-white px-2 py-0.5 rounded-full border border-rose-100">
                    {latestPartnerNote.timestamp}
                  </span>
                </div>
                <p className="text-xs text-rose-800 leading-relaxed font-serif italic">
                  "{latestPartnerNote.text}"
                </p>
              </div>
            </div>
            {!latestPartnerNote.read && latestPartnerNote.senderId !== user?.id && (
              <button
                onClick={() => markNoteAsRead(latestPartnerNote.id)}
                className="px-3 py-1 bg-white text-rose-600 border border-rose-200 rounded-xl text-[11px] font-bold hover:bg-rose-50 shrink-0"
              >
                Mark Read ✓
              </button>
            )}
          </div>
        </div>
      )}

      {/* Today's Hydration Timeline */}
      <div className="bg-white/70 backdrop-blur-md rounded-3xl max-md:rounded-[26px] p-4 sm:p-6 border border-rose-100 max-md:bg-white/[0.07] max-md:border-pink-300/20 shadow-sm">
        <h3 className="text-sm font-bold text-rose-900 max-md:text-rose-50 mb-4 flex items-center gap-2">
          <Clock className="w-4 h-4 text-rose-400" />
          Today's Drinking History
        </h3>

        {logs.length === 0 ? (
          <div className="text-center py-8 text-rose-400 text-xs">
            No sips logged yet today. Tap above to add your first glass! ✨
          </div>
        ) : (
          <div className="space-y-3">
            {logs.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between p-3 rounded-2xl bg-rose-50/50 border border-rose-100/60 text-xs gap-2"
              >
                {editingLogId === item.id ? (
                  <div className="flex-1 min-w-0 flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={2000}
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                      className="w-20 px-2 py-1 border border-rose-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      className="flex-1 min-w-0 px-2 py-1 border border-rose-200 rounded-lg"
                    />
                    <button
                      type="button"
                      disabled={waterBusy}
                      onClick={() => saveEditLog(item.id)}
                      className="px-2.5 py-1 bg-emerald-500 text-white rounded-lg font-bold flex items-center gap-1 disabled:opacity-60"
                    >
                      <Check className="w-3 h-3" /> Save
                    </button>
                    <button
                      type="button"
                      disabled={waterBusy}
                      onClick={() => setEditingLogId(null)}
                      className="px-2.5 py-1 bg-slate-200 text-slate-700 rounded-lg font-bold flex items-center gap-1 disabled:opacity-60"
                    >
                      <X className="w-3 h-3" /> Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-rose-200/60 text-rose-600 flex items-center justify-center font-bold">
                      💧
                    </div>
                    <div>
                      <p className="font-bold text-rose-900">+{item.amount} ml</p>
                      <p className="text-[10px] text-rose-400">{item.note}</p>
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-rose-400 font-semibold">{item.timestamp}</span>
                  <button
                    type="button"
                    disabled={waterBusy}
                    onClick={() => startEditLog(item)}
                    className="p-1 text-rose-400 hover:text-rose-700 disabled:opacity-50"
                    title="Edit entry"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={waterBusy}
                    onClick={() => handleDeleteLog(item.id)}
                    className="p-1 text-rose-400 hover:text-red-600 disabled:opacity-50"
                    title="Delete entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default GirlfriendDashboard;
