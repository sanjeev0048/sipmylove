import React, { useState } from 'react';
import { Calendar, ImagePlus, Trash2, Edit3, Check, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLocalDateString } from '../services/waterService';
import RomanticRose3DKeepsake from '../components/three/RomanticRose3DKeepsake';

const CollectionPage = () => {
  const { user, unlockedRewards, streak, longestStreak, memories, addMemory, editMemory, deleteMemory } = useApp();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [memoryDate, setMemoryDate] = useState(() => getLocalDateString());
  const [isSpecialDate, setIsSpecialDate] = useState(false);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editSpecial, setEditSpecial] = useState(false);
  const [busyMemoryId, setBusyMemoryId] = useState(null);

  const handleAddMemory = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setUploading(true);
    try {
      const ok = await addMemory({ title, description, memoryDate, isSpecialDate, file });
      if (ok) {
        setTitle('');
        setDescription('');
        setIsSpecialDate(false);
        setFile(null);
      }
    } finally {
      setUploading(false);
    }
  };

  const startEditMemory = (m) => {
    setEditingId(m.id);
    setEditTitle(m.title);
    setEditDesc(m.description || '');
    setEditDate(m.memory_date);
    setEditSpecial(Boolean(m.is_special_date));
  };

  const saveEditMemory = async (id) => {
    if (busyMemoryId) return;
    setBusyMemoryId(id);
    try {
      const ok = await editMemory(id, {
        title: editTitle,
        description: editDesc,
        memoryDate: editDate,
        isSpecialDate: editSpecial
      });
      if (ok) setEditingId(null);
    } finally {
      setBusyMemoryId(null);
    }
  };

  const handleDeleteMemory = async (m) => {
    if (busyMemoryId) return;
    setBusyMemoryId(m.id);
    try {
      await deleteMemory(m);
    } finally {
      setBusyMemoryId(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h1 className="text-3xl font-extrabold text-rose-900 max-md:text-rose-50 font-serif">My Little Love Collection 🎁</h1>
        <p className="text-xs text-rose-500 max-md:text-pink-200/80">Every virtual kiss, rose, love letter, and private memory you share together!</p>
        <p className="text-[11px] font-bold text-rose-600 max-md:text-pink-300">
          Current Streak: 🔥 {streak}d · Longest Streak: 🏆 {longestStreak}d
        </p>
      </div>

      {/* Streaks Badges Section */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`p-4 rounded-3xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 text-center ${longestStreak < 3 ? 'opacity-70' : ''}`}>
          <span className="text-2xl">🔥</span>
          <p className="text-xs font-bold text-amber-900 mt-1">3-Day Hydration Streak</p>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${longestStreak >= 3 ? 'bg-amber-200 text-amber-800' : 'bg-slate-200 text-slate-600'}`}>
            {longestStreak >= 3 ? 'Unlocked ✨' : `${streak}/3 Days`}
          </span>
        </div>
        <div className={`p-4 rounded-3xl bg-gradient-to-br from-rose-50 to-pink-50 border border-rose-200 text-center ${longestStreak < 5 ? 'opacity-70' : ''}`}>
          <span className="text-2xl">💖</span>
          <p className="text-xs font-bold text-rose-900 mt-1">5-Day Hydration Streak</p>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${longestStreak >= 5 ? 'bg-rose-200 text-rose-800' : 'bg-slate-200 text-slate-600'}`}>
            {longestStreak >= 5 ? 'Unlocked ✨' : `${streak}/5 Days`}
          </span>
        </div>
        <div className={`p-4 rounded-3xl bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-200 text-center ${longestStreak < 7 ? 'opacity-70' : ''}`}>
          <span className="text-2xl">👑</span>
          <p className="text-xs font-bold text-purple-900 mt-1">7-Day Hydration Master</p>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${longestStreak >= 7 ? 'bg-purple-200 text-purple-800' : 'bg-slate-200 text-slate-600'}`}>
            {longestStreak >= 7 ? 'Unlocked ✨' : `${streak}/7 Days`}
          </span>
        </div>
      </div>

      {/* Unlocked Rewards Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-rose-900 max-md:text-rose-50">Unlocked Romantic Rewards</h2>
        {unlockedRewards.length === 0 ? (
          <div className="p-6 rounded-3xl max-md:rounded-[24px] bg-white/70 max-md:bg-white/[0.07] border border-rose-100 max-md:border-pink-300/20 text-center text-xs text-rose-400 max-md:text-pink-200/80">
            Log your first sip of water today to start unlocking rewards! ❤️
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {unlockedRewards.map((item) => (
              <div key={item.id} className="p-4 sm:p-5 rounded-3xl max-md:rounded-[26px] bg-white/80 max-md:bg-white/[0.07] backdrop-blur-md border border-rose-100 max-md:border-pink-300/20 max-md:shadow-[0_10px_30px_-10px_rgba(244,63,94,0.28)] shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-rose-900 max-md:text-rose-50 uppercase tracking-wider">
                    {item.emoji} {item.name}
                  </span>
                  <span className="text-[10px] text-rose-400 max-md:text-pink-200 bg-rose-50 max-md:bg-white/10 px-2 py-0.5 rounded-full border border-rose-100 max-md:border-pink-300/20 shrink-0">
                    {item.date} · {item.unlockedAt}
                  </span>
                </div>
                {item.type === 'rose' && (
                  <RomanticRose3DKeepsake
                    title={item.name || 'Eternal Satin Rose'}
                    subtitle="I Love You ❤️"
                    variant="compact"
                  />
                )}
                <p className="text-xs text-rose-800 max-md:text-pink-100/90 font-serif italic leading-relaxed">
                  "{item.text}"
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Private Memories & Special Dates */}
      <div className="bg-white/80 max-md:bg-white/[0.07] backdrop-blur-md rounded-3xl max-md:rounded-[26px] p-4 sm:p-6 border border-rose-100 max-md:border-pink-300/20 shadow-sm space-y-6">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-rose-500 max-md:text-pink-300" />
          <h2 className="text-base font-bold text-rose-900 max-md:text-rose-50">Our Private Memories & Special Dates 📸</h2>
        </div>

        <form onSubmit={handleAddMemory} className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 sm:p-4 bg-rose-50/60 max-md:bg-white/5 rounded-2xl max-md:rounded-[22px] border border-rose-100 max-md:border-pink-300/15">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Memory or Special Date title..."
            className="w-full min-w-0 px-3 py-2 text-xs border border-rose-200 rounded-xl bg-white"
          />
          <input
            type="date"
            value={memoryDate}
            onChange={(e) => setMemoryDate(e.target.value)}
            className="w-full min-w-0 px-3 py-2 text-xs border border-rose-200 rounded-xl bg-white"
          />
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Write a sweet note about this moment..."
            className="sm:col-span-2 px-3 py-2 text-xs border border-rose-200 rounded-xl bg-white resize-none"
          />
          <div className="flex items-center gap-2 text-xs text-rose-800">
            <input
              id="specialDateChk"
              type="checkbox"
              checked={isSpecialDate}
              onChange={(e) => setIsSpecialDate(e.target.checked)}
              className="rounded border-rose-300"
            />
            <label htmlFor="specialDateChk" className="font-semibold">
              Mark as Special Date ✨
            </label>
          </div>
          <label className="flex items-center justify-center gap-2 px-3 py-2 bg-white border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 cursor-pointer hover:bg-rose-50">
            <ImagePlus className="w-4 h-4 text-rose-500" />
            <span className="truncate">{file ? file.name : 'Upload Private Photo'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
          <button
            type="submit"
            disabled={uploading}
            className="sm:col-span-2 py-2.5 bg-gradient-to-r from-rose-500 to-pink-500 text-white text-xs font-bold rounded-xl shadow-md shadow-rose-200 hover:opacity-95 disabled:opacity-60"
          >
            {uploading ? 'Saving Memory...' : 'Save Private Memory ❤️'}
          </button>
        </form>

        {memories.length === 0 ? (
          <p className="text-center text-xs text-rose-400 py-4">No memories saved yet. Add your first special moment above!</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {memories.map((m) => (
              <div key={m.id} className="p-4 rounded-2xl bg-rose-50/40 border border-rose-100 space-y-2">
                {m.signedUrl && (
                  <img
                    src={m.signedUrl}
                    alt={m.title}
                    className="w-full h-44 object-cover rounded-xl border border-rose-100"
                  />
                )}
                {editingId === m.id ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-rose-200 rounded-xl bg-white"
                    />
                    <input
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-rose-200 rounded-xl bg-white"
                    />
                    <textarea
                      rows={2}
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-rose-200 rounded-xl bg-white resize-none"
                    />
                    <label className="flex items-center gap-2 text-xs text-rose-800">
                      <input
                        type="checkbox"
                        checked={editSpecial}
                        onChange={(e) => setEditSpecial(e.target.checked)}
                      />
                      <span>Special Date ✨</span>
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyMemoryId === m.id}
                        onClick={() => saveEditMemory(m.id)}
                        className="px-3 py-1 bg-emerald-500 text-white text-xs font-bold rounded-lg flex items-center gap-1 disabled:opacity-60"
                      >
                        <Check className="w-3 h-3" /> Save
                      </button>
                      <button
                        type="button"
                        disabled={busyMemoryId === m.id}
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1 bg-slate-200 text-slate-700 text-xs font-bold rounded-lg flex items-center gap-1 disabled:opacity-60"
                      >
                        <X className="w-3 h-3" /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-rose-900">
                        {m.is_special_date ? '✨ ' : ''}
                        {m.title}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-rose-400">{m.memory_date}</span>
                        {m.created_by === user?.id && (
                          <>
                            <button
                              type="button"
                              disabled={busyMemoryId === m.id}
                              onClick={() => startEditMemory(m)}
                              className="text-rose-400 hover:text-rose-700 disabled:opacity-50"
                              title="Edit memory"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={busyMemoryId === m.id}
                              onClick={() => handleDeleteMemory(m)}
                              className="text-rose-400 hover:text-red-600 disabled:opacity-50"
                              title="Delete memory"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    {m.description && <p className="text-xs text-rose-700">{m.description}</p>}
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CollectionPage;
