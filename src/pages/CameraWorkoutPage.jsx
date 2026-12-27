import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Flame,
  Play,
  ShieldCheck,
  Sparkles,
  Square,
  Timer,
  Trophy,
  Zap,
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

const HEALTHY_ITEMS = [
  { label: 'Apple', symbol: '🍎', points: 15, color: '#22C55E', glow: 'rgba(34,197,94,0.45)', radius: 36 },
  { label: 'Broccoli', symbol: '🥦', points: 15, color: '#10B981', glow: 'rgba(16,185,129,0.45)', radius: 36 },
  { label: 'Water', symbol: '💧', points: 20, color: '#06B6D4', glow: 'rgba(6,182,212,0.45)', radius: 34 },
  { label: 'Star', symbol: '⭐', points: 25, color: '#F59E0B', glow: 'rgba(245,158,11,0.55)', radius: 34 },
];

const SWEET_ITEMS = [
  { label: 'Candy', symbol: '🍬', penalty: 10, color: '#F43F5E', glow: 'rgba(244,63,94,0.45)', radius: 34 },
  { label: 'Donut', symbol: '🍩', penalty: 15, color: '#EC4899', glow: 'rgba(236,72,153,0.45)', radius: 36 },
  { label: 'Soda', symbol: '🥤', penalty: 15, color: '#EF4444', glow: 'rgba(239,68,68,0.45)', radius: 36 },
];

const DURATION_OPTIONS = [
  { mins: 1, tag: 'Quick Warmup', xp: 15 },
  { mins: 2, tag: 'Hero Standard', xp: 30 },
  { mins: 3, tag: 'Super Champion', xp: 45 },
];

