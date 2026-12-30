import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Sparkles, Wand2, Zap } from 'lucide-react';
import api from '../api/axios';
import { EYE_COLORS, FANTASY_OUTFITS, GENDERS, HAIR_COLORS } from '../game/constants';
import { generateLocalFallbackSprite, renderRpgHeroSprite } from '../game/spriteProcessor';

const AI_XP_STEP = 500;

function computeFallbackQuota(totalXp = 0) {
  const safeXp = Math.max(0, Number(totalXp) || 0);
  const earned = Math.floor(safeXp / AI_XP_STEP);
  const nextMilestoneXp = (earned + 1) * AI_XP_STEP;

  return {
    xp_step: AI_XP_STEP,
    total_xp: safeXp,
    earned,
    used: 0,
    remaining: earned,
    can_generate: earned > 0,
    next_milestone_xp: nextMilestoneXp,
    xp_needed: Math.max(0, nextMilestoneXp - safeXp),
  };
}

export default function AiAvatarCreator({
  isFirstTime = false,
  totalXp = 0,
  aiQuota = null,
  onQuotaChange,
  onSaved,
  onCancel,
}) {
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
  const [quota, setQuota] = useState(() => aiQuota || computeFallbackQuota(totalXp));
  const [loadingAi, setLoadingAi] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setQuota(aiQuota || computeFallbackQuota(totalXp));
  }, [aiQuota, totalXp]);

  const xpStep = quota?.xp_step || AI_XP_STEP;
  const currentXp = quota?.total_xp ?? totalXp;
  const remainingTokens = quota?.remaining ?? 0;
  const canUseAi = Boolean(quota?.can_generate ?? remainingTokens > 0);
  const xpNeeded = quota?.xp_needed ?? Math.max(0, xpStep - (currentXp % xpStep));
  const nextMilestone = quota?.next_milestone_xp ?? (Math.floor(currentXp / xpStep) + 1) * xpStep;
  const progressIntoStep = Math.min(100, Math.round(((currentXp % xpStep) / xpStep) * 100));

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
    if (!canUseAi) {
      setError(`Earn ${xpNeeded} more XP to unlock your next AI Hero Design token!`);
      return;
    }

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

      if (data.ai_avatar_quota) {
        setQuota(data.ai_avatar_quota);
        onQuotaChange?.(data.ai_avatar_quota);
      }
    } catch (err) {
      const resData = err.response?.data;
      if (resData?.ai_avatar_quota) {
        setQuota(resData.ai_avatar_quota);
        onQuotaChange?.(resData.ai_avatar_quota);
      }
      setError(resData?.message || 'Could not reach AI designer. Try again.');
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border-4 border-white bg-white p-6 text-left text-slate-900 shadow-2xl">
      <div className="mb-4 text-center">
        <h2 className="text-2xl font-extrabold text-slate-900">
          {isFirstTime ? 'Design Your RPG Hero' : 'Magic Mirror — RPG Hero Studio'}
        </h2>
        <p className="mt-1 text-sm font-semibold text-slate-500">
          Customize your character freely anytime, or spend an AI Token earned every {xpStep} XP.
        </p>
      </div>

      <div
        className={`mb-5 rounded-2xl border-2 p-3.5 ${
          canUseAi
            ? 'border-indigo-200 bg-gradient-to-r from-indigo-50 via-violet-50 to-cyan-50'
            : 'border-amber-200 bg-amber-50/70'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
          <span className="inline-flex items-center gap-1.5 text-slate-800">
            {canUseAi ? (
              <Sparkles className="h-4 w-4 text-indigo-600" />
            ) : (
              <Lock className="h-4 w-4 text-amber-600" />
            )}
            {canUseAi
              ? `${remainingTokens} AI Design Token${remainingTokens > 1 ? 's' : ''} Available`
              : `AI Designer Locked — Earn ${xpNeeded} more XP`}
          </span>

          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700 shadow-sm">
            <Zap className="h-3 w-3 fill-amber-400 text-amber-500" />
            Next Token at {nextMilestone} XP
          </span>
        </div>

        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/90">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              canUseAi
                ? 'bg-gradient-to-r from-indigo-500 to-cyan-500'
                : 'bg-gradient-to-r from-amber-400 to-orange-500'
            }`}
            style={{ width: `${Math.max(4, progressIntoStep)}%` }}
          />
        </div>

        <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
          {canUseAi
            ? 'Generating with AI uses 1 token. You can preview and save your new hero immediately.'
            : 'You unlock 1 AI Design Token every 500 XP. Manual hero customization below is always free.'}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-12">
        <div className="space-y-4 md:col-span-7">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                AI Prompt (Every {xpStep} XP)
              </p>
              {!canUseAi && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                  <Lock className="h-3 w-3" />
                  Locked
                </span>
              )}
            </div>
            <textarea
              rows={2}
              maxLength={280}
              disabled={!canUseAi || loadingAi}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder={
                canUseAi
                  ? 'e.g. cyber cat ninja with neon green cape, or ice princess with crown and magic wand'
                  : `Reach ${nextMilestone} XP to unlock custom AI hero prompts`
              }
              className="w-full resize-none rounded-2xl border-2 border-indigo-200 bg-indigo-50/40 px-3.5 py-2.5 text-sm font-bold text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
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
              disabled={!canUseAi || loadingAi || saving}
              onClick={handleGenerateWithAi}
              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-extrabold shadow-md transition ${
                canUseAi
                  ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 text-white hover:brightness-105 disabled:opacity-60'
                  : 'cursor-not-allowed bg-slate-200 text-slate-500 shadow-none'
              }`}
            >
              {canUseAi ? (
                <>
                  <Wand2 className="h-4 w-4" />
                  {loadingAi ? 'Designing...' : `Generate with AI (${remainingTokens} left)`}
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  Unlock AI at {nextMilestone} XP
                </>
              )}
            </button>

            <button
              type="button"
              disabled={loadingAi || saving}
              onClick={() => persistAndFinish(previewDataUrl, lastPrompt || JSON.stringify(config))}
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-md hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : isFirstTime ? 'Save & Enter House' : 'Save Hero Look'}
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