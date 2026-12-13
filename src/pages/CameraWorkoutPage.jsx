import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Play,
  ShieldCheck,
  Square,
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

const HEALTHY_ITEMS = [
  { label: 'Apple', symbol: '🍎', points: 15, color: '#22C55E', radius: 34 },
  { label: 'Broccoli', symbol: '🥦', points: 15, color: '#10B981', radius: 34 },
  { label: 'Water', symbol: '💧', points: 20, color: '#06B6D4', radius: 32 },
  { label: 'Star', symbol: '⭐', points: 25, color: '#F59E0B', radius: 32 },
];

const SWEET_ITEMS = [
  { label: 'Candy', symbol: '🍬', penalty: 10, color: '#F43F5E', radius: 32 },
  { label: 'Donut', symbol: '🍩', penalty: 15, color: '#EC4899', radius: 34 },
  { label: 'Soda', symbol: '🥤', penalty: 15, color: '#EF4444', radius: 34 },
];

const DURATION_OPTIONS = [1, 2, 3];

export default function CameraWorkoutPage() {
  const { refreshHero } = useKidAuth();
  const navigate = useNavigate();

  const [phase, setPhase] = useState('checking');
  const [readiness, setReadiness] = useState(null);
  const [targetMinutes, setTargetMinutes] = useState(2);
  const [remainingSeconds, setRemainingSeconds] = useState(120);
  const [score, setScore] = useState(0);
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

  const itemsRef = useRef([]);
  const popupsRef = useRef([]);
  const lastSpawnRef = useRef(0);
  const lastFrameRef = useRef(0);
  const startTimeRef = useRef(0);
  const halfwaySpokenRef = useRef(false);
  const flashColorRef = useRef(null);
  const flashAlphaRef = useRef(0);

  const statsRef = useRef({
    score: 0,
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
      const elapsedSeconds = Math.max(
        10,
        Math.round((performance.now() - startTimeRef.current) / 1000)
      );
      const durationToSubmit = completedFullTimer
        ? targetMinutes * 60
        : elapsedSeconds;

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
        baseOptions: {
          modelAssetPath: modelPath,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
      });
    } catch {
      return await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: modelPath,
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
      });
    }
  };

  const spawnItem = (width) => {
    const isHealthy = Math.random() < 0.68;
    const pool = isHealthy ? HEALTHY_ITEMS : SWEET_ITEMS;
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const margin = 56;

    itemsRef.current.push({
      id: Math.random().toString(36).slice(2),
      kind: isHealthy ? 'healthy' : 'sweet',
      symbol: tpl.symbol,
      color: tpl.color,
      radius: tpl.radius,
      points: tpl.points || 0,
      penalty: tpl.penalty || 0,
      x: margin + Math.random() * Math.max(80, width - margin * 2),
      y: -40,
      speed: 145 + Math.random() * 115,
    });
  };

  const startGame = async () => {
    setCameraError('');
    setPhase('loading_camera');
    statsRef.current = { score: 0, healthyCaught: 0, sweetsDodged: 0 };
    setScore(0);
    setHealthyCaught(0);
    setSweetsDodged(0);
    setRemainingSeconds(targetMinutes * 60);
    itemsRef.current = [];
    popupsRef.current = [];
    halfwaySpokenRef.current = false;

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
      startTimeRef.current = performance.now();
      lastFrameRef.current = performance.now();
      lastSpawnRef.current = performance.now();

      speak('workout_start');

      const totalSeconds = targetMinutes * 60;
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

      const loop = (now) => {
        if (!runningRef.current) return;

        const dt = Math.min(0.05, (now - lastFrameRef.current) / 1000);
        lastFrameRef.current = now;

        const w = canvas.width;
        const h = canvas.height;

        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, w, h);
        ctx.restore();

        const handPoints = [];
        const dodgePoints = [];

        if (landmarkerRef.current && video.readyState >= 2) {
          const detection = landmarkerRef.current.detectForVideo(video, now);
          const landmarks = detection?.landmarks?.[0];

          if (landmarks) {
            const handIndices = [15, 16, 19, 20];
            handIndices.forEach((idx) => {
              const lm = landmarks[idx];
              if (lm && (lm.visibility ?? 1) > 0.35) {
                handPoints.push({
                  x: (1 - lm.x) * w,
                  y: lm.y * h,
                });
              }
            });

            const head = landmarks[0];
            if (head) {
              dodgePoints.push({
                x: (1 - head.x) * w,
                y: head.y * h,
                radius: 44,
              });
            }

            [15, 16].forEach((idx) => {
              const lm = landmarks[idx];
              if (lm && (lm.visibility ?? 1) > 0.35) {
                const px = (1 - lm.x) * w;
                const py = lm.y * h;
                dodgePoints.push({ x: px, y: py, radius: 34 });

                ctx.beginPath();
                ctx.arc(px, py, 32, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(79, 70, 229, 0.25)';
                ctx.fill();
                ctx.lineWidth = 5;
                ctx.strokeStyle = '#38BDF8';
                ctx.stroke();
              }
            });
          }
        }

        if (now - lastSpawnRef.current > 850) {
          spawnItem(w);
          lastSpawnRef.current = now;
        }

        const nextItems = [];
        for (const item of itemsRef.current) {
          item.y += item.speed * dt;

          let consumed = false;

          if (item.kind === 'healthy') {
            for (const hand of handPoints) {
              const dist = Math.hypot(item.x - hand.x, item.y - hand.y);
              if (dist < item.radius + 36) {
                consumed = true;
                statsRef.current.score += item.points;
                statsRef.current.healthyCaught += 1;
                setScore(statsRef.current.score);
                setHealthyCaught(statsRef.current.healthyCaught);
                playCatchSound();
                flashColorRef.current = 'rgba(34, 197, 94, 0.22)';
                flashAlphaRef.current = 1;
                popupsRef.current.push({
                  x: item.x,
                  y: item.y,
                  text: `+${item.points}`,
                  color: '#22C55E',
                  life: 0.75,
                });
                break;
              }
            }
          } else {
            for (const bodyPt of dodgePoints) {
              const dist = Math.hypot(item.x - bodyPt.x, item.y - bodyPt.y);
              if (dist < item.radius + bodyPt.radius) {
                consumed = true;
                statsRef.current.score = Math.max(0, statsRef.current.score - item.penalty);
                setScore(statsRef.current.score);
                playHitSound();
                flashColorRef.current = 'rgba(244, 63, 94, 0.28)';
                flashAlphaRef.current = 1;
                popupsRef.current.push({
                  x: item.x,
                  y: item.y,
                  text: `-${item.penalty}`,
                  color: '#F43F5E',
                  life: 0.75,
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

          ctx.beginPath();
          ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.fill();
          ctx.lineWidth = 5;
          ctx.strokeStyle = item.color;
          ctx.stroke();

          ctx.font = '34px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.symbol, item.x, item.y + 2);

          nextItems.push(item);
        }
        itemsRef.current = nextItems;

        const nextPopups = [];
        for (const pop of popupsRef.current) {
          pop.life -= dt;
          pop.y -= 55 * dt;
          if (pop.life <= 0) continue;

          ctx.save();
          ctx.globalAlpha = Math.max(0, pop.life / 0.75);
          ctx.font = 'bold 30px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, pop.x, pop.y);
          ctx.restore();

          nextPopups.push(pop);
        }
        popupsRef.current = nextPopups;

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
      setCameraError('Could not access camera or load motion tracking. Please allow camera permission and try again.');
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-100 via-sky-50 to-cyan-50 pb-10">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 pt-5">
        <button
          type="button"
          onClick={() => {
            cleanupCamera();
            stopVoice();
            navigate('/world');
          }}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to World
        </button>

        <div className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm">
          <Camera className="h-4 w-4" />
          Private On-Device Camera
        </div>
      </header>

      <main className="mx-auto mt-5 max-w-5xl space-y-5 px-5">
        <VoiceCompanionBar
          message={companionText}
          muted={muted}
          onToggleMute={handleToggleMute}
          onReplay={() => speak(lastVoiceKey, companionText)}
        />

        {phase === 'checking' && (
          <div className="flex flex-col items-center justify-center rounded-3xl bg-white p-14 shadow-md">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
            <p className="mt-4 text-base font-bold text-slate-600">
              Checking today&apos;s glucose safety status...
            </p>
          </div>
        )}

        {phase === 'blocked' && (
          <div className="rounded-3xl border-4 border-rose-200 bg-white p-8 text-center shadow-lg">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-rose-100 text-rose-600">
              <AlertTriangle className="h-11 w-11" />
            </div>
            <h2 className="mt-5 text-3xl font-extrabold text-slate-900">
              Safety Rest Time!
            </h2>
            <p className="mx-auto mt-3 max-w-md text-base font-semibold text-slate-600">
              {readiness?.message}
            </p>
            {readiness?.latest_reading && (
              <div className="mt-5 inline-block rounded-2xl bg-rose-50 px-5 py-2.5 text-lg font-extrabold text-rose-700">
                Latest Reading: {readiness.latest_reading} mg/dL
              </div>
            )}
            <div className="mt-7">
              <button
                type="button"
                onClick={() => navigate('/world')}
                className="rounded-2xl bg-indigo-600 px-8 py-4 text-base font-extrabold text-white shadow-md transition hover:bg-indigo-700"
              >
                Return to Hero World
              </button>
            </div>
          </div>
        )}

        {phase === 'setup' && (
          <div className="rounded-3xl border-4 border-white bg-white p-8 text-center shadow-xl">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-600">
              <ShieldCheck className="h-11 w-11" />
            </div>

            <h2 className="mt-4 text-3xl font-extrabold text-slate-900">
              Catch &amp; Dodge AR Workout
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm font-semibold text-slate-500">
              Catch healthy foods with your hands and dodge the falling sweets. Complete the timer to earn XP! No video ever leaves your device.
            </p>

            {cameraError && (
              <div className="mx-auto mt-5 max-w-md rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-600">
                {cameraError}
              </div>
            )}

            <div className="mt-7">
              <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                Choose Workout Length
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-3">
                {DURATION_OPTIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => {
                      setTargetMinutes(mins);
                      setRemainingSeconds(mins * 60);
                    }}
                    className={`rounded-2xl px-6 py-3.5 text-base font-extrabold transition ${
                      targetMinutes === mins
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {mins} {mins === 1 ? 'Minute' : 'Minutes'} (+{Math.min(60, mins * 15)} XP)
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={startGame}
              className="mt-8 inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-10 py-4 text-xl font-extrabold text-white shadow-lg transition hover:scale-105"
            >
              <Play className="h-6 w-6 fill-current" />
              Open Camera &amp; Start
            </button>
          </div>
        )}

        {phase === 'loading_camera' && (
          <div className="flex flex-col items-center justify-center rounded-3xl bg-white p-14 shadow-md">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-cyan-500 border-t-transparent" />
            <p className="mt-4 text-base font-bold text-slate-700">
              Powering up camera &amp; body tracker...
            </p>
          </div>
        )}

        {phase === 'playing' && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-white p-3.5 shadow-sm">
                <Timer className="h-5 w-5 text-indigo-600" />
                <span className="text-xl font-extrabold text-slate-900">
                  {formatTimer(remainingSeconds)}
                </span>
              </div>

              <div className="flex items-center justify-center gap-2 rounded-2xl bg-white p-3.5 shadow-sm">
                <Trophy className="h-5 w-5 text-amber-500" />
                <span className="text-xl font-extrabold text-slate-900">{score}</span>
              </div>

              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => finishWorkout(false)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-500 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-rose-600"
                >
                  <Square className="h-4 w-4 fill-current" />
                  Stop
                </button>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-3xl border-4 border-white bg-slate-900 shadow-2xl">
              <video ref={videoRef} playsInline muted className="hidden" />
              <canvas ref={canvasRef} className="block h-auto w-full" />
            </div>

            <div className="flex items-center justify-center gap-6 text-sm font-bold text-slate-600">
              <span>Healthy Caught: {healthyCaught}</span>
              <span>Sweets Dodged: {sweetsDodged}</span>
            </div>
          </div>
        )}

        {phase === 'submitting' && (
          <div className="flex flex-col items-center justify-center rounded-3xl bg-white p-14 shadow-md">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
            <p className="mt-4 text-base font-bold text-slate-700">
              Calculating your hero reward...
            </p>
          </div>
        )}

        {phase === 'finished' && (
          <div className="rounded-3xl border-4 border-white bg-white p-8 text-center shadow-xl">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg">
              {resultData?.completed_target ? (
                <Trophy className="h-12 w-12" />
              ) : (
                <CheckCircle2 className="h-12 w-12" />
              )}
            </div>

            <h2 className="mt-5 text-3xl font-extrabold text-slate-900">
              {resultData?.completed_target ? 'Workout Complete!' : 'Good Effort!'}
            </h2>
            <p className="mt-2 text-base font-semibold text-slate-500">
              {resultData?.message}
            </p>

            <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-3">
              <div className="rounded-2xl bg-indigo-50 p-4">
                <p className="text-xs font-bold text-indigo-600">Score</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">{score}</p>
              </div>
              <div className="rounded-2xl bg-emerald-50 p-4">
                <p className="text-xs font-bold text-emerald-600">Healthy</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">{healthyCaught}</p>
              </div>
              <div className="rounded-2xl bg-amber-50 p-4">
                <p className="text-xs font-bold text-amber-600">XP Won</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  +{resultData?.gamification?.points_earned || 0}
                </p>
              </div>
            </div>

            {resultData?.gamification?.leveled_up && (
              <div className="mx-auto mt-5 max-w-md rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-5 py-3 text-base font-extrabold text-white shadow-md">
                LEVEL UP! You reached Level {resultData.gamification.current_level}!
              </div>
            )}

            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="rounded-2xl bg-indigo-600 px-7 py-3.5 text-base font-extrabold text-white shadow-md transition hover:bg-indigo-700"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => navigate('/world')}
                className="rounded-2xl bg-slate-100 px-7 py-3.5 text-base font-extrabold text-slate-700 transition hover:bg-slate-200"
              >
                Back to World
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}