export default function CameraWorkoutPage() {
  const { refreshHero } = useKidAuth();
  const navigate = useNavigate();

  const [phase, setPhase] = useState('checking');
  const [readiness, setReadiness] = useState(null);
  const [targetMinutes, setTargetMinutes] = useState(2);
  const [remainingSeconds, setRemainingSeconds] = useState(120);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [healthyCaught, setHealthyCaught] = useState(0);
  const [sweetsDodged, setSweetsDodged] = useState(0);
  const [resultData, setResultData] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const [muted, setMuted] = useState(() => isVoiceMuted());
  const [companionText, setCompanionText] = useState('Checking your hero safety status...');
  const [lastVoiceKey, setLastVoiceKey] = useState('ready_to_play');

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const landmarkerRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const timerRef = useRef(null);
  const runningRef = useRef(false);
  const submittingRef = useRef(false);

  const itemsRef = useRef([]);
  const particlesRef = useRef([]);
  const popupsRef = useRef([]);
  const trailsRef = useRef({ left: [], right: [] });
  const lastSpawnRef = useRef(0);
  const lastFrameRef = useRef(0);
  const startTimeRef = useRef(0);
  const countdownEndRef = useRef(0);
  const timerStartedRef = useRef(false);
  const halfwaySpokenRef = useRef(false);
  const flashColorRef = useRef(null);
  const flashAlphaRef = useRef(0);

  const statsRef = useRef({
    score: 0,
    combo: 0,
    bestCombo: 0,
    healthyCaught: 0,
    sweetsDodged: 0,
  });

  const speak = useCallback((key, fallback = '') => {
    setLastVoiceKey(key);
    const spoken = speakLine(key, fallback);
    setCompanionText(spoken);
  }, []);

  const cleanupCamera = useCallback(() => {
    runningRef.current = false;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (landmarkerRef.current) {
      landmarkerRef.current.close();
      landmarkerRef.current = null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    api
      .get('/patient/gamification/exercise-readiness')
      .then(({ data }) => {
        if (!active) return;
        setReadiness(data);
        if (data.can_exercise) {
          setPhase('setup');
          speak(data.voice_key || 'ready_to_play', data.message);
        } else {
          setPhase('blocked');
          speak(data.voice_key || 'stop_low_sugar', data.message);
        }
      })
      .catch(() => {
        if (!active) return;
        setReadiness({
          can_exercise: true,
          status: 'unknown',
          message: VOICE_LINES.ready_to_play,
        });
        setPhase('setup');
      });

    return () => {
      active = false;
      cleanupCamera();
      stopVoice();
    };
  }, [cleanupCamera, speak]);

  const finishWorkout = useCallback(
    async (completedFullTimer) => {
      if (submittingRef.current) return;
      submittingRef.current = true;

      const elapsedSeconds = startTimeRef.current
        ? Math.max(10, Math.round((performance.now() - startTimeRef.current) / 1000))
        : 10;
      const durationToSubmit = completedFullTimer ? targetMinutes * 60 : elapsedSeconds;

      cleanupCamera();
      setPhase('submitting');

      try {
        const { data } = await api.post('/patient/gamification/camera-workout', {
          duration_seconds: durationToSubmit,
          target_minutes: targetMinutes,
          score: statsRef.current.score,
          healthy_caught: statsRef.current.healthyCaught,
          sweets_dodged: statsRef.current.sweetsDodged,
        });

        setResultData(data);
        setPhase('finished');

        if (data.completed_target) {
          playVictorySound();
          confetti({
            particleCount: data.gamification?.leveled_up ? 160 : 100,
            spread: 85,
            origin: { y: 0.6 },
          });
          speak('workout_complete');
          await refreshHero();
        } else {
          speak('workout_early_stop');
        }
      } catch {
        setResultData({
          completed_target: completedFullTimer,
          message: completedFullTimer
            ? 'Great workout! Score saved locally.'
            : 'Workout ended early.',
          gamification: null,
        });
        setPhase('finished');
      } finally {
        submittingRef.current = false;
      }
    },
    [cleanupCamera, refreshHero, speak, targetMinutes]
  );

  const initLandmarker = async () => {
    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm'
    );

    const modelPath =
      'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

    try {
      return await PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: modelPath, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numPoses: 1,
      });
    } catch {
      return await PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: modelPath, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numPoses: 1,
      });
    }
  };

  const spawnBurst = (x, y, color, count = 14) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const speed = 110 + Math.random() * 190;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 4 + Math.random() * 5,
        color,
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8,
      });
    }
  };

  const spawnItem = (width) => {
    const isHealthy = Math.random() < 0.7;
    const pool = isHealthy ? HEALTHY_ITEMS : SWEET_ITEMS;
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const margin = 64;

    itemsRef.current.push({
      id: Math.random().toString(36).slice(2),
      kind: isHealthy ? 'healthy' : 'sweet',
      symbol: tpl.symbol,
      color: tpl.color,
      glow: tpl.glow,
      radius: tpl.radius,
      points: tpl.points || 0,
      penalty: tpl.penalty || 0,
      x: margin + Math.random() * Math.max(100, width - margin * 2),
      y: -45,
      speed: 155 + Math.random() * 125,
      wobblePhase: Math.random() * Math.PI * 2,
    });
  };

  const startGame = async () => {
    setCameraError('');
    setPhase('loading_camera');
    submittingRef.current = false;
    statsRef.current = { score: 0, combo: 0, bestCombo: 0, healthyCaught: 0, sweetsDodged: 0 };
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setHealthyCaught(0);
    setSweetsDodged(0);
    setRemainingSeconds(targetMinutes * 60);
    itemsRef.current = [];
    particlesRef.current = [];
    popupsRef.current = [];
    trailsRef.current = { left: [], right: [] };
    halfwaySpokenRef.current = false;
    timerStartedRef.current = false;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 960 },
          height: { ideal: 540 },
        },
        audio: false,
      });
      streamRef.current = stream;

      const landmarker = await initLandmarker();
      landmarkerRef.current = landmarker;

      setPhase('playing');
      await new Promise((resolve) => requestAnimationFrame(resolve));

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) {
        throw new Error('Camera surface unavailable');
      }

      video.srcObject = stream;
      await video.play();

      canvas.width = video.videoWidth || 960;
      canvas.height = video.videoHeight || 540;

      const ctx = canvas.getContext('2d');
      runningRef.current = true;
      const bootNow = performance.now();
      countdownEndRef.current = bootNow + 3200;
      lastFrameRef.current = bootNow;
      lastSpawnRef.current = bootNow;

      const totalSeconds = targetMinutes * 60;

      const startCountdownTimer = () => {
        if (timerStartedRef.current) return;
        timerStartedRef.current = true;
        startTimeRef.current = performance.now();
        speak('workout_start');

        timerRef.current = setInterval(() => {
          const elapsed = Math.floor((performance.now() - startTimeRef.current) / 1000);
          const left = Math.max(0, totalSeconds - elapsed);
          setRemainingSeconds(left);

          if (!halfwaySpokenRef.current && elapsed >= Math.floor(totalSeconds / 2)) {
            halfwaySpokenRef.current = true;
            speak('halfway_there');
          }

          if (left <= 0) {
            finishWorkout(true);
          }
        }, 250);
      };

      const loop = (now) => {
        if (!runningRef.current) return;

        const dt = Math.min(0.05, (now - lastFrameRef.current) / 1000);
        lastFrameRef.current = now;

        const w = canvas.width;
        const h = canvas.height;

        // Mirrored live camera
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, w, h);
        ctx.restore();

        // Subtle vignette for arcade contrast
        const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.72);
        vig.addColorStop(0, 'rgba(15, 23, 42, 0)');
        vig.addColorStop(1, 'rgba(15, 23, 42, 0.32)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);

        const handPoints = [];
        const dodgePoints = [];

        if (landmarkerRef.current && video.readyState >= 2) {
          const detection = landmarkerRef.current.detectForVideo(video, now);
          const landmarks = detection?.landmarks?.[0];

          if (landmarks) {
            [15, 16, 19, 20].forEach((idx) => {
              const lm = landmarks[idx];
              if (lm && (lm.visibility ?? 1) > 0.35) {
                handPoints.push({ x: (1 - lm.x) * w, y: lm.y * h });
              }
            });

            const head = landmarks[0];
            if (head) {
              dodgePoints.push({ x: (1 - head.x) * w, y: head.y * h, radius: 44 });
            }

            // Neon glowing hand shields + motion trails
            [
              { idx: 15, key: 'left', ring: '#38BDF8', core: 'rgba(56, 189, 248, 0.28)' },
              { idx: 16, key: 'right', ring: '#A855F7', core: 'rgba(168, 85, 247, 0.28)' },
            ].forEach(({ idx, key, ring, core }) => {
              const lm = landmarks[idx];
              if (lm && (lm.visibility ?? 1) > 0.35) {
                const px = (1 - lm.x) * w;
                const py = lm.y * h;
                dodgePoints.push({ x: px, y: py, radius: 34 });

                const trail = trailsRef.current[key];
                trail.push({ x: px, y: py });
                if (trail.length > 9) trail.shift();

                // Draw smooth trail
                for (let i = 0; i < trail.length; i++) {
                  const pt = trail[i];
                  const ratio = (i + 1) / trail.length;
                  ctx.beginPath();
                  ctx.arc(pt.x, pt.y, 12 + ratio * 18, 0, Math.PI * 2);
                  ctx.fillStyle = core;
                  ctx.globalAlpha = ratio * 0.45;
                  ctx.fill();
                }
                ctx.globalAlpha = 1;

                // Outer pulsing energy ring
                const pulse = 32 + Math.sin(now * 0.01) * 4;
                ctx.save();
                ctx.shadowColor = ring;
                ctx.shadowBlur = 18;
                ctx.beginPath();
                ctx.arc(px, py, pulse, 0, Math.PI * 2);
                ctx.fillStyle = core;
                ctx.fill();
                ctx.lineWidth = 5;
                ctx.strokeStyle = ring;
                ctx.stroke();

                ctx.beginPath();
                ctx.arc(px, py, 10, 0, Math.PI * 2);
                ctx.fillStyle = '#FFFFFF';
                ctx.fill();
                ctx.restore();
              }
            });
          }
        }

        // 3-2-1 Ready Countdown Overlay
        const countdownLeft = countdownEndRef.current - now;
        if (countdownLeft > 0) {
          const secLabel = Math.ceil(countdownLeft / 1000);
          ctx.save();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
          ctx.fillRect(0, 0, w, h);

          ctx.font = '900 110px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = '#38BDF8';
          ctx.shadowBlur = 28;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(String(secLabel), w / 2, h / 2 - 12);

          ctx.shadowBlur = 0;
          ctx.font = '800 24px system-ui, sans-serif';
          ctx.fillStyle = '#FDE047';
          ctx.fillText('RAISE YOUR HANDS — GET READY!', w / 2, h / 2 + 72);
          ctx.restore();

          rafRef.current = requestAnimationFrame(loop);
          return;
        }

        if (!timerStartedRef.current) {
          startCountdownTimer();
          lastSpawnRef.current = now;
        }

        if (now - lastSpawnRef.current > 820) {
          spawnItem(w);
          lastSpawnRef.current = now;
        }

        // Update & draw falling items
        const nextItems = [];
        for (const item of itemsRef.current) {
          item.y += item.speed * dt;
          item.wobblePhase += dt * 4;
          const drawX = item.x + Math.sin(item.wobblePhase) * 8;

          let consumed = false;

          if (item.kind === 'healthy') {
            for (const hand of handPoints) {
              if (Math.hypot(drawX - hand.x, item.y - hand.y) < item.radius + 38) {
                consumed = true;
                statsRef.current.combo += 1;
                statsRef.current.bestCombo = Math.max(
                  statsRef.current.bestCombo,
                  statsRef.current.combo
                );
                const comboBonus = Math.min(25, Math.floor(statsRef.current.combo / 3) * 5);
                const gained = item.points + comboBonus;

                statsRef.current.score += gained;
                statsRef.current.healthyCaught += 1;
                setScore(statsRef.current.score);
                setCombo(statsRef.current.combo);
                setBestCombo(statsRef.current.bestCombo);
                setHealthyCaught(statsRef.current.healthyCaught);

                playCatchSound();
                spawnBurst(drawX, item.y, item.color, 16);
                flashColorRef.current = 'rgba(34, 197, 94, 0.22)';
                flashAlphaRef.current = 1;
                popupsRef.current.push({
                  x: drawX,
                  y: item.y,
                  text: comboBonus > 0 ? `+${gained} 🔥` : `+${gained}`,
                  color: '#4ADE80',
                  life: 0.85,
                });
                break;
              }
            }
          } else {
            for (const bodyPt of dodgePoints) {
              if (Math.hypot(drawX - bodyPt.x, item.y - bodyPt.y) < item.radius + bodyPt.radius) {
                consumed = true;
                statsRef.current.combo = 0;
                statsRef.current.score = Math.max(0, statsRef.current.score - item.penalty);
                setScore(statsRef.current.score);
                setCombo(0);

                playHitSound();
                spawnBurst(drawX, item.y, '#F43F5E', 14);
                flashColorRef.current = 'rgba(244, 63, 94, 0.30)';
                flashAlphaRef.current = 1;
                popupsRef.current.push({
                  x: drawX,
                  y: item.y,
                  text: `-${item.penalty}`,
                  color: '#FB7185',
                  life: 0.85,
                });
                break;
              }
            }
          }

          if (consumed) continue;

          if (item.y - item.radius > h) {
            if (item.kind === 'sweet') {
              statsRef.current.sweetsDodged += 1;
              setSweetsDodged(statsRef.current.sweetsDodged);
            }
            continue;
          }

          ctx.save();
          ctx.shadowColor = item.glow;
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(drawX, item.y, item.radius, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
          ctx.fill();
          ctx.lineWidth = 5;
          ctx.strokeStyle = item.color;
          ctx.stroke();
          ctx.restore();

          ctx.font = '36px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.symbol, drawX, item.y + 2);

          nextItems.push(item);
        }
        itemsRef.current = nextItems;

        // Update & draw explosion particles
        const nextParticles = [];
        for (const p of particlesRef.current) {
          p.life -= dt;
          if (p.life <= 0) continue;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 260 * dt;

          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
          ctx.restore();
          nextParticles.push(p);
        }
        particlesRef.current = nextParticles;

        // Floating score popups
        const nextPopups = [];
        for (const pop of popupsRef.current) {
          pop.life -= dt;
          pop.y -= 62 * dt;
          if (pop.life <= 0) continue;

          ctx.save();
          ctx.globalAlpha = Math.max(0, pop.life / 0.85);
          ctx.font = '900 32px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 5;
          ctx.strokeStyle = '#0F172A';
          ctx.strokeText(pop.text, pop.x, pop.y);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, pop.x, pop.y);
          ctx.restore();
          nextPopups.push(pop);
        }
        popupsRef.current = nextPopups;

        // Screen feedback flash
        if (flashAlphaRef.current > 0 && flashColorRef.current) {
          ctx.save();
          ctx.globalAlpha = flashAlphaRef.current;
          ctx.fillStyle = flashColorRef.current;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
          flashAlphaRef.current = Math.max(0, flashAlphaRef.current - dt * 3.5);
        }

        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);
    } catch {
      cleanupCamera();
      setCameraError(
        'Could not access camera or load motion tracking. Please allow camera permission and try again.'
      );
      setPhase('setup');
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setVoiceMuted(next);
  };

  const formatTimer = (sec) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const progressPct = Math.max(0, Math.min(100, (remainingSeconds / (targetMinutes * 60)) * 100));

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#1e1b4b_0%,_#0f172a_55%,_#020617_100%)] pb-10 text-white">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 pt-5 sm:px-6">
        <button
          type="button"
          onClick={() => {
            cleanupCamera();
            stopVoice();
            navigate('/world');
          }}
          className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-extrabold text-white backdrop-blur-md transition hover:bg-white/20"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to HQ
        </button>

        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/15 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-cyan-200 backdrop-blur-md">
          <Camera className="h-4 w-4" />
          Private On-Device AR
        </div>
      </header>

      <main className="mx-auto mt-5 max-w-5xl space-y-5 px-4 sm:px-6">
        <div className="text-slate-900">
          <VoiceCompanionBar
            message={companionText}
            muted={muted}
            onToggleMute={handleToggleMute}
            onReplay={() => speak(lastVoiceKey, companionText)}
          />
        </div>

        <AnimatePresence mode="wait">
          {phase === 'checking' && (
            <motion.div
              key="checking"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center rounded-[2rem] border border-white/10 bg-white/10 p-14 backdrop-blur-md"
            >
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-cyan-400 border-t-transparent" />
              <p className="mt-4 text-base font-bold text-indigo-100">
                Checking today&apos;s glucose safety status...
              </p>
            </motion.div>
          )}

          {phase === 'blocked' && (
            <motion.div
              key="blocked"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-[2rem] border-2 border-rose-400/40 bg-slate-900/90 p-8 text-center shadow-2xl"
            >
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-rose-500/20 text-rose-400">
                <AlertTriangle className="h-11 w-11" />
              </div>
              <h2 className="mt-5 text-3xl font-black text-white">Safety Rest Time!</h2>
              <p className="mx-auto mt-3 max-w-md text-base font-semibold text-slate-300">
                {readiness?.message}
              </p>
              {readiness?.latest_reading && (
                <div className="mt-5 inline-block rounded-2xl bg-rose-500/20 px-5 py-2.5 text-lg font-black text-rose-300">
                  Latest Reading: {readiness.latest_reading} mg/dL
                </div>
              )}
              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => navigate('/world')}
                  className="rounded-2xl bg-indigo-500 px-8 py-4 text-base font-black text-white shadow-lg transition hover:bg-indigo-400"
                >
                  Return to Hero HQ
                </button>
              </div>
            </motion.div>
          )}

          {phase === 'setup' && (
            <motion.div
              key="setup"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-[2rem] border border-white/15 bg-white/10 p-8 text-center shadow-2xl backdrop-blur-xl"
            >
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/30">
                <ShieldCheck className="h-11 w-11" />
              </div>

              <h2 className="mt-4 text-3xl font-black text-white sm:text-4xl">
                AR Hero Fitness Arena
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm font-semibold text-indigo-200">
                Use your hands in mid-air to catch glowing healthy foods, build a fire combo streak, and dodge sugary treats. Nothing is recorded.
              </p>

              {cameraError && (
                <div className="mx-auto mt-5 max-w-md rounded-2xl border border-rose-400/40 bg-rose-500/20 px-4 py-3 text-sm font-bold text-rose-200">
                  {cameraError}
                </div>
              )}

              <div className="mt-7">
                <p className="text-xs font-black uppercase tracking-widest text-cyan-300">
                  Choose Mission Duration
                </p>
                <div className="mx-auto mt-3 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
                  {DURATION_OPTIONS.map((opt) => {
                    const selected = targetMinutes === opt.mins;
                    return (
                      <motion.button
                        key={opt.mins}
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        onClick={() => {
                          setTargetMinutes(opt.mins);
                          setRemainingSeconds(opt.mins * 60);
                        }}
                        className={`rounded-3xl border-2 p-4 text-center transition ${
                          selected
                            ? 'border-cyan-400 bg-indigo-600/80 shadow-lg shadow-cyan-500/20'
                            : 'border-white/10 bg-white/5 hover:border-white/25'
                        }`}
                      >
                        <p className="text-xs font-extrabold uppercase text-cyan-300">{opt.tag}</p>
                        <p className="mt-1 text-2xl font-black text-white">
                          {opt.mins} {opt.mins === 1 ? 'Min' : 'Mins'}
                        </p>
                        <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-black text-amber-300">
                          <Zap className="h-3 w-3 fill-current" />+{opt.xp} XP
                        </p>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={startGame}
                className="mt-8 inline-flex items-center gap-3 rounded-2xl border-b-4 border-cyan-700 bg-gradient-to-r from-cyan-400 via-indigo-500 to-violet-500 px-10 py-4 text-xl font-black text-white shadow-xl shadow-indigo-500/30 active:translate-y-0.5 active:border-b-0"
              >
                <Play className="h-6 w-6 fill-current" />
                Launch AR Camera
              </motion.button>
            </motion.div>
          )}

          {phase === 'loading_camera' && (
            <motion.div
              key="loading_camera"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center rounded-[2rem] border border-white/15 bg-white/10 p-14 backdrop-blur-md"
            >
              <div className="h-14 w-14 animate-spin rounded-full border-4 border-cyan-400 border-t-transparent" />
              <p className="mt-4 text-base font-extrabold text-white">
                Activating AR Camera &amp; Hand Shields...
              </p>
            </motion.div>
          )}

          {phase === 'playing' && (
            <motion.div
              key="playing"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-3"
            >
              {/* AR STAGE WITH FLOATING GLASS HUD */}
              <div className="relative overflow-hidden rounded-[2rem] border-4 border-white/20 bg-black shadow-[0_25px_70px_rgba(0,0,0,0.65)]">
                <video ref={videoRef} playsInline muted className="hidden" />
                <canvas ref={canvasRef} className="block h-auto w-full" />

                {/* Top Floating HUD */}
                <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2 sm:inset-x-4 sm:top-4">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 rounded-2xl border border-white/20 bg-slate-950/70 px-3.5 py-2 backdrop-blur-md">
                      <Timer className="h-5 w-5 text-cyan-400" />
                      <span className="font-mono text-lg font-black text-white">
                        {formatTimer(remainingSeconds)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 rounded-2xl border border-white/20 bg-slate-950/70 px-3.5 py-2 backdrop-blur-md">
                      <Trophy className="h-5 w-5 text-amber-400" />
                      <span className="text-lg font-black text-white">{score}</span>
                    </div>

                    {combo >= 2 && (
                      <motion.div
                        key={combo}
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        className="flex items-center gap-1 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 px-3.5 py-2 text-sm font-black text-white shadow-lg"
                      >
                        <Flame className="h-4 w-4 fill-current" />
                        x{combo}
                      </motion.div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => finishWorkout(false)}
                    className="pointer-events-auto inline-flex items-center gap-1.5 rounded-2xl border border-rose-400/40 bg-rose-600/90 px-4 py-2 text-xs font-black text-white shadow-lg backdrop-blur-md transition hover:bg-rose-500"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    Stop
                  </button>
                </div>

                {/* Bottom Live Timer Bar */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2 bg-white/15">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-indigo-400 to-amber-400 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-extrabold text-indigo-200">
                <span className="rounded-full bg-emerald-500/20 px-4 py-1.5 text-emerald-300">
                  Healthy Caught: {healthyCaught}
                </span>
                <span className="rounded-full bg-cyan-500/20 px-4 py-1.5 text-cyan-300">
                  Sweets Dodged: {sweetsDodged}
                </span>
                <span className="rounded-full bg-amber-500/20 px-4 py-1.5 text-amber-300">
                  Best Streak: x{bestCombo}
                </span>
              </div>
            </motion.div>
          )}

          {phase === 'submitting' && (
            <motion.div
              key="submitting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center rounded-[2rem] border border-white/15 bg-white/10 p-14 backdrop-blur-md"
            >
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-amber-400 border-t-transparent" />
              <p className="mt-4 text-base font-extrabold text-white">
                Calculating your Hero XP reward...
              </p>
            </motion.div>
          )}

          {phase === 'finished' && (
            <motion.div
              key="finished"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-[2rem] border border-white/15 bg-white/10 p-8 text-center shadow-2xl backdrop-blur-xl"
            >
              <motion.div
                initial={{ rotate: -12, scale: 0.8 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 220 }}
                className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-xl shadow-amber-500/30"
              >
                {resultData?.completed_target ? (
                  <Trophy className="h-12 w-12" />
                ) : (
                  <CheckCircle2 className="h-12 w-12" />
                )}
              </motion.div>

              <h2 className="mt-5 text-3xl font-black text-white">
                {resultData?.completed_target ? 'Mission Complete!' : 'Good Effort, Hero!'}
              </h2>
              <p className="mt-2 text-sm font-semibold text-indigo-200">
                {resultData?.message}
              </p>

              <div className="mx-auto mt-6 grid max-w-lg grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl bg-white/10 p-4">
                  <p className="text-[11px] font-bold uppercase text-indigo-300">Score</p>
                  <p className="mt-1 text-2xl font-black text-white">{score}</p>
                </div>
                <div className="rounded-2xl bg-emerald-500/15 p-4">
                  <p className="text-[11px] font-bold uppercase text-emerald-300">Healthy</p>
                  <p className="mt-1 text-2xl font-black text-white">{healthyCaught}</p>
                </div>
                <div className="rounded-2xl bg-orange-500/15 p-4">
                  <p className="text-[11px] font-bold uppercase text-orange-300">Best Streak</p>
                  <p className="mt-1 text-2xl font-black text-white">x{bestCombo}</p>
                </div>
                <div className="rounded-2xl bg-amber-500/20 p-4">
                  <p className="text-[11px] font-bold uppercase text-amber-300">XP Won</p>
                  <p className="mt-1 text-2xl font-black text-amber-300">
                    +{resultData?.gamification?.points_earned || 0}
                  </p>
                </div>
              </div>

              {resultData?.gamification?.leveled_up && (
                <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 px-6 py-3 text-base font-black text-white shadow-lg">
                  <Sparkles className="h-5 w-5" />
                  LEVEL UP! You reached Level {resultData.gamification.current_level}!
                </div>
              )}

              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setPhase('setup')}
                  className="rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-7 py-3.5 text-base font-black text-white shadow-lg transition hover:brightness-110"
                >
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/world')}
                  className="rounded-2xl border border-white/15 bg-white/10 px-7 py-3.5 text-base font-black text-white transition hover:bg-white/20"
                >
                  Back to Hero HQ
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}