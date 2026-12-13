import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/axios';
import {
  ACTIVE_TOKEN_KEY,
  extractHeroProfile,
  getSavedHeroes,
  removeSavedHero,
  upsertSavedHero,
} from '../utils/heroStorage';

const KidAuthContext = createContext(null);

export function KidAuthProvider({ children }) {
  const [savedHeroes, setSavedHeroes] = useState(() => getSavedHeroes());
  const [activeUser, setActiveUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearActiveSession = useCallback(() => {
    sessionStorage.removeItem(ACTIVE_TOKEN_KEY);
    setActiveUser(null);
  }, []);

  const fetchActiveHero = useCallback(async () => {
    const token = sessionStorage.getItem(ACTIVE_TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return null;
    }

    try {
      const { data } = await api.get('/auth/me');
      const userData = data.user || data.data || data;

      if (userData?.patient?.ui_mode !== 'kids') {
        clearActiveSession();
        return null;
      }

      setActiveUser(userData);
      setSavedHeroes(upsertSavedHero(extractHeroProfile(userData, token)));
      return userData;
    } catch {
      clearActiveSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearActiveSession]);

  useEffect(() => {
    fetchActiveHero();
  }, [fetchActiveHero]);

  useEffect(() => {
    const onUnauthorized = () => clearActiveSession();
    window.addEventListener('kid:unauthorized', onUnauthorized);
    return () => window.removeEventListener('kid:unauthorized', onUnauthorized);
  }, [clearActiveSession]);

  const loginWithCode = async (loginCode) => {
    const { data } = await api.post('/auth/kid-login', {
      login_code: loginCode.trim(),
    });
    const token = data.token || data.access_token;
    const userData = data.user || data.data;

    sessionStorage.setItem(ACTIVE_TOKEN_KEY, token);
    setActiveUser(userData);
    setSavedHeroes(upsertSavedHero(extractHeroProfile(userData, token)));
    return userData;
  };

  const selectSavedHero = async (hero) => {
    sessionStorage.setItem(ACTIVE_TOKEN_KEY, hero.token);

    try {
      const { data } = await api.get('/auth/me');
      const userData = data.user || data.data || data;
      setActiveUser(userData);
      setSavedHeroes(upsertSavedHero(extractHeroProfile(userData, hero.token)));
      return { ok: true, user: userData };
    } catch {
      sessionStorage.removeItem(ACTIVE_TOKEN_KEY);
      setSavedHeroes(removeSavedHero(hero.patient_id));
      return { ok: false };
    }
  };

  const switchHero = () => {
    clearActiveSession();
  };

  const removeHeroFromDevice = (patientId) => {
    if (activeUser?.patient?.id === patientId) {
      clearActiveSession();
    }
    setSavedHeroes(removeSavedHero(patientId));
  };

  return (
    <KidAuthContext.Provider
      value={{
        savedHeroes,
        activeUser,
        loading,
        isAuthenticated: Boolean(activeUser),
        loginWithCode,
        selectSavedHero,
        switchHero,
        removeHeroFromDevice,
        refreshHero: fetchActiveHero,
      }}
    >
      {children}
    </KidAuthContext.Provider>
  );
}

export function useKidAuth() {
  const ctx = useContext(KidAuthContext);
  if (!ctx) {
    throw new Error('useKidAuth must be used inside KidAuthProvider');
  }
  return ctx;
}