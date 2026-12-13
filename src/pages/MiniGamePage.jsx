import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Flame,
  Gamepad2,
  Heart,
  Play,
  RotateCcw,
  Timer,
  Trophy,
} from 'lucide-react';
import api from '../api/axios';
import { useKidAuth } from '../context/KidAuthContext';
import VoiceCompanionBar from '../components/VoiceCompanionBar';
import { playCatchSound, playHitSound, playVictorySound } from '../utils/soundFx';
import {
  VOICE_LINES,
  isVoiceMuted,
  setVoiceMuted,
  speakLine,
  stopVoice,
} from '../utils/voiceAssistant';

const GAME_DURATION = 45;

const GOOD_DROPS = [
  { symbol: '🍎', points: 20, color: '#22C55E', radius: 26 },
  { symbol: '🥦', points: 25, color: '#10B981', radius: 26 },
  { symbol: '🥑', points: 25, color: '#14B8A6', radius: 26 },
  { symbol: '💧', points: 30, color: '#06B6D4', radius: 24 },
  { symbol: '⭐', points: 40, color: '#F59E0B', radius: 25 },
];

const BAD_DROPS = [
  { symbol: '🍩', color: '#F43F5E', radius: 26 },
  { symbol: '🍬', color: '#EC4899', radius: 24 },
  { symbol: '🥤', color: '#EF4444', radius: 26 },
];

