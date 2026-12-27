import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/axios';
import {
  ACTIVE_TOKEN_KEY,
  clearAllSavedHeroes,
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

      // عزل كامل: نرفض أي حساب ليس طفلاً
      if (userData?.primary_role !== 'patient' || userData?.patient?.ui_mode !== 'kids') {
        clearActiveSession();
        return null;
      }

      setActiveUser(userData);
      const existing = getSavedHeroes().find(
        (h) => Number(h.patient_id) === Number(userData.patient.id)
      );
      if (existing) {
        const { heroes } = upsertSavedHero(
          extractHeroProfile(userData, existing.device_signature)
        );
        setSavedHeroes(heroes);
      }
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
      login_code: loginCode.trim().toUpperCase(),
    });

    const token = data.token;
    const userData = data.user;
    const profile = extractHeroProfile(userData, data.device_signature);
    const { heroes, alreadyExisted, switchedFamily } = upsertSavedHero(profile);

    sessionStorage.setItem(ACTIVE_TOKEN_KEY, token);
    setActiveUser(userData);
    setSavedHeroes(heroes);

    return {
      user: userData,
      profile,
      needsPinSetup: Boolean(data.needs_pin_setup),
      alreadyExisted,
      switchedFamily,
    };
  };

  const loginWithPin = async (hero, pinCode) => {
    try {
      const { data } = await api.post('/auth/kid-pin-login', {
        patient_id: hero.patient_id,
        pin_code: pinCode,
        device_signature: hero.device_signature,
      });

      const token = data.token;
      const userData = data.user;
      const profile = extractHeroProfile(userData, data.device_signature || hero.device_signature);
      const { heroes } = upsertSavedHero(profile);

      sessionStorage.setItem(ACTIVE_TOKEN_KEY, token);
      setActiveUser(userData);
      setSavedHeroes(heroes);
      return { ok: true, user: userData };
    } catch (err) {
      const codeExpired = Boolean(err.response?.data?.code_expired);
      if (codeExpired) {
        setSavedHeroes(removeSavedHero(hero.patient_id));
      }
      return {
        ok: false,
        codeExpired,
        message: err.response?.data?.message || 'Wrong PIN. Try again!',
      };
    }
  };

  const setupPin = async (pinCode) => {
    await api.post('/patient/pin', { pin_code: pinCode });

    if (activeUser?.patient?.id) {
      const updatedUser = {
        ...activeUser,
        patient: { ...activeUser.patient, has_pin: true },
      };
      setActiveUser(updatedUser);

      const existing = getSavedHeroes().find(
        (h) => Number(h.patient_id) === Number(activeUser.patient.id)
      );
      if (existing) {
        const { heroes } = upsertSavedHero({ ...existing, has_pin: true });
        setSavedHeroes(heroes);
      }
    }
  };

  const switchHero = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore logout error
    }
    clearActiveSession();
  };

  const removeHeroFromDevice = (patientId) => {
    if (Number(activeUser?.patient?.id) === Number(patientId)) {
      clearActiveSession();
    }
    setSavedHeroes(removeSavedHero(patientId));
  };

  const resetFamilyDevice = () => {
    clearActiveSession();
    setSavedHeroes(clearAllSavedHeroes());
  };

  return (
    <KidAuthContext.Provider
      value={{
        savedHeroes,
        activeUser,
        loading,
        isAuthenticated: Boolean(
          activeUser &&
            activeUser.primary_role === 'patient' &&
            activeUser.patient?.ui_mode === 'kids'
        ),
        loginWithCode,
        loginWithPin,
        setupPin,
        switchHero,
        removeHeroFromDevice,
        resetFamilyDevice,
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