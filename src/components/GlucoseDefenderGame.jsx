import { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Heart, Play, RotateCcw, Trophy, X, Zap } from 'lucide-react';
import api from '../api/axios';
import { playCatchSound, playVictorySound } from '../utils/soundFx';

const GAME_W = 720;
const GAME_H = 440;
const ROUND_SECONDS = 45;

const GOOD_ITEMS = [
  { emoji: '🍎', points: 20, speed: 170 },
  { emoji: '🥦', points: 25, speed: 185 },
  { emoji: '💧', points: 20, speed: 175 },
  { emoji: '💉', points: 35, speed: 210 },
];

const BAD_ITEMS = [
  { emoji: '🍩', speed: 205 },
  { emoji: '🍬', speed: 220 },
  { emoji: '🥤', speed: 215 },
];

export default function GlucoseDefenderGame({ spriteUrl, onClose, onCompleted }) {
  const canvasRef = useRef(null);
  const heroImgRef = useRef(null);

  const [phase, setPhase] = useState('ready');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [submitting, setSubmitting] = useState(false);
  const [resultData, setResultData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const gameRef = useRef({
    running: false,
    playerX: GAME_W / 2,
    keys: { left: false, right: false },
    items: [],
    spawnTimer: 0,
    score: 0,
    lives: 3,
    timeLeft: ROUND_SECONDS,
    flashColor: null,
    flashAlpha: 0,
  });

  useEffect(() => {
    if (!spriteUrl) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      heroImgRef.current = img;
    };
    img.src = spriteUrl;
  }, [spriteUrl]);

  const finishGame = async (finalScore) => {
    gameRef.current.running = false;
    setPhase('finished');
    setSubmitting(true);
    setErrorMsg('');

    try {
      const { data } = await api.post('/patient/gamification/game-score', {
        score: finalScore,
        stage: 'stage_2',
      });
      setResultData(data);
      playVictorySound();
      confetti({ particleCount: 110, spread: 75, origin: { y: 0.65 } });
      onCompleted?.(data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Could not save score.');
    } finally {
      setSubmitting(false);
    }
  };

  const startGame = () => {
    const g = gameRef.current;
    g.running = true;
    g.playerX = GAME_W / 2;
    g.items = [];
    g.spawnTimer = 0.25;
    g.score = 0;
    g.lives = 3;
    g.timeLeft = ROUND_SECONDS;
    g.flashAlpha = 0;

    setScore(0);
    setLives(3);
    setTimeLeft(ROUND_SECONDS);
    setResultData(null);
    setErrorMsg('');
    setPhase('playing');
  };

  useEffect(() => {
    if (phase !== 'playing') return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');

    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') gameRef.current.keys.left = true;
      if (k === 'arrowright' || k === 'd') gameRef.current.keys.right = true;
    };

    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') gameRef.current.keys.left = false;
      if (k === 'arrowright' || k === 'd') gameRef.current.keys.right = false;
    };

    const updatePointerX = (clientX) => {
      const rect = canvas.getBoundingClientRect();
      const ratioX = ((clientX - rect.left) / rect.width) * GAME_W;
      gameRef.current.playerX = Math.max(46, Math.min(GAME_W - 46, ratioX));
    };

    const onPointerMove = (e) => updatePointerX(e.clientX);
    const onPointerDown = (e) => updatePointerX(e.clientX);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);

    let rafId = null;
    let lastTime = performance.now();
    let hudTick = 0;

    const loop = (now) => {
      const g = gameRef.current;
      if (!g.running) return;

      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const speed = 440;
      if (g.keys.left) g.playerX -= speed * dt;
      if (g.keys.right) g.playerX += speed * dt;
      g.playerX = Math.max(46, Math.min(GAME_W - 46, g.playerX));

      g.timeLeft = Math.max(0, g.timeLeft - dt);
      hudTick += dt;
      if (hudTick >= 0.2) {
        hudTick = 0;
        setTimeLeft(Math.ceil(g.timeLeft));
      }

      if (g.timeLeft <= 0) {
        finishGame(g.score);
        return;
      }

      g.spawnTimer -= dt;
      if (g.spawnTimer <= 0) {
        const isBad = Math.random() < 0.36;
        const pool = isBad ? BAD_ITEMS : GOOD_ITEMS;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        const speedBoost = 1 + ((ROUND_SECONDS - g.timeLeft) / ROUND_SECONDS) * 0.45;

        g.items.push({
          x: 40 + Math.random() * (GAME_W - 80),
          y: -24,
          isBad,
          emoji: pick.emoji,
          points: pick.points || 0,
          speed: pick.speed * speedBoost,
        });

        g.spawnTimer = Math.max(0.32, 0.72 - ((ROUND_SECONDS - g.timeLeft) / ROUND_SECONDS) * 0.3);
      }

      const playerY = GAME_H - 56;
      for (let i = g.items.length - 1; i >= 0; i--) {
        const item = g.items[i];
        item.y += item.speed * dt;

        const dist = Math.hypot(item.x - g.playerX, item.y - playerY);
        if (dist < 44) {
          g.items.splice(i, 1);
          if (item.isBad) {
            g.lives -= 1;
            g.flashColor = 'rgba(244, 63, 94, 0.32)';
            g.flashAlpha = 1;
            setLives(g.lives);
            if (g.lives <= 0) {
              finishGame(g.score);
              return;
            }
          } else {
            g.score += item.points;
            g.flashColor = 'rgba(16, 185, 129, 0.22)';
            g.flashAlpha = 1;
            setScore(g.score);
            playCatchSound();
          }
          continue;
        }

        if (item.y > GAME_H + 30) {
          g.items.splice(i, 1);
        }
      }

      const bgGrad = ctx.createLinearGradient(0, 0, 0, GAME_H);
      bgGrad.addColorStop(0, '#0f172a');
      bgGrad.addColorStop(0.65, '#1e1b4b');
      bgGrad.addColorStop(1, '#312e81');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, GAME_W, GAME_H);

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x < GAME_W; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, GAME_H);
        ctx.stroke();
      }
      for (let y = 0; y < GAME_H; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(GAME_W, y);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.beginPath();
      ctx.ellipse(g.playerX, playerY + 24, 42, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(g.playerX, playerY, 34, Math.PI, 0);
      ctx.stroke();

      if (heroImgRef.current) {
        ctx.drawImage(heroImgRef.current, g.playerX - 30, playerY - 38, 60, 68);
      } else {
        ctx.font = '44px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🦸', g.playerX, playerY - 2);
      }

      g.items.forEach((item) => {
        ctx.beginPath();
        ctx.arc(item.x, item.y, 22, 0, Math.PI * 2);
        ctx.fillStyle = item.isBad ? 'rgba(244, 63, 94, 0.25)' : 'rgba(16, 185, 129, 0.25)';
        ctx.fill();
        ctx.strokeStyle = item.isBad ? '#fb7185' : '#34d399';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.emoji, item.x, item.y + 1);
      });

      if (g.flashAlpha > 0 && g.flashColor) {
        ctx.fillStyle = g.flashColor;
        ctx.globalAlpha = g.flashAlpha;
        ctx.fillRect(0, 0, GAME_W, GAME_H);
        ctx.globalAlpha = 1;
        g.flashAlpha = Math.max(0, g.flashAlpha - dt * 3.5);
      }
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
    };
  }, [phase]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl overflow-hidden rounded-[2rem] border-4 border-white bg-slate-950 text-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-indigo-700 via-violet-700 to-cyan-600 px-5 py-3.5">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-cyan-200">
              Stage 2 Unlocked
            </p>
            <h2 className="text-lg font-black">Glucose Defender</h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-white/15 px-3 py-1 text-xs font-black">
              Score: {score}
            </span>
            <span className="rounded-xl bg-white/15 px-3 py-1 text-xs font-black">
              {timeLeft}s
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-rose-500/30 px-2.5 py-1 text-xs font-black">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`h-3.5 w-3.5 ${
                    idx < lives ? 'fill-rose-400 text-rose-400' : 'text-white/25'
                  }`}
                />
              ))}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative bg-slate-950 p-4">
          <canvas
            ref={canvasRef}
            width={GAME_W}
            height={GAME_H}
            className="mx-auto w-full max-w-[720px] touch-none rounded-2xl border-2 border-indigo-500/40 bg-slate-900"
            style={{ aspectRatio: `${GAME_W} / ${GAME_H}` }}
          />

          {phase === 'ready' && (
            <div className="absolute inset-4 flex flex-col items-center justify-center rounded-2xl bg-slate-950/85 p-6 text-center backdrop-blur-sm">
              <div className="text-5xl">🛡️⚡</div>
              <h3 className="mt-3 text-2xl font-black text-white">Defend Your Energy Zone!</h3>
              <p className="mt-2 max-w-md text-xs font-semibold text-slate-300 sm:text-sm">
                Move with your mouse, finger, or Left/Right arrow keys. Catch apples, broccoli, water, and insulin drops — dodge donuts, candy, and soda!
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-8 py-3.5 text-sm font-black text-slate-950 shadow-lg hover:brightness-105"
              >
                <Play className="h-4 w-4 fill-current" />
                Start Stage 2
              </button>
            </div>
          )}

          {phase === 'finished' && (
            <div className="absolute inset-4 flex flex-col items-center justify-center rounded-2xl bg-slate-950/90 p-6 text-center backdrop-blur-sm">
              <Trophy className="h-12 w-12 text-amber-400" />
              <h3 className="mt-2 text-2xl font-black text-white">Round Complete!</h3>
              <p className="mt-1 text-lg font-extrabold text-cyan-300">Final Score: {score}</p>

              {submitting ? (
                <p className="mt-3 text-xs font-bold text-slate-300">Saving score &amp; awarding XP...</p>
              ) : errorMsg ? (
                <p className="mt-3 rounded-xl bg-rose-500/20 px-4 py-2 text-xs font-bold text-rose-200">
                  {errorMsg}
                </p>
              ) : (
                <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-4 py-1.5 text-xs font-black text-emerald-300">
                  <Zap className="h-4 w-4 fill-amber-400 text-amber-400" />
                  +{resultData?.xp_awarded || 10} XP Earned
                  {resultData?.is_new_high_score ? ' · NEW HIGH SCORE!' : ''}
                </div>
              )}

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={startGame}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-indigo-600 px-5 py-2.5 text-xs font-black text-white hover:bg-indigo-500"
                >
                  <RotateCcw className="h-4 w-4" />
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-2xl bg-white/15 px-5 py-2.5 text-xs font-black text-white hover:bg-white/25"
                >
                  Back to Arcade
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}