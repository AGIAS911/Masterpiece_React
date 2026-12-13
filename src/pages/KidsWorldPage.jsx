import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { Camera, HelpCircle, LogOut, RotateCcw, Trophy, X } from 'lucide-react';
import api from '../api/axios';
import { useKidAuth } from '../context/KidAuthContext';
import PhaserGameCanvas from '../game/PhaserGameCanvas';
import { gameEvents } from '../game/eventBus';
import { STATIONS } from '../game/constants';
import LabibGuideBox from '../components/LabibGuideBox';
import AiAvatarCreator from '../components/AiAvatarCreator';
import HouseActionModals from '../components/HouseActionModals';
import { playCatchSound, playGiftSound, playVictorySound } from '../utils/soundFx';

export default function KidsWorldPage() {
  const { activeUser, switchHero, refreshHero } = useKidAuth();
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(null);
  const [gamificationData, setGamificationData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [heroSpriteUrl, setHeroSpriteUrl] = useState(null);
  const [showTutorial, setShowTutorial] = useState(false);
  const [highlightedRoom, setHighlightedRoom] = useState(null);
  const [nearbyStation, setNearbyStation] = useState(null);
  const [activeStation, setActiveStation] = useState(null);
  const [actionModal, setActionModal] = useState(null);

  const [catcherKey, setCatcherKey] = useState(0);
  const [catcherHud, setCatcherHud] = useState({ score: 0, lives: 3, combo: 0 });
  const [catcherResult, setCatcherResult] = useState(null);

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

  useEffect(() => {
    const onNearby = (station) => setNearbyStation(station);
    const onOpenStation = (station) => {
      setActiveStation(station);
      setCatcherResult(null);
    };
    const onCatcherHud = (hud) => setCatcherHud(hud);
    const onCatcherOver = async ({ score, earnedXp }) => {
      setCatcherResult({ score, earnedXp });
      confetti({ particleCount: 95, spread: 75, origin: { y: 0.6 } });
      try {
        const { data } = await api.post('/patient/gamification/game-score', { score });
        setCatcherResult({
          score,
          earnedXp: data?.gamification?.points_earned ?? earnedXp,
          isHighScore: data?.is_new_high_score,
        });
        await Promise.all([loadWorld(), refreshHero()]);
      } catch {
        setCatcherResult({ score, earnedXp, isHighScore: false });
      }
    };

    gameEvents.on('house:nearby-station', onNearby);
    gameEvents.on('house:open-station', onOpenStation);
    gameEvents.on('catcher:hud', onCatcherHud);
    gameEvents.on('catcher:gameover', onCatcherOver);

    return () => {
      gameEvents.off('house:nearby-station', onNearby);
      gameEvents.off('house:open-station', onOpenStation);
      gameEvents.off('catcher:hud', onCatcherHud);
      gameEvents.off('catcher:gameover', onCatcherOver);
    };
  }, [loadWorld, refreshHero]);

  const handleTutorialFinish = async () => {
    setShowTutorial(false);
    setHighlightedRoom(null);

    if (!gamificationData?.gamification?.has_completed_tutorial) {
      try {
        await api.post('/patient/gamification/complete-tutorial');
        playVictorySound();
        confetti({ particleCount: 80, spread: 70, origin: { y: 0.65 } });
        setBanner('Awesome hero! You earned +30 XP for completing the house tour with Labib! ⚡');
        await Promise.all([loadWorld(), refreshHero()]);
      } catch {
        return;
      }
    }
  };

  const handleActionSuccess = async (message, leveledUp = false) => {
    setBanner(leveledUp ? `🎉 LEVEL UP! ${message}` : message);
    if (leveledUp) {
      playVictorySound();
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
    } else {
      playCatchSound();
      confetti({ particleCount: 45, spread: 55, origin: { y: 0.7 } });
    }
    await Promise.all([loadWorld(), refreshHero()]);
  };

  const handleClaimGift = async (gift) => {
    setClaimingGiftId(gift.id);
    try {
      const { data } = await api.post(`/patient/gamification/claim/${gift.id}`);
      playGiftSound();
      confetti({ particleCount: 110, spread: 75, origin: { y: 0.6 } });
      const gained = data?.result?.points_claimed || gift.points;
      setBanner(`🎁 Doctor gift opened! +${gained} XP added to your hero!`);
      await Promise.all([loadWorld(), refreshHero()]);
    } finally {
      setClaimingGiftId(null);
    }
  };

  const handleSwitchHero = () => {
    switchHero();
    navigate('/', { replace: true });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-indigo-100 to-sky-100">
        <div className="h-14 w-14 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  const profile = gamificationData?.gamification || {};
  const level = profile.current_level || 1;
  const totalXp = profile.total_xp || 0;
  const unclaimedGifts = gamificationData?.unclaimed_gifts || [];
  const unlockedItems = Array.isArray(profile.unlocked_items) ? profile.unlocked_items : [];
  const latestGlucose = dashboard?.latest_glucose;

  if (!heroSpriteUrl) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-indigo-100 via-sky-50 to-amber-50 p-4 sm:p-8">
        <AiAvatarCreator
          isFirstTime={true}
          onSaved={async (savedUrl, localDataUrl) => {
            setHeroSpriteUrl(localDataUrl || savedUrl);
            await Promise.all([loadWorld(), refreshHero()]);
          }}
        />
      </div>
    );
  }

  const inputLocked = showTutorial || Boolean(activeStation) || Boolean(actionModal);

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-100 via-sky-50 to-amber-50 pb-8 text-slate-900">
      <div className="mx-auto max-w-4xl space-y-3 px-3 pt-4 sm:px-5">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-white bg-white/95 px-4 py-3 shadow-md">
          <div className="flex items-center gap-3">
            <img
              src={heroSpriteUrl}
              alt={activeUser?.name}
              className="h-12 w-12 rounded-full border-2 border-indigo-600 bg-indigo-50 object-contain p-0.5"
            />
            <div>
              <h1 className="text-base font-extrabold text-slate-900 sm:text-lg">
                🏠 {activeUser?.name}&apos;s Hero House
              </h1>
              <p className="text-xs font-semibold text-slate-500">
                Click anywhere to walk or use Arrow / WASD keys
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
              Level {level} ⭐
            </span>
            <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-extrabold text-indigo-700">
              {totalXp} XP ⚡
            </span>
            {latestGlucose && (
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-700">
                🩸 {latestGlucose.reading_value}
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowTutorial(true)}
              title="Replay Labib's house tour"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-indigo-100 hover:text-indigo-700"
            >
              <HelpCircle className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleSwitchHero}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              Switch
            </button>
          </div>
        </header>

        {banner && (
          <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 text-sm font-extrabold text-white shadow">
            <span>{banner}</span>
            <button type="button" onClick={() => setBanner('')}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="relative">
          <PhaserGameCanvas
            mode="house"
            spriteUrl={heroSpriteUrl}
            heroName={activeUser?.name || 'Hero'}
            inputLocked={inputLocked}
            highlightedRoom={highlightedRoom}
            giftsCount={unclaimedGifts.length}
          />

          {nearbyStation && !inputLocked && (
            <button
              type="button"
              onClick={() => setActiveStation(nearbyStation)}
              style={{ borderColor: nearbyStation.hex }}
              className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-full border-2 bg-slate-900/95 px-6 py-2.5 text-sm font-extrabold text-white shadow-xl transition hover:scale-105"
            >
              {nearbyStation.icon} Open {nearbyStation.name}
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 gap-2">
          {STATIONS.filter((s) => !s.optional).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => gameEvents.emit('react:walk-to-station', s.id)}
              className="flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-white bg-white/95 py-2.5 text-xs font-extrabold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300"
            >
              <span className="text-xl">{s.icon}</span>
              <span>{s.name}</span>
            </button>
          ))}
        </div>
      </div>

      {showTutorial && (
        <LabibGuideBox
          onHighlightRoom={setHighlightedRoom}
          onFinish={handleTutorialFinish}
        />
      )}

      {activeStation && (
        <div
          onClick={() => setActiveStation(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-4 border-white bg-white p-5 text-center text-slate-900 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setActiveStation(null)}
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
            >
              <X className="h-5 w-5" />
            </button>

            {activeStation.id === 'bedroom' && (
              <AiAvatarCreator
                isFirstTime={false}
                onSaved={async (savedUrl, localDataUrl) => {
                  setHeroSpriteUrl(localDataUrl || savedUrl);
                  setActiveStation(null);
                  confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
                  await Promise.all([loadWorld(), refreshHero()]);
                }}
                onCancel={() => setActiveStation(null)}
              />
            )}

            {activeStation.id === 'playroom' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pr-10">
                  <h2 className="text-xl font-extrabold text-slate-900">
                    🎮 Game Room — Healthy Catcher
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStation(null);
                      navigate('/workout');
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow"
                  >
                    <Camera className="h-4 w-4" />
                    AR Camera Workout
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-2 text-sm font-extrabold">
                  <span className="text-indigo-700">Score: {catcherHud.score} 🍎</span>
                  <span className="text-amber-600">Combo: x{catcherHud.combo} 🔥</span>
                  <span>{'❤️'.repeat(Math.max(0, catcherHud.lives))}</span>
                </div>

                <div className="relative">
                  <PhaserGameCanvas
                    key={catcherKey}
                    mode="catcher"
                    spriteUrl={heroSpriteUrl}
                  />

                  {catcherResult && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl bg-slate-900/80 p-6 text-white backdrop-blur-xs">
                      <Trophy className="h-14 w-14 text-amber-400" />
                      <h3 className="text-2xl font-extrabold text-white">
                        {catcherResult.isHighScore ? 'NEW HIGH SCORE! 🏆' : 'Awesome Job Hero! 🏆'}
                      </h3>
                      <p className="text-sm font-bold text-slate-200">
                        Score: {catcherResult.score} &middot; Earned +{catcherResult.earnedXp} XP ⚡
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setCatcherResult(null);
                          setCatcherKey((k) => k + 1);
                        }}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-extrabold text-white hover:bg-emerald-600"
                      >
                        <RotateCcw className="h-4 w-4" />
                        Play Again
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-xs font-bold text-slate-500">
                  Move your hero with the mouse, touch, or Arrow keys to catch healthy foods and dodge sugary treats!
                </p>
              </div>
            )}

            {activeStation.id === 'kitchen' && (
              <div className="space-y-4 py-2">
                <h2 className="text-2xl font-extrabold">🍳 Smart Kitchen</h2>
                <p className="text-sm font-semibold text-slate-500">
                  Pick a quick healthy snack from the fridge or scan your plate with AI!
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStation(null);
                      setActionModal('ai_meal');
                    }}
                    className="rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 p-5 text-white shadow-md hover:brightness-105"
                  >
                    <p className="text-3xl">📸</p>
                    <p className="mt-2 text-base font-extrabold">Gemini AI Meal Scan</p>
                    <p className="mt-1 text-xs text-white/90">Snap or type your meal (+10 XP)</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStation(null);
                      setActionModal('quick_meal');
                    }}
                    className="rounded-2xl bg-emerald-500 p-5 text-white shadow-md hover:bg-emerald-600"
                  >
                    <p className="text-3xl">🥗</p>
                    <p className="mt-2 text-base font-extrabold">Smart Fridge</p>
                    <p className="mt-1 text-xs text-white/90">Quick healthy meals (+10 XP)</p>
                  </button>
                </div>
              </div>
            )}

            {activeStation.id === 'clinic' && (
              <div className="space-y-4 py-2">
                <h2 className="text-2xl font-extrabold">🩸 Health Corner</h2>
                <p className="text-sm font-semibold text-slate-500">
                  Log your daily health readings for your doctor and earn XP!
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStation(null);
                      setActionModal('glucose');
                    }}
                    className="rounded-2xl bg-indigo-600 p-4 text-white shadow hover:bg-indigo-700"
                  >
                    <p className="text-3xl">🩸</p>
                    <p className="mt-2 text-sm font-extrabold">Blood Glucose</p>
                    <p className="text-xs text-indigo-100">+15 XP</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStation(null);
                      setActionModal('insulin');
                    }}
                    className="rounded-2xl bg-cyan-600 p-4 text-white shadow hover:bg-cyan-700"
                  >
                    <p className="text-3xl">💉</p>
                    <p className="mt-2 text-sm font-extrabold">Insulin Dose</p>
                    <p className="text-xs text-cyan-100">+15 XP</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStation(null);
                      setActionModal('weight');
                    }}
                    className="rounded-2xl bg-teal-600 p-4 text-white shadow hover:bg-teal-700"
                  >
                    <p className="text-3xl">⚖️</p>
                    <p className="mt-2 text-sm font-extrabold">Log Weight</p>
                    <p className="text-xs text-teal-100">+20 XP</p>
                  </button>
                </div>
              </div>
            )}

            {activeStation.id === 'gifts' && (
              <div className="space-y-4 py-2">
                <h2 className="text-2xl font-extrabold">🎁 Doctor Gifts</h2>
                <div className="space-y-3 text-left">
                  {unclaimedGifts.map((gift) => (
                    <button
                      key={gift.id}
                      type="button"
                      disabled={claimingGiftId === gift.id}
                      onClick={() => handleClaimGift(gift)}
                      className="flex w-full items-center justify-between rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 hover:border-amber-500 disabled:opacity-60"
                    >
                      <div>
                        <p className="text-base font-extrabold text-slate-900">+{gift.points} Bonus XP!</p>
                        <p className="text-xs font-semibold text-slate-600">
                          {gift.message || 'Special reward from your doctor!'}
                        </p>
                      </div>
                      <span className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-white">
                        {claimingGiftId === gift.id ? 'Opening...' : 'Open Gift'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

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