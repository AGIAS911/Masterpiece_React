import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Activity,
  Camera,
  Gamepad2,
  Gift,
  GraduationCap,
  HelpCircle,
  LogOut,
  Play,
  ShieldCheck,
  Sparkles,
  Syringe,
  Utensils,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import api from '../api/axios';
import { useKidAuth } from '../context/KidAuthContext';
import { STATIONS } from '../game/constants';
import { COMPANIONS_CATALOG } from '../game/companion3DBuilder';
import HeroHouse3DCanvas from '../components/HeroHouse3DCanvas';
import LabibGuideBox from '../components/LabibGuideBox';
import AiAvatarCreator from '../components/AiAvatarCreator';
import HouseActionModals from '../components/HouseActionModals';
import CompanionModal from '../components/CompanionModal';
import { playCatchSound, playGiftSound, playVictorySound } from '../utils/soundFx';

const ROOM_STYLES = {
  kitchen: {
    bg: 'from-amber-400 to-orange-500',
    border: 'border-orange-600',
  },
  clinic: {
    bg: 'from-emerald-400 to-teal-500',
    border: 'border-teal-700',
  },
  bedroom: {
    bg: 'from-pink-500 to-fuchsia-600',
    border: 'border-fuchsia-800',
  },
  playroom: {
    bg: 'from-indigo-500 via-violet-500 to-cyan-500',
    border: 'border-indigo-700',
  },
};

const COMPANION_ICONS = {
  labib_bot: '🤖',
  star_owl: '🦉',
  emerald_fox: '🦊',
  crystal_wolf: '🐺',
  sky_griffin: '🦅',
  solar_phoenix: '🔥',
  cosmic_dragon: '🐉',
};

