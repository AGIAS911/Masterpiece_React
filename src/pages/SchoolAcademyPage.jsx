import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Play,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import api from '../api/axios';
import { useKidAuth } from '../context/KidAuthContext';
import SchoolClassroom3DCanvas from '../components/SchoolClassroom3DCanvas';
import AcademyLessonModal from '../components/AcademyLessonModal';

export default function SchoolAcademyPage() {
  const { activeUser, refreshHero } = useKidAuth();
  const navigate = useNavigate();
  const classroomRef = useRef(null);

  const [gamificationData, setGamificationData] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [progress, setProgress] = useState({ completed_count: 0, total_lessons: 5, percent: 0 });
  const [loading, setLoading] = useState(true);

  const [nearbyStation, setNearbyStation] = useState(null);
  const [activeLesson, setActiveLesson] = useState(null);
  const [lessonInitialMode, setLessonInitialMode] = useState('video');
  const [banner, setBanner] = useState('');

  const loadSchool = useCallback(async () => {
    try {
      const [gamRes, academyRes] = await Promise.all([
        api.get('/patient/gamification'),
        api.get('/patient/gamification/academy'),
      ]);
      setGamificationData(gamRes.data);
      setLessons(academyRes.data?.lessons || []);
      if (academyRes.data?.progress) {
        setProgress(academyRes.data.progress);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSchool();
  }, [loadSchool]);

  const openLesson = (lesson, mode = 'video') => {
    if (!lesson) return;
    setLessonInitialMode(mode);
    setActiveLesson(lesson);
  };

  const handleOpenStation = (station) => {
    if (!station) return;
    if (station.id === 'exit') {
      navigate('/world');
      return;
    }

    const nextLesson = lessons.find((l) => !l.completed) || lessons[0];
    if (station.id === 'quiz') {
      openLesson(nextLesson, 'quiz');
    } else {
      openLesson(nextLesson, 'video');
    }
  };

  const handleLessonCompleted = async (data) => {
    if (data?.xp_awarded > 0) {
      setBanner(data.message);
    }
    await Promise.all([loadSchool(), refreshHero()]);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-indigo-950 via-violet-900 to-sky-900 text-white">
        <div className="h-14 w-14 animate-spin rounded-full border-4 border-amber-400 border-t-transparent" />
        <p className="mt-4 text-sm font-extrabold text-indigo-200">
          Opening Diabetes Academy Classroom...
        </p>
      </div>
    );
  }

  const profile = gamificationData?.gamification || {};
  const level = profile.current_level || 1;
  const totalXp = profile.total_xp || 0;
  const rawUnlocked = profile.unlocked_items;
  const selectedCompanion =
    gamificationData?.selected_companion ||
    (!Array.isArray(rawUnlocked) && rawUnlocked?.selected_companion) ||
    'labib_bot';

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[radial-gradient(ellipse_at_top,_#dbeafe_0%,_#eef2ff_45%,_#fef9c3_100%)] pb-12 text-slate-900">
      <div className="relative mx-auto max-w-6xl space-y-4 px-3 pt-4 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-white bg-white/90 px-4 py-3 shadow-lg backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/world')}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-extrabold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Mansion
            </button>

            <div className="flex items-center gap-2.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-base font-black text-slate-900 sm:text-lg">
                  Tawazun Diabetes Academy
                </h1>
                <p className="text-[11px] font-bold text-slate-500">
                  Watch lessons &amp; solve quizzes to level up your Hero!
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-700">
              <BookOpen className="h-3.5 w-3.5" />
              {progress.completed_count} / {progress.total_lessons} Lessons
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-2xl bg-indigo-50 px-3 py-1.5 text-xs font-extrabold text-indigo-700">
              <Zap className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              Lvl {level} &middot; {totalXp} XP
            </div>
          </div>
        </header>

        <AnimatePresence>
          {banner && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 px-5 py-3 text-sm font-black text-white shadow-lg"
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
          <SchoolClassroom3DCanvas
            ref={classroomRef}
            spriteUrl={profile.ai_avatar_url}
            heroName={activeUser?.name || 'Hero'}
            companionId={selectedCompanion}
            completedCount={progress.completed_count}
            totalLessons={progress.total_lessons}
            inputLocked={Boolean(activeLesson)}
            onNearbyStation={setNearbyStation}
            onOpenStation={handleOpenStation}
          />

          <AnimatePresence>
            {nearbyStation && !activeLesson && (
              <motion.button
                key={nearbyStation.id}
                initial={{ opacity: 0, y: 14, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.92 }}
                type="button"
                onClick={() => handleOpenStation(nearbyStation)}
                style={{ borderColor: nearbyStation.hex }}
                className="absolute bottom-5 left-1/2 z-20 -translate-x-1/2 inline-flex items-center gap-2 rounded-full border-2 bg-slate-900/95 px-6 py-3 text-sm font-black text-white shadow-2xl"
              >
                <span className="text-lg">{nearbyStation.icon}</span>
                {nearbyStation.id === 'exit' ? 'Return to 3D Mansion' : `Open ${nearbyStation.name}`}
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <section className="rounded-3xl border-2 border-white bg-white/90 p-5 shadow-md">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-slate-900">Classroom Lessons &amp; Quizzes</h2>
              <p className="text-xs font-semibold text-slate-500">
                Pick any lesson to watch on the Smart Board and solve its quiz for XP.
              </p>
            </div>
            <div className="h-2.5 w-44 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all duration-500"
                style={{ width: `${progress.percent || 0}%` }}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lessons.map((lesson) => (
              <div
                key={lesson.key}
                className={`flex flex-col justify-between rounded-3xl border-2 p-4 transition ${
                  lesson.completed
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : 'border-slate-200/80 bg-white hover:border-indigo-300'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-2xl text-2xl"
                      style={{ backgroundColor: `${lesson.color}20` }}
                    >
                      {lesson.icon}
                    </div>
                    {lesson.completed ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Passed
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                        +{lesson.xp_reward} XP
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 text-sm font-black text-slate-900">{lesson.title}</h3>
                  <p className="mt-1 text-xs font-medium text-slate-500">{lesson.subtitle}</p>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => openLesson(lesson, 'video')}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2 text-xs font-extrabold text-white hover:bg-indigo-700"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Watch
                  </button>
                  <button
                    type="button"
                    onClick={() => openLesson(lesson, 'quiz')}
                    className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-800 hover:bg-amber-100"
                  >
                    Quiz
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <AcademyLessonModal
        lesson={activeLesson}
        initialMode={lessonInitialMode}
        onClose={() => setActiveLesson(null)}
        onLessonCompleted={handleLessonCompleted}
      />
    </div>
  );
}