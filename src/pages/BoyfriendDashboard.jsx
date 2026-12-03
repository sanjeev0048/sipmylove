import React, { useState, useEffect, useRef } from 'react';
import { Heart, Sparkles, Send, Gift, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import RelationshipPairingCard from '../components/relationship/RelationshipPairingCard';

const BoyfriendDashboard = () => {
  const { totalConsumed, dailyGoal, progressPercent, logs, loveNotes, sendLoveNote, milestones, updateMilestoneText } = useApp();
  const [noteText, setNoteText] = useState('');
  const [sendingNote, setSendingNote] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [drafts, setDrafts] = useState({});
  const [savingMilestoneId, setSavingMilestoneId] = useState(null);
  const [savedId, setSavedId] = useState(null);
  const noteTimerRef = useRef(null);
  const milestoneTimerRef = useRef(null);

  useEffect(() => {
    const initial = {};
    milestones.forEach((m) => {
      initial[m.id] = m.text;
    });
    setDrafts(initial);
  }, [milestones]);

  useEffect(() => {
    return () => {
      if (noteTimerRef.current) clearTimeout(noteTimerRef.current);
      if (milestoneTimerRef.current) clearTimeout(milestoneTimerRef.current);
    };
  }, []);

  const handleSendNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim() || sendingNote) return;
    setSendingNote(true);
    try {
      const ok = await sendLoveNote(noteText.trim());
      if (ok) {
        setNoteText('');
        setSentSuccess(true);
        if (noteTimerRef.current) clearTimeout(noteTimerRef.current);
        noteTimerRef.current = setTimeout(() => setSentSuccess(false), 3000);
      }
    } finally {
      setSendingNote(false);
    }
  };

  const handleSaveMilestone = async (id) => {
    if (savingMilestoneId) return;
    setSavingMilestoneId(id);
    try {
      const ok = await updateMilestoneText(id, drafts[id] ?? '');
      if (ok) {
        setSavedId(id);
        if (milestoneTimerRef.current) clearTimeout(milestoneTimerRef.current);
        milestoneTimerRef.current = setTimeout(() => setSavedId(null), 2000);
      }
    } finally {
      setSavingMilestoneId(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
      {/* Boyfriend View Banner */}
      <div className="bg-gradient-to-r from-sky-400 via-sky-500 to-indigo-400 max-md:from-indigo-600/90 max-md:via-purple-600/85 max-md:to-pink-600/85 rounded-3xl max-md:rounded-[28px] p-5 sm:p-8 text-white shadow-xl shadow-sky-200/60 max-md:shadow-[0_14px_40px_-10px_rgba(168,85,247,0.45)] max-md:border max-md:border-pink-300/20 relative overflow-hidden">
        <div className="relative z-10">
          <span className="text-xs uppercase tracking-widest text-sky-100 font-bold px-2.5 py-1 bg-white/20 rounded-full">
            Boyfriend Monitoring Hub 💙
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold font-serif mt-3">Caring For Your Love 💕</h1>
          <p className="text-sm text-sky-50 mt-1 font-medium">
            Viewing voluntarily shared hydration entries logged by her today in real time.
          </p>
        </div>
      </div>

      {/* Pairing Card (if not yet paired) */}
      <RelationshipPairingCard />

      {/* Progress Monitor Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <div className="bg-white/70 backdrop-blur-md rounded-3xl max-md:rounded-[24px] p-5 sm:p-6 border border-rose-100 max-md:bg-white/[0.07] max-md:border-pink-300/20 shadow-sm text-center">
          <p className="text-xs text-rose-400 max-md:text-pink-200/80 font-bold uppercase tracking-wider mb-1">Today's Intake</p>
          <p className="text-3xl font-black text-rose-900 max-md:text-rose-50">
            {totalConsumed} <span className="text-sm font-normal">ml</span>
          </p>
          <div className="mt-3 w-full bg-rose-100 max-md:bg-white/10 h-2.5 rounded-full overflow-hidden">
            <div className="bg-rose-500 max-md:bg-gradient-to-r max-md:from-rose-400 max-md:to-fuchsia-400 h-full rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>

        <div className="bg-white/70 backdrop-blur-md rounded-3xl max-md:rounded-[24px] p-5 sm:p-6 border border-rose-100 max-md:bg-white/[0.07] max-md:border-pink-300/20 shadow-sm text-center">
          <p className="text-xs text-rose-400 max-md:text-pink-200/80 font-bold uppercase tracking-wider mb-1">Daily Target</p>
          <p className="text-3xl font-black text-rose-900 max-md:text-rose-50">
            {dailyGoal} <span className="text-sm font-normal">ml</span>
          </p>
          <p className="text-xs text-rose-500 max-md:text-pink-200 mt-2 font-medium">{progressPercent}% Achieved</p>
        </div>

        <div className="bg-white/70 backdrop-blur-md rounded-3xl max-md:rounded-[24px] p-5 sm:p-6 border border-rose-100 max-md:bg-white/[0.07] max-md:border-pink-300/20 shadow-sm text-center">
          <p className="text-xs text-rose-400 max-md:text-pink-200/80 font-bold uppercase tracking-wider mb-1">Last Logged Sip</p>
          <p className="text-xl font-bold text-rose-900 max-md:text-rose-50 mt-1">
            {logs.length > 0 ? logs[0].timestamp : 'No logs yet'}
          </p>
          <p className="text-xs text-rose-400 max-md:text-pink-200/80 mt-1">
            {logs.length > 0 ? `+${logs[0].amount} ml` : 'Waiting for her first sip'}
          </p>
        </div>
      </div>

      {/* Milestone Reward Customizer for Boyfriend */}
      <div className="bg-white/80 backdrop-blur-md rounded-3xl max-md:rounded-[26px] p-4 sm:p-6 border border-rose-100 max-md:bg-white/[0.07] max-md:border-pink-300/20 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Gift className="w-5 h-5 text-rose-500 max-md:text-pink-300" />
          <h2 className="text-base font-bold text-rose-900 max-md:text-rose-50">Customize Milestone Reward Messages</h2>
        </div>
        <p className="text-xs text-rose-500 max-md:text-pink-200/80">
          Personalize the cute romantic notes she unlocks when reaching each hydration milestone!
        </p>

        <div className="space-y-3">
          {milestones.map((m) => (
            <div key={m.id || m.type} className="p-3 bg-rose-50/60 rounded-2xl border border-rose-100 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-rose-900">
                <span>
                  {m.emoji} {m.name} ({m.threshold} ml)
                </span>
                {savedId === m.id && (
                  <span className="text-emerald-600 flex items-center gap-1 text-[11px]">
                    <Check className="w-3 h-3" /> Saved
                  </span>
                )}
              </div>
              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <input
                  type="text"
                  value={drafts[m.id] ?? m.text}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [m.id]: e.target.value }))}
                  className="flex-1 min-w-0 px-3 py-1.5 bg-white border border-rose-200 rounded-xl text-xs text-rose-800 focus:outline-none focus:ring-1 focus:ring-rose-400"
                />
                <button
                  type="button"
                  disabled={savingMilestoneId === m.id}
                  onClick={() => handleSaveMilestone(m.id)}
                  className="px-3 py-1.5 bg-rose-500 text-white text-xs font-bold rounded-xl hover:bg-rose-600 disabled:opacity-60"
                >
                  {savingMilestoneId === m.id ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Send Note & Little Moments Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Send Appreciation Message */}
        <div className="bg-white/70 backdrop-blur-md rounded-3xl p-6 border border-rose-100 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-rose-900 flex items-center gap-2">
            <Send className="w-4 h-4 text-rose-500" />
            Send Her an Appreciation Note
          </h2>
          <p className="text-xs text-rose-500">
            Write a quick romantic message that will pop up on her dashboard to encourage her!
          </p>

          <form onSubmit={handleSendNote} className="space-y-3">
            <textarea
              rows={3}
              placeholder="e.g. You're doing so great my love! Remember to take a break and sip water... ❤️"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              className="w-full p-3 text-xs border border-rose-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-rose-300 resize-none"
            />
            <button
              type="submit"
              disabled={sendingNote || !noteText.trim()}
              className="w-full py-3 bg-gradient-to-r from-rose-500 to-pink-500 text-white text-xs font-bold rounded-xl shadow-md shadow-rose-200 hover:opacity-95 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
            >
              <Heart className="w-4 h-4 fill-white" />
              <span>{sendingNote ? 'Sending...' : 'Send Note to Her Dashboard'}</span>
            </button>
            {sentSuccess && (
              <p className="text-center text-xs font-bold text-emerald-600 animate-fade-in">
                ✓ Message sent to her dashboard! 💕
              </p>
            )}
          </form>

          {loveNotes.length > 0 && (
            <div className="pt-3 border-t border-rose-100 space-y-2 max-h-40 overflow-y-auto">
              {loveNotes.slice(0, 4).map((note) => (
                <div key={note.id} className="text-[11px] p-2 bg-rose-50/70 rounded-xl flex items-center justify-between gap-2">
                  <span className="truncate text-rose-900">"{note.text}"</span>
                  <span className={`shrink-0 font-bold ${note.read ? 'text-emerald-600' : 'text-rose-400'}`}>
                    {note.read ? 'Seen ✓' : 'Sent'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Little Moments of Care Showcase */}
        <div className="bg-gradient-to-br from-rose-50 to-pink-50 rounded-3xl p-6 border border-rose-100/80 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-rose-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-rose-500" />
            Little Moments of Care ❤️
          </h2>
          <div className="space-y-2 text-xs text-rose-800">
            <div className="p-3 bg-white/80 rounded-2xl border border-rose-100">
              "Every sip makes me happy because you're taking care of yourself."
            </div>
            <div className="p-3 bg-white/80 rounded-2xl border border-rose-100">
              "You deserve all the love, happiness, and hydration in the world."
            </div>
            <div className="p-3 bg-white/80 rounded-2xl border border-rose-100">
              "Drink water, stay healthy, and keep smiling today!"
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BoyfriendDashboard;
