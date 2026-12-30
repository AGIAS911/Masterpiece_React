import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Camera,
  Clock,
  Gamepad2,
  Lock,
  Play,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import api from '../api/axios';
import { useKidAuth } from '../context/KidAuthContext';
import GlucoseDefenderGame from '../components/GlucoseDefenderGame';

const FUTURE_STAGES = [
  {
    id: 'stage_3',
    number: 3,
    title: 'Sugar Boss Battle',
    subtitle: 'Team up with your mythical companion to defeat the Giant Candy Golem.',
    icon: '👾',
    tag: 'Coming Soon',
    gradient: 'from-rose-500/20 to-orange-500/20',
  },
  {
    id: 'stage_4',
    number: 4,
    title: 'Turbo Insulin Runner',
    subtitle: 'Dash through neon lanes collecting balanced meals and energy shields.',
    icon: '⚡',
    tag: 'Future Update',
    gradient: 'from-cyan-500/20 to-blue-500/20',
  },
  {
    id: 'stage_5',
    number: 5,
    title: 'Sky Dragon Race',
    subtitle: 'Fly above Tawazun City with your Astra Dragon in timed sky rings.',
    icon: '🐉',
    tag: 'Future Update',
    gradient: 'from-violet-500/20 to-fuchsia-500/20',
  },
];

const STAGE_2_LEVEL = 5;

