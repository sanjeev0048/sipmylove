import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { authService } from '../services/authService';
import { relationshipService } from '../services/relationshipService';

export const useAuth = () => {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [partnerProfile, setPartnerProfile] = useState(null);
  const [relationship, setRelationship] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  const loadPartner = useCallback(async (currentUser, activeRel) => {
    if (!currentUser || !activeRel) {
      setPartnerProfile(null);
      return;
    }
    const partnerId =
      activeRel.boyfriend_id === currentUser.id
        ? activeRel.girlfriend_id
        : activeRel.boyfriend_id;

    if (!partnerId) {
      setPartnerProfile(null);
      return;
    }

    try {
      const p = await authService.getProfile(partnerId);
      setPartnerProfile(p);
    } catch {
      setPartnerProfile(null);
    }
  }, []);

  const loadUserContext = useCallback(
    async (currentUser) => {
      if (!currentUser) {
        setProfile(null);
        setPartnerProfile(null);
        setRelationship(null);
        return;
      }
      try {
        const [userProfile, activeRel] = await Promise.all([
          authService.getProfile(currentUser.id),
          relationshipService.getActiveRelationship(currentUser.id)
        ]);
        setProfile(userProfile);
        setRelationship(activeRel);
        await loadPartner(currentUser, activeRel);
      } catch (err) {
        setAuthError(err.message);
      }
    },
    [loadPartner]
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    authService
      .getSession()
      .then(async (sess) => {
        if (!mounted) return;
        setSession(sess);
        setUser(sess?.user ?? null);
        await loadUserContext(sess?.user ?? null);
      })
      .catch((err) => {
        if (mounted) setAuthError(err.message);
      })
      .finally(() => {
        if (mounted) setAuthLoading(false);
      });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      await loadUserContext(nextSession?.user ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserContext]);

  const refreshRelationship = useCallback(async () => {
    if (!user) return null;
    const rel = await relationshipService.getActiveRelationship(user.id);
    setRelationship(rel);
    await loadPartner(user, rel);
    return rel;
  }, [user, loadPartner]);

  return {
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
    clearPasswordRecovery: () => setIsPasswordRecovery(false)
  };
};