export default function KidsWorldPage() {
  const { activeUser, switchHero, refreshHero } = useKidAuth();
  const navigate = useNavigate();
  const houseRef = useRef(null);

  const [dashboard, setDashboard] = useState(null);
  const [gamificationData, setGamificationData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [heroSpriteUrl, setHeroSpriteUrl] = useState(null);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showCompanions, setShowCompanions] = useState(false);
  const [highlightedRoom, setHighlightedRoom] = useState(null);
  const [nearbyStation, setNearbyStation] = useState(null);
  const [activeStation, setActiveStation] = useState(null);
  const [actionModal, setActionModal] = useState(null);

  const [claimingGiftId, setClaimingGiftId] = useState(null);
  const [banner, setBanner] = useState('');

  const loadWorld = useCallback(async () => {
    try {
      const [dashRes, gamRes] = await Promise.all([
        api.get('/patient/dashboard'),
        api.get('/patient/gamification'),
      ]);
      setDashboard(dashRes.data);
      setGamificationData(gamRes.data);

      const profile = gamRes.data?.gamification;
      if (profile?.ai_avatar_url) {
        setHeroSpriteUrl(profile.ai_avatar_url);
      }
      if (profile && !profile.has_completed_tutorial) {
        setShowTutorial(true);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorld();
  }, [loadWorld]);

  const handleTutorialFinish = async () => {
    setShowTutorial(false);
    setHighlightedRoom(null);

    if (!gamificationData?.gamification?.has_completed_tutorial) {
      try {
        await api.post('/patient/gamification/complete-tutorial');
        playVictorySound();
        confetti({ particleCount: 90, spread: 75, origin: { y: 0.65 } });
        setBanner('Awesome hero! You earned +30 XP for completing the mansion tour with Labib!');
        await Promise.all([loadWorld(), refreshHero()]);
      } catch {
        return;
      }
    }
  };

  const handleActionSuccess = async (message, leveledUp = false) => {
    setBanner(leveledUp ? `LEVEL UP! ${message}` : message);
    if (leveledUp) {
      playVictorySound();
      confetti({ particleCount: 130, spread: 85, origin: { y: 0.6 } });
    } else {
      playCatchSound();
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
    }
    await Promise.all([loadWorld(), refreshHero()]);
  };

  const handleClaimGift = async (gift) => {
    setClaimingGiftId(gift.id);
    try {
      const { data } = await api.post(`/patient/gamification/claim/${gift.id}`);
      playGiftSound();
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
      const gained = data?.result?.points_claimed || gift.points;
      setBanner(`Doctor gift opened! +${gained} XP added to your hero!`);
      await Promise.all([loadWorld(), refreshHero()]);
    } finally {
      setClaimingGiftId(null);
    }
  };

  const handleSelectCompanion = async (companionKey) => {
    const { data } = await api.post('/patient/gamification/companion', {
      companion_key: companionKey,
    });
    setGamificationData((prev) => ({
      ...(prev || {}),
      gamification: data.gamification || prev?.gamification,
      selected_companion: data.selected_companion,
      companions: data.companions,
      next_companion: data.next_companion,
    }));
    playCatchSound();
    confetti({ particleCount: 70, spread: 65, origin: { y: 0.65 } });
    setBanner(data.message || 'New companion equipped!');
    setShowCompanions(false);
  };

  const handleQuotaChange = (nextQuota) => {
    setGamificationData((prev) => ({
      ...(prev || {}),
      ai_avatar_quota: nextQuota,
    }));
  };

  const handleSwitchHero = async () => {
    await switchHero();
    navigate('/', { replace: true });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-indigo-950 via-indigo-900 to-sky-900 text-white">
        <div className="h-14 w-14 animate-spin rounded-full border-4 border-amber-400 border-t-transparent" />
        <p className="mt-4 text-sm font-extrabold tracking-wide text-indigo-200">
          Building 3D Hero Mansion...
        </p>
      </div>
    );
  }

  const profile = gamificationData?.gamification || {};
  const level = profile.current_level || 1;
  const totalXp = profile.total_xp || 0;
  const xpIntoLevel = totalXp % 100;
  const xpPercent = Math.min(100, Math.max(6, xpIntoLevel));
  const unclaimedGifts = gamificationData?.unclaimed_gifts || [];
  const latestGlucose = dashboard?.latest_glucose;
  const academyProgress = gamificationData?.academy_progress || {
    completed_count: 0,
    total_lessons: 5,
  };

  const rawUnlocked = profile.unlocked_items;
  const unlockedItems = Array.isArray(rawUnlocked)
    ? rawUnlocked
    : Array.isArray(rawUnlocked?.items)
      ? rawUnlocked.items
      : [];

  const selectedCompanion =
    gamificationData?.selected_companion ||
    (!Array.isArray(rawUnlocked) && rawUnlocked?.selected_companion) ||
    'labib_bot';

  const companions = Array.isArray(gamificationData?.companions) ? gamificationData.companions : [];
  const currentCompanionInfo =
    COMPANIONS_CATALOG.find((c) => c.key === selectedCompanion) || COMPANIONS_CATALOG[0];
  const unlockedCompanionsCount = companions.length
    ? companions.filter((c) => c.unlocked).length
    : COMPANIONS_CATALOG.filter((c) => totalXp >= c.required_xp).length;

  const glucoseVal = latestGlucose?.reading_value;
  const glucoseBadgeClass = !glucoseVal
    ? 'bg-slate-100 text-slate-600'
    : glucoseVal < 70 || glucoseVal > 250
      ? 'bg-rose-500/15 text-rose-700 ring-1 ring-rose-300'
      : glucoseVal > 180
        ? 'bg-amber-500/15 text-amber-800 ring-1 ring-amber-300'
        : 'bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-300';

  if (!heroSpriteUrl) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-sky-50 to-amber-50 p-4 sm:p-8">
        <AiAvatarCreator
          isFirstTime={true}
          totalXp={totalXp}
          aiQuota={gamificationData?.ai_avatar_quota}
          onQuotaChange={handleQuotaChange}
          onSaved={async (savedUrl, localDataUrl) => {
            setHeroSpriteUrl(localDataUrl || savedUrl);
            await Promise.all([loadWorld(), refreshHero()]);
          }}
        />
      </div>
    );
  }

  const inputLocked =
    showTutorial || showCompanions || Boolean(activeStation) || Boolean(actionModal);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[radial-gradient(ellipse_at_top,_#e0e7ff_0%,_#f0f9ff_45%,_#fef3c7_100%)] pb-10 text-slate-900">
      <div className="pointer-events-none fixed -left-24 -top-24 h-72 w-72 rounded-full bg-indigo-300/30 blur-3xl" />
      <div className="pointer-events-none fixed -right-24 top-1/3 h-80 w-80 rounded-full bg-cyan-300/30 blur-3xl" />

      <div className="relative mx-auto max-w-6xl space-y-4 px-3 pt-4 sm:px-6">
        <motion.header
          initial={{ y: -14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-white/90 bg-white/85 px-4 py-3 shadow-lg shadow-indigo-900/5 backdrop-blur-md"
        >
          <div className="flex items-center gap-3.5">
            <div className="relative">
              <img
                src={heroSpriteUrl}
                alt={activeUser?.name}
                className="h-14 w-14 rounded-2xl border-2 border-indigo-500 bg-gradient-to-br from-indigo-50 to-sky-100 object-contain p-0.5 shadow-md"
              />
              <span className="absolute -bottom-1.5 -right-1.5 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-gradient-to-r from-amber-400 to-orange-500 px-1.5 text-[11px] font-black text-white shadow">
                {level}
              </span>
            </div>

            <div className="min-w-[160px] sm:min-w-[210px]">
              <div className="flex items-center justify-between gap-2">
                <h1 className="truncate text-base font-black text-slate-900 sm:text-lg">
                  {activeUser?.name}&apos;s 3D Mansion
                </h1>
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-600">
                  <Zap className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                  {totalXp} XP
                </span>
              </div>

              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/90 p-0.5">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${xpPercent}%` }}
                  transition={{ type: 'spring', stiffness: 120, damping: 18 }}
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-400"
                />
              </div>
              <p className="mt-0.5 text-[10px] font-bold text-slate-500">
                {100 - xpIntoLevel} XP to Level {level + 1}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {latestGlucose && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-2xl px-3 py-1.5 text-xs font-extrabold ${glucoseBadgeClass}`}
              >
                <Activity className="h-3.5 w-3.5" />
                {glucoseVal} mg/dL
              </div>
            )}

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => setShowCompanions(true)}
              className="inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-violet-800 bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3.5 py-2 text-xs font-black text-white shadow-md transition active:translate-y-0.5 active:border-b-0"
            >
              <span className="text-sm">{COMPANION_ICONS[selectedCompanion] || '🤖'}</span>
              <span>{currentCompanionInfo.name}</span>
              <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-extrabold">
                {unlockedCompanionsCount}/{COMPANIONS_CATALOG.length}
              </span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => navigate('/school')}
              className="inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-emerald-800 bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-2 text-xs font-black text-white shadow-md transition active:translate-y-0.5 active:border-b-0"
            >
              <GraduationCap className="h-4 w-4" />
              <span>School</span>
              <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-extrabold">
                {academyProgress.completed_count}/{academyProgress.total_lessons}
              </span>
            </motion.button>

            {unclaimedGifts.length > 0 && (
              <motion.button
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ repeat: Infinity, duration: 1.8 }}
                type="button"
                onClick={() => houseRef.current?.walkToStation('gifts')}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-2 text-xs font-black text-white shadow-md shadow-amber-300/60"
              >
                <Gift className="h-4 w-4" />
                {unclaimedGifts.length} Gift{unclaimedGifts.length > 1 ? 's' : ''}
              </motion.button>
            )}

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => navigate('/arcade')}
              className="inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-indigo-800 bg-gradient-to-r from-indigo-600 to-cyan-500 px-4 py-2 text-xs font-black text-white shadow-md transition active:translate-y-0.5 active:border-b-0"
            >
              <Gamepad2 className="h-4 w-4" />
              Mini-Games
            </motion.button>

            <button
              type="button"
              onClick={() => setShowTutorial(true)}
              title="Replay Labib's mansion tour"
              className="flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 transition hover:bg-indigo-100 hover:text-indigo-700"
            >
              <HelpCircle className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={handleSwitchHero}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="h-4 w-4" />
              Switch
            </button>
          </div>
        </motion.header>

        <AnimatePresence>
          {banner && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-pink-500 px-5 py-3 text-sm font-black text-white shadow-lg"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 shrink-0" />
                <span>{banner}</span>
              </div>
              <button
                type="button"
                onClick={() => setBanner('')}
                className="rounded-full bg-white/20 p-1 hover:bg-white/30"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="relative">
          <HeroHouse3DCanvas
            ref={houseRef}
            spriteUrl={heroSpriteUrl}
            heroName={activeUser?.name || 'Hero'}
            companionId={selectedCompanion}
            inputLocked={inputLocked}
            highlightedRoom={highlightedRoom}
            giftsCount={unclaimedGifts.length}
            onNearbyStation={setNearbyStation}
            onOpenStation={setActiveStation}
          />

          <AnimatePresence>
            {nearbyStation && !inputLocked && (
              <motion.button
                key={nearbyStation.id}
                initial={{ opacity: 0, y: 18, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.9 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={() => setActiveStation(nearbyStation)}
                style={{ borderColor: nearbyStation.hex }}
                className="absolute bottom-5 left-1/2 z-20 -translate-x-1/2 inline-flex items-center gap-2 rounded-full border-2 bg-slate-900/95 px-6 py-3 text-sm font-black text-white shadow-2xl backdrop-blur-md"
              >
                <span className="text-lg">{nearbyStation.icon}</span>
                Open {nearbyStation.name}
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STATIONS.filter((s) => !s.optional).map((s) => {
            const theme = ROOM_STYLES[s.id] || ROOM_STYLES.playroom;
            return (
              <motion.button
                key={s.id}
                whileHover={{ y: -3 }}
                whileTap={{ y: 1, scale: 0.98 }}
                type="button"
                onClick={() => houseRef.current?.walkToStation(s.id)}
                className="group flex items-center gap-3 rounded-2xl border-2 border-white bg-white/95 p-3 text-left shadow-md transition hover:shadow-lg"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-b-4 bg-gradient-to-br text-2xl text-white shadow-sm ${theme.bg} ${theme.border}`}
                >
                  {s.icon}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-black text-slate-900">
                    {s.name}
                  </p>
                  <p className="truncate text-[11px] font-bold text-slate-500">
                    {s.label}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {showTutorial && (
        <LabibGuideBox
          onHighlightRoom={setHighlightedRoom}
          onFinish={handleTutorialFinish}
        />
      )}

      <CompanionModal
        open={showCompanions}
        onClose={() => setShowCompanions(false)}
        totalXp={totalXp}
        selectedCompanion={selectedCompanion}
        companions={companions}
        onSelectCompanion={handleSelectCompanion}
      />

      <AnimatePresence>
        {activeStation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveStation(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.92, y: 16, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border-4 border-white bg-white p-6 text-center text-slate-900 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setActiveStation(null)}
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
              >
                <X className="h-5 w-5" />
              </button>

              {activeStation.id === 'bedroom' && (
                <AiAvatarCreator
                  isFirstTime={false}
                  totalXp={totalXp}
                  aiQuota={gamificationData?.ai_avatar_quota}
                  onQuotaChange={handleQuotaChange}
                  onSaved={async (savedUrl, localDataUrl) => {
                    setHeroSpriteUrl(localDataUrl || savedUrl);
                    setActiveStation(null);
                    confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
                    await Promise.all([loadWorld(), refreshHero()]);
                  }}
                  onCancel={() => setActiveStation(null)}
                />
              )}

              {activeStation.id === 'playroom' && (
                <div className="space-y-5 py-2">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 text-white shadow-xl shadow-indigo-200">
                    <Camera className="h-10 w-10" />
                  </div>

                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      100% On-Device Private Camera
                    </span>
                    <h2 className="mt-3 text-2xl font-black text-slate-900">
                      Hero Mini-Game Arena
                    </h2>
                    <p className="mx-auto mt-1.5 max-w-md text-sm font-semibold text-slate-500">
                      Play Stage 1 with your camera, unlock Stage 2 at Level 5, and preview upcoming hero worlds!
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-xs font-extrabold">
                    <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                      <p className="text-2xl">🍎🥦</p>
                      <p className="mt-1">Catch Healthy</p>
                    </div>
                    <div className="rounded-2xl bg-rose-50 p-3 text-rose-700">
                      <p className="text-2xl">🍩🍬</p>
                      <p className="mt-1">Dodge Sweets</p>
                    </div>
                    <div className="rounded-2xl bg-amber-50 p-3 text-amber-700">
                      <p className="text-2xl">⚡🏆</p>
                      <p className="mt-1">Win Up To 60 XP</p>
                    </div>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => {
                        setActiveStation(null);
                        navigate('/arcade');
                      }}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 py-3.5 text-sm font-black text-white shadow-lg transition hover:brightness-105 active:translate-y-0.5 active:border-b-0"
                    >
                      <Gamepad2 className="h-5 w-5" />
                      All Game Stages
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => {
                        setActiveStation(null);
                        navigate('/workout');
                      }}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-r from-emerald-500 to-teal-500 py-3.5 text-sm font-black text-white shadow-lg transition hover:brightness-105 active:translate-y-0.5 active:border-b-0"
                    >
                      <Play className="h-5 w-5 fill-current" />
                      Quick AR Stage 1
                    </motion.button>
                  </div>
                </div>
              )}

              {activeStation.id === 'kitchen' && (
                <div className="space-y-5 py-2">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg">
                    <Utensils className="h-8 w-8" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black">Smart Kitchen</h2>
                    <p className="mt-1 text-sm font-semibold text-slate-500">
                      Scan your plate with AI or pick a quick healthy meal to earn XP!
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <motion.button
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => {
                        setActiveStation(null);
                        setActionModal('ai_meal');
                      }}
                      className="rounded-3xl border-b-4 border-indigo-800 bg-gradient-to-br from-indigo-600 to-cyan-500 p-5 text-white shadow-md"
                    >
                      <Wand2 className="mx-auto h-8 w-8" />
                      <p className="mt-2.5 text-base font-black">AI Meal Scanner</p>
                      <p className="mt-1 text-xs font-bold text-white/90">
                        Snap or type your meal (+10 XP)
                      </p>
                    </motion.button>
                    <motion.button
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => {
                        setActiveStation(null);
                        setActionModal('quick_meal');
                      }}
                      className="rounded-3xl border-b-4 border-emerald-700 bg-gradient-to-br from-emerald-500 to-teal-500 p-5 text-white shadow-md"
                    >
                      <span className="text-3xl">🥗</span>
                      <p className="mt-2 text-base font-black">Smart Fridge</p>
                      <p className="mt-1 text-xs font-bold text-white/90">
                        Quick healthy picks (+10 XP)
                      </p>
                    </motion.button>
                  </div>
                </div>
              )}

              {activeStation.id === 'clinic' && (
                <div className="space-y-5 py-2">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg">
                    <Activity className="h-8 w-8" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black">Health Corner</h2>
                    <p className="mt-1 text-sm font-semibold text-slate-500">
                      Log your daily readings for your doctor and boost your Hero Level!
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <motion.button
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => {
                        setActiveStation(null);
                        setActionModal('glucose');
                      }}
                      className="rounded-3xl border-b-4 border-indigo-800 bg-indigo-600 p-4 text-white shadow-md"
                    >
                      <p className="text-3xl">🩸</p>
                      <p className="mt-2 text-sm font-black">Blood Glucose</p>
                      <p className="mt-0.5 text-xs font-bold text-indigo-100">+15 XP</p>
                    </motion.button>
                    <motion.button
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={() => {
                        setActiveStation(null);
                        setActionModal('insulin');
                      }}
                      className="rounded-3xl border-b-4 border-cyan-800 bg-cyan-600 p-4 text-white shadow-md"
                    >
                      <Syringe className="mx-auto h-8 w-8" />
                      <p className="mt-2 text-sm font-black">Insulin Dose</p>
                      <p className="mt-0.5 text-xs font-bold text-cyan-100">+15 XP</p>
                    </motion.button>
                  </div>
                </div>
              )}

              {activeStation.id === 'gifts' && (
                <div className="space-y-4 py-2">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg">
                    <Gift className="h-8 w-8" />
                  </div>
                  <h2 className="text-2xl font-black">Doctor Gift Chest</h2>
                  {unclaimedGifts.length === 0 ? (
                    <p className="text-sm font-semibold text-slate-400">
                      All gifts opened! Keep logging to earn more surprises.
                    </p>
                  ) : (
                    <div className="space-y-3 text-left">
                      {unclaimedGifts.map((gift) => (
                        <motion.button
                          key={gift.id}
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.98 }}
                          type="button"
                          disabled={claimingGiftId === gift.id}
                          onClick={() => handleClaimGift(gift)}
                          className="flex w-full items-center justify-between rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 p-4 shadow-sm transition hover:border-amber-500 disabled:opacity-60"
                        >
                          <div>
                            <p className="text-base font-black text-slate-900">
                              +{gift.points} Bonus XP!
                            </p>
                            <p className="text-xs font-semibold text-slate-600">
                              {gift.message || 'Special reward from your doctor!'}
                            </p>
                          </div>
                          <span className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-xs font-black text-white shadow">
                            {claimingGiftId === gift.id ? 'Opening...' : 'Open Gift'}
                          </span>
                        </motion.button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <HouseActionModals
        activeModal={actionModal}
        onClose={() => setActionModal(null)}
        onSuccess={handleActionSuccess}
        level={level}
        unlockedItems={unlockedItems}
        unclaimedGifts={unclaimedGifts}
        onClaimGift={handleClaimGift}
        claimingGiftId={claimingGiftId}
      />
    </div>
  );
}