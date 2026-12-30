import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import api from '../api/axios';
import { playCatchSound, playVictorySound } from '../utils/soundFx';

export default function AcademyLessonModal({
  lesson,
  initialMode = 'video',
  onClose,
  onLessonCompleted,
}) {
  const [mode, setMode] = useState(initialMode);
  const [slideIndex, setSlideIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const slides = Array.isArray(lesson?.slides) ? lesson.slides : [];
  const questions = Array.isArray(lesson?.questions) ? lesson.questions : [];

  useEffect(() => {
    setMode(initialMode);
    setSlideIndex(0);
    setIsPlaying(true);
    setAnswers({});
    setResult(null);
    setError('');
  }, [lesson?.key, initialMode]);

  useEffect(() => {
    if (!lesson || mode !== 'video' || lesson.video_url || !isPlaying || slides.length <= 1) {
      return undefined;
    }

    const timer = setInterval(() => {
      setSlideIndex((prev) => {
        if (prev + 1 >= slides.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 4500);

    return () => clearInterval(timer);
  }, [lesson, mode, isPlaying, slides.length]);

  if (!lesson) return null;

  const currentSlide = slides[slideIndex] || slides[0];
  const allAnswered = questions.length > 0 && questions.every((_, idx) => answers[idx] !== undefined);

  const handleSubmitQuiz = async () => {
    if (!allAnswered || submitting) return;
    setError('');
    setSubmitting(true);

    try {
      const orderedAnswers = questions.map((_, idx) => Number(answers[idx]));
      const { data } = await api.post(`/patient/gamification/academy/${lesson.key}/submit`, {
        answers: orderedAnswers,
      });

      setResult(data);

      if (data.passed) {
        playVictorySound();
        confetti({ particleCount: 110, spread: 75, origin: { y: 0.65 } });
        onLessonCompleted?.(data);
      } else {
        playCatchSound();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit your answers. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[2rem] border-4 border-white bg-white text-slate-900 shadow-2xl">
        <div
          className="flex items-center justify-between px-6 py-4 text-white"
          style={{ background: `linear-gradient(135deg, ${lesson.color || '#4f46e5'}, #0f172a)` }}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 text-2xl">
              {lesson.icon || '📘'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-black sm:text-xl">{lesson.title}</h2>
                <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-slate-950">
                  +{lesson.xp_reward} XP
                </span>
              </div>
              <p className="text-xs font-semibold text-white/85">{lesson.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-6 py-2.5">
          <button
            type="button"
            onClick={() => setMode('video')}
            className={`rounded-xl px-4 py-1.5 text-xs font-extrabold transition ${
              mode === 'video'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-indigo-50'
            }`}
          >
            1. Classroom Video
          </button>
          <button
            type="button"
            onClick={() => setMode('quiz')}
            className={`rounded-xl px-4 py-1.5 text-xs font-extrabold transition ${
              mode === 'quiz'
                ? 'bg-amber-500 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-amber-50'
            }`}
          >
            2. Quiz Challenge ({questions.length} Qs)
          </button>
          {lesson.completed && (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-extrabold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Completed
            </span>
          )}
        </div>

        <div className="overflow-y-auto p-6">
          {mode === 'video' && (
            <div className="space-y-4">
              {lesson.video_url ? (
                <div className="overflow-hidden rounded-3xl border-4 border-slate-900 bg-black shadow-lg">
                  {lesson.video_url.includes('youtube.com') || lesson.video_url.includes('youtu.be') ? (
                    <iframe
                      src={lesson.video_url}
                      title={lesson.title}
                      className="aspect-video w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <video src={lesson.video_url} controls className="aspect-video w-full" />
                  )}
                </div>
              ) : (
                <div className="overflow-hidden rounded-3xl border-4 border-amber-700/80 bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950 p-6 text-white shadow-xl">
                  <div className="mb-3 flex items-center justify-between text-[11px] font-extrabold text-emerald-300">
                    <span>CLASSROOM SMARTBOARD LESSON</span>
                    <span>
                      Scene {slideIndex + 1} / {slides.length}
                    </span>
                  </div>

                  {currentSlide && (
                    <motion.div
                      key={slideIndex}
                      initial={{ opacity: 0, y: 12, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      className="flex min-h-[210px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-6 py-7 text-center"
                    >
                      <div className="text-5xl sm:text-6xl">{currentSlide.emoji}</div>
                      <h3 className="mt-4 text-xl font-black text-amber-300 sm:text-2xl">
                        {currentSlide.heading}
                      </h3>
                      <p className="mt-2.5 max-w-xl text-sm font-semibold leading-relaxed text-emerald-50 sm:text-base">
                        {currentSlide.caption}
                      </p>
                    </motion.div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setSlideIndex((i) => Math.max(0, i - 1));
                        }}
                        disabled={slideIndex === 0}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25 disabled:opacity-40"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (!isPlaying && slideIndex >= slides.length - 1) {
                            setSlideIndex(0);
                            setIsPlaying(true);
                          } else {
                            setIsPlaying((p) => !p);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-slate-950 hover:bg-amber-300"
                      >
                        {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        {isPlaying ? 'Pause' : slideIndex >= slides.length - 1 ? 'Replay' : 'Play'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setSlideIndex((i) => Math.min(slides.length - 1, i + 1));
                        }}
                        disabled={slideIndex >= slides.length - 1}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25 disabled:opacity-40"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {slides.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setIsPlaying(false);
                            setSlideIndex(idx);
                          }}
                          className={`h-2.5 rounded-full transition-all ${
                            idx === slideIndex ? 'w-8 bg-amber-400' : 'w-2.5 bg-white/30 hover:bg-white/50'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-indigo-50 p-4">
                <div>
                  <p className="text-sm font-black text-indigo-950">Ready for the Quiz?</p>
                  <p className="text-xs font-semibold text-indigo-700">
                    Answer at least 2 of {questions.length} questions right to win +{lesson.xp_reward} XP!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMode('quiz')}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-indigo-600 px-5 py-2.5 text-xs font-black text-white shadow-md hover:bg-indigo-700"
                >
                  <Sparkles className="h-4 w-4" />
                  Start Quiz Now
                </button>
              </div>
            </div>
          )}

          {mode === 'quiz' && (
            <div className="space-y-4">
              {result && (
                <div
                  className={`rounded-2xl border-2 p-4 ${
                    result.passed
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : 'border-amber-300 bg-amber-50 text-amber-900'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Trophy className="h-5 w-5 text-amber-500" />
                      <p className="text-sm font-black">
                        Score: {result.score} / {result.total}
                      </p>
                    </div>
                    {result.xp_awarded > 0 && (
                      <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-black text-white">
                        +{result.xp_awarded} XP Earned!
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-bold">{result.message}</p>
                </div>
              )}

              {error && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700">
                  {error}
                </div>
              )}

              <div className="space-y-4">
                {questions.map((q, qIdx) => {
                  const fb = result?.feedback?.find((item) => item.question_index === qIdx);
                  return (
                    <div key={qIdx} className="rounded-2xl border-2 border-slate-100 bg-slate-50/70 p-4">
                      <p className="text-sm font-black text-slate-900">
                        {qIdx + 1}. {q.question}
                      </p>

                      <div className="mt-3 space-y-2">
                        {q.options.map((opt, oIdx) => {
                          const selected = answers[qIdx] === oIdx;
                          let styleCls = selected
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-950'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300';

                          if (fb) {
                            if (oIdx === fb.correct_index) {
                              styleCls = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                            } else if (selected && !fb.is_correct) {
                              styleCls = 'border-rose-400 bg-rose-50 text-rose-800';
                            } else {
                              styleCls = 'border-slate-200 bg-white text-slate-400';
                            }
                          }

                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={Boolean(result)}
                              onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                              className={`flex w-full items-center justify-between rounded-xl border-2 px-4 py-2.5 text-left text-xs font-extrabold transition ${styleCls}`}
                            >
                              <span>{opt}</span>
                              {fb && oIdx === fb.correct_index && (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                              )}
                              {fb && selected && !fb.is_correct && (
                                <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {fb?.explanation && (
                        <p className="mt-2.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-600">
                          {fb.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                {!result ? (
                  <button
                    type="button"
                    disabled={!allAnswered || submitting}
                    onClick={handleSubmitQuiz}
                    className="w-full rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 py-3.5 text-sm font-black text-white shadow-md transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? 'Checking Answers...' : 'Submit Quiz Answers'}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setAnswers({});
                        setResult(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Try Again
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-2xl bg-emerald-600 px-5 py-2.5 text-xs font-black text-white hover:bg-emerald-700"
                    >
                      Back to Classroom
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}