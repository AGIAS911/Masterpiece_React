    import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Check,
  RefreshCw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import api from '../api/axios';
import { useKidAuth } from '../context/KidAuthContext';
import VoiceCompanionBar from '../components/VoiceCompanionBar';
import { playVictorySound } from '../utils/soundFx';
import {
  VOICE_LINES,
  isVoiceMuted,
  setVoiceMuted,
  speakLine,
  stopVoice,
} from '../utils/voiceAssistant';

const STYLES = [
  { id: '3D Pixar cartoon', label: '3D Movie', badge: '🎬' },
  { id: 'colorful comic book', label: 'Comic Hero', badge: '💥' },
  { id: 'cute anime chibi', label: 'Anime Chibi', badge: '✨' },
  { id: 'friendly claymation', label: 'Toy Clay', badge: '🧸' },
];

const OUTFITS = [
  { id: 'glowing space explorer suit', label: 'Space Suit', badge: '🚀' },
  { id: 'blue superhero cape and star emblem', label: 'Hero Cape', badge: '🦸' },
  { id: 'sporty neon champion jersey', label: 'Sports Star', badge: '⚽' },
  { id: 'emerald nature guardian armor', label: 'Forest Knight', badge: '🌿' },
];

const COMPANIONS = [
  { id: 'tiny smiling golden cat', label: 'Golden Cat', badge: '🐱' },
  { id: 'mini floating helper robot', label: 'Mini Bot', badge: '🤖' },
  { id: 'baby sky blue dragon', label: 'Sky Dragon', badge: '🐉' },
  { id: 'clever fluffy owl', label: 'Smart Owl', badge: '🦉' },
];