export default function MiniGamePage() {
  const { activeUser, refreshHero } = useKidAuth();
  const navigate = useNavigate();

  const avatarUrl = activeUser?.patient?.gamification?.ai_avatar_url || null;
  const heroInitial = activeUser?.name?.charAt(0)?.toUpperCase() || 'H';

  const [phase, setPhase] = useState('intro');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [result, setResult] = useState(null);

  const [muted, setMuted] = useState(() => isVoiceMuted());
  const [companionText, setCompanionText] = useState(VOICE_LINES.minigame_start);
  const [lastVoiceKey, setLastVoiceKey] = useState('minigame_start');

  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const avatarImgRef = useRef(null);
  const runningRef = useRef(false);
  const keysRef = useRef({ left: false, right: false });

  const stateRef = useRef({
    playerX: 400,
    targetX: null,
    drops: [],
    popups: [],
    score: 0,
    combo: 0,
    hearts: 3,
    lastSpawn: 0,
    lastFrame: 0,
    startTime: 0,
    shakeTime: 0,
  });

  const speak = useCallback((key, fallback = '') => {
    setLastVoiceKey(key);
    const spoken = speakLine(key, fallback);
    setCompanionText(spoken);
  }, []);

  useEffect(() => {
    if (!avatarUrl) {
      avatarImgRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      avatarImgRef.current = img;
    };
    img.src = avatarUrl;
  }, [avatarUrl]);

  const stopLoop = useCallback(() => {
    runningRef.current = false;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
    };
    const onKeyUp = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      stopLoop();
      stopVoice();
    };
  }, [stopLoop]);

  const finishGame = useCallback(async () => {
    stopLoop();
    const finalScore = stateRef.current.score;
    setPhase('submitting');

    try {
      const { data } = await api.post('/patient/gamification/game-score', {
        score: finalScore,
      });
      setResult(data);
      setPhase('finished');
      playVictorySound();
      confetti({
        particleCount: data.is_new_high_score ? 140 : 75,
        spread: 80,
        origin: { y: 0.6 },
      });
      speak('minigame_win');
      await refreshHero();
    } catch {
      setResult({
        message: 'Great round!',
        is_new_high_score: false,
        gamification: null,
      });
      setPhase('finished');
    }
  }, [refreshHero, speak, stopLoop]);

  const startGame = async () => {
    setResult(null);
    setScore(0);
    setCombo(0);
    setHearts(3);
    setTimeLeft(GAME_DURATION);
    setPhase('playing');
    speak('minigame_start');

    await new Promise((resolve) => requestAnimationFrame(resolve));

    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = 800;
    canvas.height = 500;
    const ctx = canvas.getContext('2d');

    const now = performance.now();
    stateRef.current = {
      playerX: 400,
      targetX: null,
      drops: [],
      popups: [],
      score: 0,
      combo: 0,
      hearts: 3,
      lastSpawn: now,
      lastFrame: now,
      startTime: now,
      shakeTime: 0,
    };

    runningRef.current = true;

    const spawnDrop = () => {
      const elapsedRatio = Math.min(1, (performance.now() - stateRef.current.startTime) / (GAME_DURATION * 1000));
      const isGood = Math.random() < 0.7;
      const pool = isGood ? GOOD_DROPS : BAD_DROPS;
      const tpl = pool[Math.floor(Math.random() * pool.length)];

      stateRef.current.drops.push({
        kind: isGood ? 'good' : 'bad',
        symbol: tpl.symbol,
        color: tpl.color,
        radius: tpl.radius,
        points: tpl.points || 0,
        x: 45 + Math.random() * (canvas.width - 90),
        y: -30,
        speed: 190 + elapsedRatio * 130 + Math.random() * 90,
      });
    };

    const loop = (ts) => {
      if (!runningRef.current) return;

      const s = stateRef.current;
      const dt = Math.min(0.05, (ts - s.lastFrame) / 1000);
      s.lastFrame = ts;

      const elapsedSec = Math.floor((ts - s.startTime) / 1000);
      const remaining = Math.max(0, GAME_DURATION - elapsedSec);
      setTimeLeft(remaining);

      if (remaining <= 0) {
        finishGame();
        return;
      }

      const playerY = canvas.height - 62;
      const playerRadius = 38;
      const moveSpeed = 520;

      if (keysRef.current.left) {
        s.targetX = null;
        s.playerX -= moveSpeed * dt;
      }
      if (keysRef.current.right) {
        s.targetX = null;
        s.playerX += moveSpeed * dt;
      }
      if (s.targetX !== null) {
        s.playerX += (s.targetX - s.playerX) * Math.min(1, dt * 16);
      }

      s.playerX = Math.max(playerRadius + 10, Math.min(canvas.width - playerRadius - 10, s.playerX));

      const spawnGap = Math.max(430, 740 - elapsedSec * 6);
      if (ts - s.lastSpawn > spawnGap) {
        spawnDrop();
        s.lastSpawn = ts;
      }

      ctx.save();
      if (s.shakeTime > 0) {
        s.shakeTime = Math.max(0, s.shakeTime - dt);
        ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
      }

      const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      skyGrad.addColorStop(0, '#E0E7FF');
      skyGrad.addColorStop(0.75, '#F0F9FF');
      skyGrad.addColorStop(1, '#DCFCE7');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#86EFAC';
      ctx.fillRect(0, canvas.height - 26, canvas.width, 26);

      const nextDrops = [];
      for (const drop of s.drops) {
        drop.y += drop.speed * dt;

        const dist = Math.hypot(drop.x - s.playerX, drop.y - playerY);
        if (dist < drop.radius + playerRadius) {
          if (drop.kind === 'good') {
            s.combo += 1;
            const bonus = Math.min(30, Math.floor(s.combo / 3) * 10);
            const gained = drop.points + bonus;
            s.score += gained;
            setScore(s.score);
            setCombo(s.combo);
            playCatchSound();
            s.popups.push({
              x: drop.x,
              y: drop.y,
              text: `+${gained}`,
              color: '#16A34A',
              life: 0.75,
            });
          } else {
            s.combo = 0;
            s.hearts = Math.max(0, s.hearts - 1);
            s.shakeTime = 0.25;
            setCombo(0);
            setHearts(s.hearts);
            playHitSound();
            s.popups.push({
              x: drop.x,
              y: drop.y,
              text: 'OUCH!',
              color: '#E11D48',
              life: 0.75,
            });
            if (s.hearts <= 0) {
              ctx.restore();
              finishGame();
              return;
            }
          }
          continue;
        }

        if (drop.y - drop.radius > canvas.height) {
          continue;
        }

        ctx.beginPath();
        ctx.arc(drop.x, drop.y, drop.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = drop.color;
        ctx.stroke();

        ctx.font = '28px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(drop.symbol, drop.x, drop.y + 1);

        nextDrops.push(drop);
      }
      s.drops = nextDrops;

      ctx.beginPath();
      ctx.arc(s.playerX, playerY, playerRadius + 6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(79, 70, 229, 0.16)';
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(s.playerX, playerY, playerRadius, 0, Math.PI * 2);
      ctx.clip();

      if (avatarImgRef.current) {
        ctx.drawImage(
          avatarImgRef.current,
          s.playerX - playerRadius,
          playerY - playerRadius,
          playerRadius * 2,
          playerRadius * 2
        );
      } else {
        const heroGrad = ctx.createLinearGradient(
          s.playerX - playerRadius,
          playerY - playerRadius,
          s.playerX + playerRadius,
          playerY + playerRadius
        );
        heroGrad.addColorStop(0, '#4F46E5');
        heroGrad.addColorStop(1, '#06B6D4');
        ctx.fillStyle = heroGrad;
        ctx.fillRect(
          s.playerX - playerRadius,
          playerY - playerRadius,
          playerRadius * 2,
          playerRadius * 2
        );
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 34px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(heroInitial, s.playerX, playerY + 2);
      }
      ctx.restore();

      ctx.beginPath();
      ctx.arc(s.playerX, playerY, playerRadius, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#4F46E5';
      ctx.stroke();

      const nextPopups = [];
      for (const pop of s.popups) {
        pop.life -= dt;
        pop.y -= 55 * dt;
        if (pop.life <= 0) continue;

        ctx.save();
        ctx.globalAlpha = Math.max(0, pop.life / 0.75);
        ctx.font = 'bold 26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();

        nextPopups.push(pop);
      }
      s.popups = nextPopups;

      ctx.restore();
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  };

  const handlePointerMove = (e) => {
    if (phase !== 'playing' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const normalized = (clientX - rect.left) / rect.width;
    stateRef.current.targetX = normalized * canvasRef.current.width;
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setVoiceMuted(next);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-100 via-sky-50 to-emerald-50 pb-10 text-slate-900">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 pt-5">
        <button
          type="button"
          onClick={() => {
            stopLoop();
            stopVoice();
            navigate('/world');
          }}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to House
        </button>

        <div className="inline-flex items-center gap-2 rounded-full bg-violet-600 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm">
          <Gamepad2 className="h-4 w-4" />
          Gluco Dash Arcade
        </div>
      </header>

      <main className="mx-auto mt-5 max-w-5xl space-y-5 px-5">
        <VoiceCompanionBar
          message={companionText}
          muted={muted}
          onToggleMute={handleToggleMute}
          onReplay={() => speak(lastVoiceKey, companionText)}
        />

        {phase === 'intro' && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border-4 border-white bg-white p-8 text-center shadow-xl"
          >
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg">
              <Gamepad2 className="h-12 w-12" />
            </div>

            <h2 className="mt-5 text-3xl font-extrabold text-slate-900">
              Gluco Dash Mini-Game
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm font-semibold text-slate-600">
              Slide your finger, move the mouse, or use arrow keys to catch healthy snacks and stars while dodging sugary treats!
            </p>

            <div className="mx-auto mt-6 flex max-w-md justify-center gap-4 text-sm font-extrabold">
              <div className="flex-1 rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                🍎 🥦 💧 ⭐ Catch!
              </div>
              <div className="flex-1 rounded-2xl bg-rose-50 p-3 text-rose-700">
                🍩 🍬 🥤 Dodge!
              </div>
            </div>

            <button
              type="button"
              onClick={startGame}
              className="mt-7 inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-10 py-4 text-xl font-extrabold text-white shadow-lg transition hover:scale-105"
            >
              <Play className="h-6 w-6 fill-current" />
              Play 45s Round
            </button>
          </motion.div>
        )}

        {phase === 'playing' && (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-3">
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-white p-3 shadow-sm">
                <Timer className="h-5 w-5 text-indigo-600" />
                <span className="text-lg font-extrabold text-slate-900">{timeLeft}s</span>
              </div>

              <div className="flex items-center justify-center gap-2 rounded-2xl bg-white p-3 shadow-sm">
                <Trophy className="h-5 w-5 text-amber-500" />
                <span className="text-lg font-extrabold text-slate-900">{score}</span>
              </div>

              <div className="flex items-center justify-center gap-1.5 rounded-2xl bg-white p-3 shadow-sm">
                <Flame className="h-5 w-5 text-orange-500" />
                <span className="text-lg font-extrabold text-slate-900">x{combo}</span>
              </div>

              <div className="flex items-center justify-center gap-1 rounded-2xl bg-white p-3 shadow-sm">
                {[0, 1, 2].map((i) => (
                  <Heart
                    key={i}
                    className={`h-5 w-5 ${
                      i < hearts ? 'fill-rose-500 text-rose-500' : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl border-4 border-white bg-white shadow-2xl">
              <canvas
                ref={canvasRef}
                onMouseMove={handlePointerMove}
                onTouchMove={handlePointerMove}
                onTouchStart={handlePointerMove}
                className="block h-auto w-full cursor-pointer touch-none"
              />
            </div>
          </div>
        )}

        {phase === 'submitting' && (
          <div className="flex flex-col items-center justify-center rounded-3xl bg-white p-14 shadow-md">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
            <p className="mt-4 text-base font-bold text-slate-700">
              Saving your arcade score...
            </p>
          </div>
        )}

        {phase === 'finished' && (
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="rounded-3xl border-4 border-white bg-white p-8 text-center shadow-xl"
          >
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg">
              <Trophy className="h-12 w-12" />
            </div>

            <h2 className="mt-5 text-3xl font-extrabold text-slate-900">
              {result?.is_new_high_score ? 'NEW HIGH SCORE!' : 'Awesome Round!'}
            </h2>
            <p className="mt-2 text-base font-semibold text-slate-600">
              {result?.message}
            </p>

            <div className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-4">
              <div className="rounded-2xl bg-indigo-50 p-4">
                <p className="text-xs font-bold text-indigo-600">Final Score</p>
                <p className="mt-1 text-3xl font-extrabold text-slate-900">{score}</p>
              </div>
              <div className="rounded-2xl bg-amber-50 p-4">
                <p className="text-xs font-bold text-amber-600">XP Earned</p>
                <p className="mt-1 text-3xl font-extrabold text-slate-900">
                  +{result?.gamification?.points_earned || 0}
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-7 py-3.5 text-base font-extrabold text-white shadow-md transition hover:bg-indigo-700"
              >
                <RotateCcw className="h-5 w-5" />
                Play Again
              </button>
              <button
                type="button"
                onClick={() => navigate('/world')}
                className="rounded-2xl bg-slate-100 px-7 py-3.5 text-base font-extrabold text-slate-700 transition hover:bg-slate-200"
              >
                Back to House
              </button>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}