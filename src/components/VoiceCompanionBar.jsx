import { Volume2, VolumeX, RotateCcw, Sparkles } from 'lucide-react';

export default function VoiceCompanionBar({ message, muted, onToggleMute, onReplay }) {
  return (
    <div className="flex items-center gap-4 rounded-3xl border-2 border-indigo-100 bg-white/95 p-4 shadow-md">
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-md">
        <Sparkles className="h-7 w-7" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
          Gluco Guide
        </p>
        <p className="mt-0.5 text-sm font-bold text-slate-700 sm:text-base">
          {message}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onReplay}
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 transition hover:bg-indigo-100"
          aria-label="Replay voice message"
        >
          <RotateCcw className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className={`flex h-11 w-11 items-center justify-center rounded-2xl transition ${
            muted
              ? 'bg-slate-100 text-slate-400 hover:bg-slate-200'
              : 'bg-cyan-50 text-cyan-600 hover:bg-cyan-100'
          }`}
          aria-label="Toggle voice mute"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>
    </div>
  );
}