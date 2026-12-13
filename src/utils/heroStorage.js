const SAVED_HEROES_KEY = 'tawazun_saved_heroes';
export const ACTIVE_TOKEN_KEY = 'tawazun_active_token';

export function getSavedHeroes() {
  try {
    const raw = localStorage.getItem(SAVED_HEROES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function upsertSavedHero(hero) {
  const heroes = getSavedHeroes();
  const index = heroes.findIndex((item) => item.patient_id === hero.patient_id);

  if (index >= 0) {
    heroes[index] = { ...heroes[index], ...hero };
  } else {
    heroes.push(hero);
  }

  localStorage.setItem(SAVED_HEROES_KEY, JSON.stringify(heroes));
  return heroes;
}

export function removeSavedHero(patientId) {
  const heroes = getSavedHeroes().filter((item) => item.patient_id !== patientId);
  localStorage.setItem(SAVED_HEROES_KEY, JSON.stringify(heroes));
  return heroes;
}

export function extractHeroProfile(user, token) {
  const patient = user?.patient || {};
  const gamification = patient?.gamification || {};

  return {
    patient_id: patient.id || user.id,
    user_id: user.id,
    name: user.name || 'Hero',
    avatar_url: gamification.ai_avatar_url || null,
    level: gamification.current_level || 1,
    total_xp: gamification.total_xp || 0,
    token,
  };
}