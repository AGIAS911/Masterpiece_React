import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { TUTORIAL_STEPS } from '../game/constants';
import { playLabibVoice, stopLabibVoice } from '../utils/labibVoice';

export default function LabibGuideBox({ onHighlightRoom, onFinish }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceMode, setVoiceMode] = useState(null);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  const step = TUTORIAL_STEPS[stepIndex] || TUTORIAL_STEPS[0];

  const speakCurrentStep = useCallback(
    (mutedFlag) => {
      if (!step) return;
      setAutoplayBlocked(false);

      playLabibVoice({
        audioUrl: step.audio || `/audio/tutorial/step_${stepIndex}.mp3`,
        text: step.text,
        muted: mutedFlag,
        onStart: (mode) => {
          setIsSpeaking(true);
          setVoiceMode(mode);
        },
        onEnd: () => {
          setIsSpeaking(false);
        },
        onAutoplayBlocked: () => {
          setIsSpeaking(false);
          setAutoplayBlocked(true);
        },
      });
    },
    [step, stepIndex]
  );

  useEffect(() => {
    onHighlightRoom(step.highlightRoom);
  }, [stepIndex, step.highlightRoom, onHighlightRoom]);

  useEffect(() => {
    setDisplayedText('');
    setIsTyping(true);
    let i = 0;

    const timer = setInterval(() => {
      i += 1;
      setDisplayedText(step.text.slice(0, i));
      if (i >= step.text.length) {
        clearInterval(timer);
        setIsTyping(false);
      }
    }, 24);

    return () => clearInterval(timer);
  }, [stepIndex, step.text]);

  useEffect(() => {
    speakCurrentStep(isMuted);
    return () => {
      stopLabibVoice();
    };
  }, [stepIndex, isMuted, speakCurrentStep]);

  const handleFinish = () => {
    stopLabibVoice();
    onHighlightRoom(null);
    onFinish();
  };

  const advance = () => {
    if (autoplayBlocked && !isMuted) {
      speakCurrentStep(false);
      return;
    }

    if (isTyping) {
      setDisplayedText(step.text);
      setIsTyping(false);
      return;
    }

    if (stepIndex < TUTORIAL_STEPS.length - 1) {
      setStepIndex((p) => p + 1);
    } else {
      handleFinish();
    }
  };

  const goBack = (e) => {
    e.stopPropagation();
    if (stepIndex > 0) {
      setStepIndex((p) => p - 1);
    }
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    setIsMuted((prev) => {
      const next = !prev;
      if (next) {
        stopLabibVoice();
        setIsSpeaking(false);
        setAutoplayBlocked(false);
      }
      return next;
    });
  };

  const replayVoice = (e) => {
    e.stopPropagation();
    if (isMuted) {
      setIsMuted(false);
      return;
    }
    speakCurrentStep(false);
  };

  const handleSkip = (e) => {
    e.stopPropagation();
    handleFinish();
  };

  return (
    <motion.div
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      onClick={advance}
      className="fixed bottom-4 left-1/2 z-50 flex w-[min(95%,820px)] -translate-x-1/2 cursor-pointer select-none items-center gap-4 rounded-3xl border-4 border-slate-200 bg-gradient-to-b from-[#1e2952] to-[#111833] p-4 text-white shadow-[0_0_0_3px_#0f172a,0_18px_40px_rgba(0,0,0,0.55)]"
    >
      <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-2 border-cyan-300/60 bg-indigo-900/80 text-5xl sm:h-24 sm:w-24">
        <motion.span
          animate={isSpeaking ? { y: [0, -4, 0], scale: [1, 1.06, 1] } : { y: 0, scale: 1 }}
          transition={{ repeat: isSpeaking ? Infinity : 0, duration: 0.7 }}
        >
          🤖
        </motion.span>

        {isSpeaking && !isMuted && (
          <div className="absolute -bottom-2 flex items-end gap-0.5 rounded-full bg-cyan-400 px-2 py-1 shadow">
            {[0, 1, 2, 3].map((bar) => (
              <motion.span
                key={bar}
                animate={{ height: ['4px', '11px', '5px'] }}
                transition={{
                  repeat: Infinity,
                  duration: 0.55,
                  delay: bar * 0.1,
                }}
                className="w-1 rounded-full bg-slate-950"
              />
            ))}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-black text-amber-400">Labib (Voice Guide)</span>
            {voiceMode === 'neural' && !isMuted && (
              <span className="rounded-full bg-cyan-400/20 px-2 py-0.5 text-[10px] font-extrabold text-cyan-300">
                HD Voice
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {autoplayBlocked && !isMuted && (
              <button
                type="button"
                onClick={replayVoice}
                className="inline-flex animate-pulse items-center gap-1 rounded-xl bg-amber-400 px-2.5 py-1 text-[11px] font-black text-slate-950 shadow"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Enable Voice
              </button>
            )}

            <button
              type="button"
              onClick={replayVoice}
              title="Replay voice"
              className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/10 text-slate-200 transition hover:bg-white/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleMute}
              title={isMuted ? 'Unmute voice' : 'Mute voice'}
              className={`flex h-7 w-7 items-center justify-center rounded-xl transition ${
                isMuted
                  ? 'bg-rose-500/30 text-rose-200 hover:bg-rose-500/40'
                  : 'bg-white/10 text-cyan-300 hover:bg-white/20'
              }`}
            >
              {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={handleSkip}
              title="Skip tour"
              className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1 text-[11px] font-extrabold text-slate-300 transition hover:bg-white/20 hover:text-white"
            >
              <SkipForward className="h-3 w-3" />
              Skip
            </button>

            <span className="ml-1 text-xs font-bold text-slate-400">
              {stepIndex + 1} / {TUTORIAL_STEPS.length}
            </span>
          </div>
        </div>

        <p className="text-sm font-semibold leading-relaxed text-white sm:text-base">
          {displayedText}
        </p>

        <div className="mt-2.5 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={goBack}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] font-bold text-slate-200 hover:bg-white/20"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
            <span>
              {autoplayBlocked && !isMuted
                ? 'Tap anywhere to start Labib’s voice'
                : isTyping
                  ? 'Tap to show full text...'
                  : stepIndex === TUTORIAL_STEPS.length - 1
                    ? 'Tap to start your adventure!'
                    : 'Tap to continue'}
            </span>
          </div>
          {!isTyping && <span className="animate-bounce text-amber-400">▼</span>}
        </div>
      </div>
    </motion.div>
  );
}