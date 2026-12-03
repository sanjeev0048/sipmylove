import React, { useState, useEffect, useRef } from 'react';
import { Heart, Copy, Check, Link2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const RelationshipPairingCard = () => {
  const { relationship, partnerProfile, createInvite, joinByCode } = useApp();
  const [inviteInput, setInviteInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [localError, setLocalError] = useState(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  if (relationship?.status === 'active') {
    const partnerLabel =
      partnerProfile?.full_name?.trim() ||
      (partnerProfile?.role === 'boyfriend' ? 'Boyfriend' : 'Girlfriend');

    return (
      <div className="bg-white/75 backdrop-blur-md rounded-2xl max-md:rounded-[22px] px-4 py-3 border border-rose-100 max-md:bg-white/[0.07] max-md:border-pink-300/20 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-rose-800 max-md:text-rose-50">
          <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
          <span className="font-bold">Paired with {partnerLabel}</span>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold uppercase text-[10px]">
          {relationship.status}
        </span>
      </div>
    );
  }

  const handleCreateInvite = async () => {
    setBusy(true);
    setLocalError(null);
    try {
      await createInvite();
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setBusy(true);
    setLocalError(null);
    try {
      await joinByCode(inviteInput);
      setInviteInput('');
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    if (!relationship?.invite_code) return;
    await navigator.clipboard.writeText(relationship.invite_code);
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white/85 backdrop-blur-md rounded-3xl max-md:rounded-[26px] p-4 sm:p-6 border-2 border-rose-200 max-md:bg-white/[0.07] max-md:border-pink-300/25 max-md:shadow-[0_12px_34px_-10px_rgba(244,63,94,0.3)] shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link2 className="w-5 h-5 text-rose-500 max-md:text-pink-300" />
          <h2 className="text-base font-bold text-rose-900 max-md:text-rose-50">Pair With Your Partner 💕</h2>
        </div>
        {relationship?.status && (
          <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold uppercase text-[10px]">
            {relationship.status}
          </span>
        )}
      </div>

      {relationship?.invite_code ? (
        <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="min-w-0 w-full sm:w-auto text-center sm:text-left">
            <p className="text-xs text-rose-600 font-semibold">Share this private invite code with your partner:</p>
            <p className="text-base sm:text-xl font-black tracking-wider sm:tracking-widest text-rose-900 mt-1 break-all">{relationship.invite_code}</p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="px-4 py-2 bg-rose-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 hover:bg-rose-600 transition-colors"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied!' : 'Copy Code'}</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <button
            type="button"
            disabled={busy}
            onClick={handleCreateInvite}
            className="px-5 py-3 bg-gradient-to-r from-rose-500 to-pink-500 max-md:to-fuchsia-500 text-white text-xs font-bold rounded-full md:rounded-2xl shadow-md shadow-rose-200 max-md:shadow-rose-500/35 hover:opacity-95 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <Heart className="w-4 h-4 fill-white" />
            <span>{busy ? 'Creating...' : 'Create Couple Invite Code'}</span>
          </button>
          <span className="text-xs text-rose-400 text-center">or</span>
          <form onSubmit={handleJoin} className="flex-1 flex flex-wrap sm:flex-nowrap gap-2">
            <input
              type="text"
              value={inviteInput}
              onChange={(e) => setInviteInput(e.target.value)}
              placeholder="Enter partner's invite code..."
              className="flex-1 min-w-0 px-3 py-2 text-xs border border-rose-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-300 uppercase"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 bg-rose-900 text-white text-xs font-bold rounded-xl hover:bg-rose-800 disabled:opacity-60"
            >
              Join
            </button>
          </form>
        </div>
      )}

      {localError && <p className="text-xs font-semibold text-red-600">{localError}</p>}
    </div>
  );
};

export default RelationshipPairingCard;