export default function ArcadeHubPage() {
  const { refreshHero } = useKidAuth();
  const navigate = useNavigate();

  const [gamificationData, setGamificationData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [playingStage2, setPlayingStage2] = useState(false);

  const loadArcade = useCallback(async () => {
    try {
      const { data } = await api.get('/patient/gamification');
      setGamificationData(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArcade();
  }, [loadArcade]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white">
        <div className="h-14 w-14 animate-spin rounded-full border-4 border-cyan-400 border-t-transparent" />
        <p className="mt-4 text-sm font-extrabold text-cyan-200">Loading Hero Arcade...</p>
      </div>
    );
  }

  const profile = gamificationData?.gamification || {};
  const level = profile.current_level || 1;
  const totalXp = profile.total_xp || 0;
  const highScore = profile.game_high_score || 0;
  const stage2Unlocked = level >= STAGE_2_LEVEL;
  const levelsNeededForStage2 = Math.max(0, STAGE_2_LEVEL - level);
  const stage2Progress = Math.min(100, Math.round((level / STAGE_2_LEVEL) * 100));

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#1e1b4b_0%,_#0f172a_55%,_#020617_100%)] pb-14 text-white">
      <div className="mx-auto max-w-6xl space-y-6 px-4 pt-5 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-white/15 bg-white/10 px-5 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/world')}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4" />
              Mansion
            </button>

            <div className="flex items-center gap-2.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-400 text-slate-950 shadow-lg">
                <Gamepad2 className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-lg font-black sm:text-xl">Hero Mini-Game Arcade</h1>
                <p className="text-xs font-semibold text-indigo-200">
                  Play active stages, level up to unlock Stage 2, and preview upcoming worlds!
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-400/20 px-3.5 py-1.5 text-xs font-black text-amber-300">
              <Trophy className="h-4 w-4" />
              Best Score: {highScore}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-2xl bg-indigo-500/30 px-3.5 py-1.5 text-xs font-black text-cyan-200">
              <Zap className="h-4 w-4 fill-amber-400 text-amber-400" />
              Level {level} &middot; {totalXp} XP
            </span>
          </div>
        </header>

        <section>
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-black uppercase tracking-wider text-cyan-300">
              Playable Arcade Stages
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <motion.div
              whileHover={{ y: -4 }}
              className="flex flex-col justify-between rounded-[2rem] border-2 border-cyan-400/60 bg-gradient-to-br from-indigo-900/90 via-violet-900/80 to-slate-900 p-6 shadow-xl shadow-cyan-950/50"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-[11px] font-black uppercase text-emerald-300">
                    Stage 1 &middot; Unlocked
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-extrabold text-cyan-200">
                    Level 1+
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-400 text-slate-950 shadow-lg">
                    <Camera className="h-8 w-8" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-white">AR Camera Fitness Arena</h3>
                    <p className="mt-1 text-xs font-semibold leading-relaxed text-indigo-200">
                      Use your camera to catch healthy snacks with your hands and dodge sugary treats!
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-extrabold">
                  <span className="rounded-xl bg-white/10 px-3 py-1 text-emerald-300">🍎 Catch Healthy</span>
                  <span className="rounded-xl bg-white/10 px-3 py-1 text-rose-300">🍩 Dodge Sweets</span>
                  <span className="rounded-xl bg-white/10 px-3 py-1 text-amber-300">⚡ Up to 60 XP</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/workout')}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-cyan-700 bg-gradient-to-r from-cyan-400 to-emerald-400 py-3.5 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-105 active:translate-y-0.5 active:border-b-0"
              >
                <Play className="h-4 w-4 fill-current" />
                Play Stage 1
              </button>
            </motion.div>

            <motion.div
              whileHover={stage2Unlocked ? { y: -4 } : undefined}
              className={`flex flex-col justify-between rounded-[2rem] border-2 p-6 shadow-xl ${
                stage2Unlocked
                  ? 'border-amber-400/70 bg-gradient-to-br from-violet-900/90 via-indigo-900/80 to-slate-900 shadow-violet-950/50'
                  : 'border-white/15 bg-slate-900/85'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-black uppercase ${
                      stage2Unlocked
                        ? 'bg-emerald-400/20 text-emerald-300'
                        : 'bg-amber-400/20 text-amber-300'
                    }`}
                  >
                    {!stage2Unlocked && <Lock className="h-3 w-3" />}
                    Stage 2 &middot; {stage2Unlocked ? 'Unlocked' : `Unlocks at Level ${STAGE_2_LEVEL}`}
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-extrabold text-amber-200">
                    Level {STAGE_2_LEVEL}+
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-4">
                  <div
                    className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl shadow-lg ${
                      stage2Unlocked
                        ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950'
                        : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    {stage2Unlocked ? <Shield className="h-8 w-8" /> : <Lock className="h-8 w-8" />}
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-white">Glucose Defender</h3>
                    <p className="mt-1 text-xs font-semibold leading-relaxed text-slate-300">
                      Fast 45-second arcade shield challenge! Catch insulin &amp; healthy drops while blocking sugar spikes.
                    </p>
                  </div>
                </div>

                {!stage2Unlocked ? (
                  <div className="mt-5 rounded-2xl border border-amber-400/25 bg-amber-400/10 p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-extrabold text-amber-200">
                      <span>Your Level: {level} / {STAGE_2_LEVEL}</span>
                      <span>{levelsNeededForStage2} level{levelsNeededForStage2 > 1 ? 's' : ''} to unlock</span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500"
                        style={{ width: `${stage2Progress}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-extrabold">
                    <span className="rounded-xl bg-white/10 px-3 py-1 text-cyan-300">💉 Catch Insulin (+35)</span>
                    <span className="rounded-xl bg-white/10 px-3 py-1 text-emerald-300">🛡️ 3 Shield Hearts</span>
                    <span className="rounded-xl bg-white/10 px-3 py-1 text-amber-300">⚡ Up to 45 XP</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={!stage2Unlocked}
                onClick={() => setPlayingStage2(true)}
                className={`mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-black transition ${
                  stage2Unlocked
                    ? 'border-b-4 border-orange-700 bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-lg hover:brightness-105 active:translate-y-0.5 active:border-b-0'
                    : 'cursor-not-allowed border border-white/10 bg-white/10 text-slate-400'
                }`}
              >
                {stage2Unlocked ? (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    Play Stage 2
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    Reach Level {STAGE_2_LEVEL} to Unlock
                  </>
                )}
              </button>
            </motion.div>
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center gap-2">
            <Clock className="h-4 w-4 text-slate-400" />
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-400">
              Upcoming Future Stages
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FUTURE_STAGES.map((st) => (
              <div
                key={st.id}
                className={`relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br ${st.gradient} p-5 opacity-80`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-300">
                    <Lock className="h-3 w-3" />
                    Stage {st.number}
                  </span>
                  <span className="rounded-full bg-indigo-500/25 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-200">
                    {st.tag}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950/60 text-2xl grayscale">
                    {st.icon}
                  </div>
                  <h3 className="text-base font-black text-white/90">{st.title}</h3>
                </div>

                <p className="mt-2.5 text-xs font-medium leading-relaxed text-slate-300">
                  {st.subtitle}
                </p>

                <div className="mt-4 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/15 bg-slate-950/40 py-2 text-[11px] font-extrabold text-slate-400">
                  <Lock className="h-3.5 w-3.5" />
                  Locked for Future Release
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {playingStage2 && (
        <GlucoseDefenderGame
          spriteUrl={profile.ai_avatar_url}
          onClose={() => setPlayingStage2(false)}
          onCompleted={async () => {
            await Promise.all([loadArcade(), refreshHero()]);
          }}
        />
      )}
    </div>
  );
}