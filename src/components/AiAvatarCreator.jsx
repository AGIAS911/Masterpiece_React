import { useState } from 'react';
import { motion } from 'framer-motion';
import api from '../api/axios';
import { EYE_COLORS, FANTASY_OUTFITS, GENDERS, HAIR_COLORS } from '../game/constants';
import { generateLocalFallbackSprite, renderRpgHeroSprite } from '../game/spriteProcessor';

export default function AiAvatarCreator({ isFirstTime = false, onSaved, onCancel }) {
  const [config, setConfig] = useState({
    gender: 'boy',
    hair_color: 'black',
    eye_color: 'blue',
    outfit: 'wizard',
  });
  const [customPrompt, setCustomPrompt] = useState('');
  const [heroTitle, setHeroTitle] = useState('');
  const [previewDataUrl, setPreviewDataUrl] = useState(() =>
    generateLocalFallbackSprite({
      gender: 'boy',
      hair_color: 'black',
      eye_color: 'blue',
      outfit: 'wizard',
    })
  );
  const [lastPrompt, setLastPrompt] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateConfig = (next) => {
    setConfig(next);
    setHeroTitle('');
    setPreviewDataUrl(generateLocalFallbackSprite(next));
  };

  const persistAndFinish = async (dataUrl, promptText) => {
    setSaving(true);
    setError('');
    try {
      const { data } = await api.post('/patient/gamification/avatar', {
        avatar_base64: dataUrl,
        ai_avatar_prompt: promptText,
      });
      const savedUrl = data?.gamification?.ai_avatar_url || dataUrl;
      onSaved(savedUrl, dataUrl);
    } catch {
      onSaved(dataUrl, dataUrl);
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateWithAi = async () => {
    setError('');
    setLoadingAi(true);
    try {
      const { data } = await api.post('/ai/hero-avatar', {
        gender: config.gender,
        hair_color: config.hair_color,
        eye_color: config.eye_color,
        outfit: config.outfit,
        custom_prompt: customPrompt.trim() || null,
      });

      const spriteUrl = renderRpgHeroSprite(data.rpg_dna);
      setPreviewDataUrl(spriteUrl);
      setHeroTitle(data.hero_title || '');
      setLastPrompt(data.ai_avatar_prompt || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reach AI designer. Try again.');
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border-4 border-white bg-white p-6 text-slate-900 shadow-2xl">
      <div className="mb-5 text-center">
        <h2 className="text-2xl font-extrabold text-slate-900">
          {isFirstTime ? '✨ Design Your RPG Hero!' : '🪞 Magic Mirror — RPG Hero Studio'}
        </h2>
        <p className="mt-1 text-sm font-semibold text-slate-500">
          Write any hero idea for AI or customize your RPG character manually!
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-12">
        <div className="space-y-4 md:col-span-7">
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-indigo-600">
              AI Prompt (Describe Any Hero)
            </p>
            <textarea
              rows={2}
              maxLength={280}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="e.g. cyber cat ninja with neon green cape, or ice princess with crown and magic wand"
              className="w-full resize-none rounded-2xl border-2 border-indigo-200 bg-indigo-50/40 px-3.5 py-2.5 text-sm font-bold text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-indigo-600">
              1. Character
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {GENDERS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => updateConfig({ ...config, gender: g.id })}
                  className={`flex items-center justify-center gap-2 rounded-2xl border-2 py-2.5 text-sm font-extrabold transition ${
                    config.gender === g.id
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <span className="text-xl">{g.icon}</span>
                  <span>{g.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-indigo-600">
              2. Hair Color
            </p>
            <div className="flex flex-wrap gap-2">
              {HAIR_COLORS.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => updateConfig({ ...config, hair_color: h.id })}
                  className={`inline-flex items-center gap-2 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
                    config.hair_color === h.id
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <span className="h-3.5 w-3.5 rounded-full border border-slate-300" style={{ background: h.hex }} />
                  {h.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-indigo-600">
              3. Eye Color
            </p>
            <div className="flex flex-wrap gap-2">
              {EYE_COLORS.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => updateConfig({ ...config, eye_color: e.id })}
                  className={`inline-flex items-center gap-2 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
                    config.eye_color === e.id
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <span className="h-3.5 w-3.5 rounded-full border border-slate-300" style={{ background: e.hex }} />
                  {e.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-indigo-600">
              4. Fantasy Outfit
            </p>
            <div className="grid grid-cols-3 gap-2">
              {FANTASY_OUTFITS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => updateConfig({ ...config, outfit: o.id })}
                  className={`flex flex-col items-center gap-1 rounded-2xl border-2 py-2.5 text-xs font-extrabold transition ${
                    config.outfit === o.id
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <span className="text-2xl">{o.icon}</span>
                  <span>{o.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between rounded-2xl border-2 border-indigo-100 bg-gradient-to-b from-indigo-50 to-sky-50 p-4 md:col-span-5">
          <span className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-indigo-600 shadow-sm">
            {heroTitle || 'RPG Sprite Preview'}
          </span>

          <div className="my-4 flex h-48 w-48 items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-white/75">
            {loadingAi ? (
              <div className="flex flex-col items-center gap-2">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
                <span className="text-xs font-extrabold text-indigo-700">AI Designing RPG Hero...</span>
              </div>
            ) : (
              <motion.img
                key={previewDataUrl}
                initial={{ scale: 0.82, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                src={previewDataUrl}
                alt="RPG Hero"
                className="h-44 w-44 object-contain drop-shadow-md"
              />
            )}
          </div>

          {error && (
            <p className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-bold text-rose-600">
              {error}
            </p>
          )}

          <div className="flex w-full flex-col gap-2">
            <button
              type="button"
              disabled={loadingAi || saving}
              onClick={handleGenerateWithAi}
              className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 py-3 text-sm font-extrabold text-white shadow-md hover:brightness-105 disabled:opacity-60"
            >
              {loadingAi ? 'Designing...' : '✨ Generate RPG Hero with AI'}
            </button>

            <button
              type="button"
              disabled={loadingAi || saving}
              onClick={() => persistAndFinish(previewDataUrl, lastPrompt || JSON.stringify(config))}
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-md hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : '✅ Save & Enter House'}
            </button>

            {!isFirstTime && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="w-full rounded-xl bg-slate-200 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-300"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}