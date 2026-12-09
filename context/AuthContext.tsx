import { Session, User } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEMO_PROFILE } from '@/lib/demoData';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { fetchProfile, signOutUser } from '@/services/authService';
import { Profile } from '@/types';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  isAdmin: boolean;
  isDemoMode: boolean;
  enterDemoMode: () => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  profile: null,
  isLoading: true,
  isAdmin: false,
  isDemoMode: false,
  enterDemoMode: () => {},
  refreshProfile: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadProfileForUser = useCallback(async (userId: string) => {
    try {
      const p = await fetchProfile(userId);
      setProfile(p);
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    supabase.auth
      .getSession()
      .then(async ({ data: { session: initialSession } }) => {
        if (!mounted) return;
        setSession(initialSession);
        if (initialSession?.user) {
          setIsDemoMode(false);
          await loadProfileForUser(initialSession.user.id);
        }
        if (mounted) setIsLoading(false);
      })
      .catch(() => {
        if (mounted) setIsLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      if (newSession?.user) {
        setIsDemoMode(false);
        await loadProfileForUser(newSession.user.id);
      } else {
        setProfile(null);
      }
      setIsLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfileForUser]);

  const enterDemoMode = useCallback(() => {
    setIsDemoMode(true);
    setProfile(DEMO_PROFILE);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (isDemoMode) {
      setProfile(DEMO_PROFILE);
      return;
    }
    if (session?.user) {
      await loadProfileForUser(session.user.id);
    }
  }, [isDemoMode, loadProfileForUser, session?.user]);

  const signOut = useCallback(async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
      setProfile(null);
      return;
    }
    await signOutUser();
    setSession(null);
    setProfile(null);
  }, [isDemoMode]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        isLoading,
        isAdmin: !isDemoMode && profile?.role === 'admin',
        isDemoMode,
        enterDemoMode,
        refreshProfile,
        signOut,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
