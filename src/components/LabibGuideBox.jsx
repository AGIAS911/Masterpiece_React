import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { TUTORIAL_STEPS } from '../game/constants';

export default function LabibGuideBox({ onHighlightRoom, onFinish }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);

  const step = TUTORIAL_STEPS[stepIndex];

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

  const advance = () => {
    if (isTyping) {
      setDisplayedText(step.text);
      setIsTyping(false);
      return;
    }
    if (stepIndex < TUTORIAL_STEPS.length - 1) {
      setStepIndex((p) => p + 1);
    } else {
      onHighlightRoom(null);
      onFinish();
    }
  };

  return (
    <motion.div
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      onClick={advance}
      className="fixed bottom-4 left-1/2 z-50 flex w-[min(94%,780px)] -translate-x-1/2 cursor-pointer select-none items-center gap-4 rounded-2xl border-4 border-slate-300 bg-gradient-to-b from-[#1e2952] to-[#151c3b] p-4 text-white shadow-[0_0_0_3px_#0f172a,0_16px_36px_rgba(0,0,0,0.5)]"
    >
      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border-2 border-slate-400 bg-indigo-900/70 text-5xl sm:h-24 sm:w-24">
        🤖
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between font-extrabold text-amber-400">
          <span>Labib (Guide):</span>
          <span className="text-xs text-slate-400">
            {stepIndex + 1} / {TUTORIAL_STEPS.length}
          </span>
        </div>

        <p className="text-sm font-semibold leading-relaxed text-white sm:text-base">
          {displayedText}
        </p>

        <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
          <span>
            {isTyping
              ? 'Tap to speed up...'
              : stepIndex === TUTORIAL_STEPS.length - 1
                ? 'Tap to start! 🚀'
                : 'Tap to continue'}
          </span>
          {!isTyping && <span className="animate-bounce text-amber-400">▼</span>}
        </div>
      </div>
    </motion.div>
  );
}