export default function AvatarStudioPage() {
  const { activeUser, refreshHero } = useKidAuth();
  const navigate = useNavigate();

  const currentAvatar = activeUser?.patient?.gamification?.ai_avatar_url || null;

  const [style, setStyle] = useState(STYLES[0].id);
  const [outfit, setOutfit] = useState(OUTFITS[1].id);
  const [companion, setCompanion] = useState(COMPANIONS[1].id);
  const [customIdea, setCustomIdea] = useState('');

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [generated, setGenerated] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(currentAvatar);
  const [error, setError] = useState('');

  const [muted, setMuted] = useState(() => isVoiceMuted());
  const [companionText, setCompanionText] = useState(VOICE_LINES.avatar_studio);
  const [lastVoiceKey, setLastVoiceKey] = useState('avatar_studio');

  const speak = useCallback((key, fallback = '') => {
    setLastVoiceKey(key);
    const spoken = speakLine(key, fallback);
    setCompanionText(spoken);
  }, []);

  useEffect(() => {
    speak('avatar_studio');
    return () => stopVoice();
  }, [speak]);

  const handleGenerate = async () => {
    setError('');
    setGenerating(true);

    try {
      const { data } = await api.post('/ai/hero-avatar', {
        style,
        outfit,
        companion,
        custom_idea: customIdea.trim() || null,
      });

      setGenerated(data);
      setImageLoading(true);
      setPreviewUrl(data.ai_avatar_url);
      speak('avatar_created', `${data.hero_title}! ${data.catchphrase}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not generate avatar right now. Try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleImageError = () => {
    if (generated?.fallback_avatar_url && previewUrl !== generated.fallback_avatar_url) {
      setPreviewUrl(generated.fallback_avatar_url);
      return;
    }
    setImageLoading(false);
  };

  const handleSaveAvatar = async () => {
    if (!previewUrl) return;

    setError('');
    setSaving(true);

    try {
      await api.post('/patient/gamification/avatar', {
        ai_avatar_url: previewUrl,
        ai_avatar_prompt: generated?.ai_avatar_prompt || `${style} ${outfit} with ${companion}`,
      });

      await refreshHero();
      playVictorySound();
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
      });
      speak('avatar_saved');
      setTimeout(() => navigate('/world'), 1100);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save your hero avatar.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setVoiceMuted(next);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-100 via-violet-50 to-cyan-50 pb-12 text-slate-900">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 pt-5">
        <button
          type="button"
          onClick={() => {
            stopVoice();
            navigate('/world');
          }}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to House
        </button>

        <div className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm">
          <Wand2 className="h-4 w-4" />
          AI Hero Studio
        </div>
      </header>

      <main className="mx-auto mt-5 max-w-5xl space-y-6 px-5">
        <VoiceCompanionBar
          message={companionText}
          muted={muted}
          onToggleMute={handleToggleMute}
          onReplay={() => speak(lastVoiceKey, companionText)}
        />

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col items-center justify-between rounded-3xl border-4 border-white bg-white/95 p-6 shadow-xl lg:col-span-5">
            <div className="w-full text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" />
                Magic Mirror Preview
              </span>

              <div className="relative mx-auto mt-5 flex h-64 w-64 items-center justify-center overflow-hidden rounded-[2.2rem] border-4 border-indigo-100 bg-gradient-to-br from-indigo-100 via-sky-100 to-amber-100 shadow-inner">
                {previewUrl ? (
                  <motion.img
                    key={previewUrl}
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                    src={previewUrl}
                    alt="AI Hero Preview"
                    onLoad={() => setImageLoading(false)}
                    onError={handleImageError}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center px-6 text-center">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-cyan-500 text-5xl font-extrabold text-white shadow-lg">
                      {activeUser?.name?.charAt(0)?.toUpperCase() || 'H'}
                    </div>
                    <p className="mt-4 text-sm font-bold text-slate-600">
                      Pick your look and tap Create with AI!
                    </p>
                  </div>
                )}

                {(generating || imageLoading) && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-indigo-950/65 text-white backdrop-blur-sm">
                    <div className="h-12 w-12 animate-spin rounded-full border-4 border-amber-300 border-t-transparent" />
                    <p className="mt-3 text-sm font-extrabold">Painting your AI Hero...</p>
                  </div>
                )}
              </div>

              {generated && (
                <div className="mt-4 rounded-2xl bg-indigo-50/80 px-4 py-3">
                  <p className="text-lg font-extrabold text-indigo-700">
                    {generated.hero_title}
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-slate-600">
                    &ldquo;{generated.catchphrase}&rdquo;
                  </p>
                </div>
              )}
            </div>

            {error && (
              <div className="mt-4 w-full rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-center text-xs font-bold text-rose-600">
                {error}
              </div>
            )}

            <div className="mt-6 flex w-full flex-col gap-3">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                disabled={generating}
                onClick={handleGenerate}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 px-6 py-4 text-base font-extrabold text-white shadow-lg transition hover:brightness-105 disabled:opacity-60"
              >
                {generating ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  <Wand2 className="h-5 w-5" />
                )}
                {generated ? 'Generate Another Look' : 'Create Hero with AI'}
              </motion.button>

              {generated && (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  disabled={saving || imageLoading}
                  onClick={handleSaveAvatar}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3.5 text-base font-extrabold text-white shadow-md transition hover:bg-emerald-600 disabled:opacity-60"
                >
                  <Check className="h-5 w-5" />
                  {saving ? 'Saving to House...' : 'Save as My Hero'}
                </motion.button>
              )}
            </div>
          </div>

          <div className="space-y-5 rounded-3xl border-4 border-white bg-white/95 p-6 shadow-xl lg:col-span-7">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                1. Choose Art Style
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {STYLES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStyle(item.id)}
                    className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition ${
                      style === item.id
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200'
                    }`}
                  >
                    <span className="text-2xl">{item.badge}</span>
                    <span className="text-sm font-extrabold">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                2. Pick Hero Outfit
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {OUTFITS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOutfit(item.id)}
                    className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition ${
                      outfit === item.id
                        ? 'border-cyan-500 bg-cyan-50 text-cyan-950 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-cyan-200'
                    }`}
                  >
                    <span className="text-2xl">{item.badge}</span>
                    <span className="text-sm font-extrabold">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                3. Pick a Friendly Sidekick
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {COMPANIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCompanion(item.id)}
                    className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition ${
                      companion === item.id
                        ? 'border-amber-500 bg-amber-50 text-amber-950 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-amber-200'
                    }`}
                  >
                    <span className="text-2xl">{item.badge}</span>
                    <span className="text-sm font-extrabold">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                4. Secret Magic Detail (Optional)
              </label>
              <input
                type="text"
                maxLength={100}
                value={customIdea}
                onChange={(e) => setCustomIdea(e.target.value)}
                placeholder="e.g. cool sunglasses, curly hair, glowing sneakers"
                className="mt-2 w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-3.5 text-sm font-bold text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}