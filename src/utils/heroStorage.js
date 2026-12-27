export const ACTIVE_TOKEN_KEY = 'tawazun_kid_active_token'; 
const SAVED_HEROES_KEY = 'tawazun_saved_heroes_v2';
const FAMILY_ID_KEY = 'tawazun_family_guardian_id';

export function getSavedHeroes() {
  try {
    const raw = localStorage.getItem(SAVED_HEROES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const familyId = localStorage.getItem(FAMILY_ID_KEY);

    if (!Array.isArray(parsed)) return [];

    const seen = new Set();
    return parsed.filter((h) => {
      const pid = Number(h?.patient_id);
      if (!pid || !h?.device_signature) return false;
      if (familyId && Number(h.guardian_id) !== Number(familyId)) return false;
      if (seen.has(pid)) return false;
      seen.add(pid);
      return true;
    });
  } catch {
    return [];
  }
}

export function extractHeroProfile(userData, deviceSignature) {
  const patient = userData?.patient || {};
  const gamification = patient?.gamification || {};

  return {
    patient_id: Number(patient.id),
    guardian_id: Number(patient.guardian_id),
    name: userData?.name || 'Hero',
    level: gamification.current_level ?? 1,
    avatar_url: gamification.avatar_url || gamification.avatar || userData?.avatar_url || null,
    has_pin: Boolean(patient.has_pin),
    device_signature: deviceSignature,
  };
}

export function upsertSavedHero(profile) {
  if (!profile?.patient_id || !profile?.guardian_id) {
    return getSavedHeroes();
  }

  const currentFamilyId = localStorage.getItem(FAMILY_ID_KEY);
  let heroes = getSavedHeroes();
  let switchedFamily = false;

if (currentFamilyId && Number(currentFamilyId) !== Number(profile.guardian_id)) {
    heroes = [];
    switchedFamily = true;
  }

  localStorage.setItem(FAMILY_ID_KEY, String(profile.guardian_id));

  const index = heroes.findIndex((h) => Number(h.patient_id) === Number(profile.patient_id));
  const alreadyExisted = index !== -1;

  if (alreadyExisted) {
    heroes[index] = {
      ...heroes[index],
      ...profile,
      device_signature: profile.device_signature || heroes[index].device_signature,
    };
  } else {
    heroes.push(profile);
  }

  localStorage.setItem(SAVED_HEROES_KEY, JSON.stringify(heroes));
  return { heroes, alreadyExisted, switchedFamily };
}

export function removeSavedHero(patientId) {
  const heroes = getSavedHeroes().filter((h) => Number(h.patient_id) !== Number(patientId));
  localStorage.setItem(SAVED_HEROES_KEY, JSON.stringify(heroes));
  if (heroes.length === 0) {
    localStorage.removeItem(FAMILY_ID_KEY);
  }
  return heroes;
}

export function clearAllSavedHeroes() {
  localStorage.removeItem(SAVED_HEROES_KEY);
  localStorage.removeItem(FAMILY_ID_KEY);
  return [];
}