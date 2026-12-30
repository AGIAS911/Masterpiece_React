import { useState } from 'react';
import { Check, Lock, Sparkles, X } from 'lucide-react';
import { COMPANIONS_CATALOG } from '../game/companion3DBuilder';

const ICONS = {
  labib_bot: '🤖',
  star_owl: '🦉',
  emerald_fox: '🦊',
  crystal_wolf: '🐺',
  sky_griffin: '🦅',
  solar_phoenix: '🔥',
  cosmic_dragon: '🐉',
};

export default function CompanionModal({
  open,
  onClose,
  totalXp = 0,
  selectedCompanion = 'labib_bot',
  companions = [],
  onSelectCompanion,
}) {
  const [savingKey, setSavingKey] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;

  const list = COMPANIONS_CATALOG.map((item) => {
    const fromApi = companions.find((c) => c.key === item.key);
    const requiredXp = fromApi?.required_xp ?? item.required_xp;
    const unlocked = fromApi ? Boolean(fromApi.unlocked) : totalXp >= requiredXp;
    const isSelected = selectedCompanion === item.key;

    return {
      ...item,
      required_xp: requiredXp,
      unlocked,
      is_selected: isSelected,
      xp_remaining: Math.max(0, requiredXp - totalXp),
    };
  });

  const nextLocked = list.find((c) => !c.unlocked) || null;
  const maxXp = 3500;
  const overallProgress = Math.min(100, Math.round((totalXp / maxXp) * 100));

  const handleEquip = async (companion) => {
    if (!companion.unlocked || companion.is_selected || savingKey) return;
    setErrorMsg('');
    setSavingKey(companion.key);
    try {
      await onSelectCompanion(companion.key);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to switch companion.');
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] border-4 border-white bg-gradient-to-b from-indigo-50 via-white to-sky-50 shadow-2xl">
        <div className="flex items-center justify-between border-b border-indigo-100 bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 text-2xl">
              🐉
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight sm:text-xl">Hero Companions</h2>
              <p className="text-xs font-semibold text-indigo-100">
                Earn XP to unlock mythical creatures that fly beside you in the 3D Mansion.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-indigo-100 bg-white/80 px-6 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
            <span className="inline-flex items-center gap-1.5 text-indigo-700">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Your Hero XP: {totalXp} / {maxXp} XP
            </span>
            <span className="text-slate-500">
              {nextLocked
                ? `${nextLocked.xp_remaining} XP until ${nextLocked.name}`
                : 'All Legendary Companions Unlocked!'}
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-indigo-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-400 transition-all duration-500"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>

        {errorMsg ? (
          <div className="mx-6 mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700">
            {errorMsg}
          </div>
        ) : null}

        <div className="grid gap-4 overflow-y-auto p-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => {
            const progress = c.required_xp > 0
              ? Math.min(100, Math.round((totalXp / c.required_xp) * 100))
              : 100;

            return (
              <div
                key={c.key}
                className={`flex flex-col justify-between rounded-3xl border-2 p-4 transition ${
                  c.is_selected
                    ? 'border-indigo-500 bg-indigo-50/70 shadow-md shadow-indigo-100'
                    : c.unlocked
                      ? 'border-slate-200 bg-white hover:border-indigo-300'
                      : 'border-slate-200/80 bg-slate-50/80 opacity-85'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className="flex h-14 w-14 items-center justify-center rounded-2xl text-3xl shadow-inner"
                      style={{ backgroundColor: `${c.accent}20` }}
                    >
                      {ICONS[c.key] || '✨'}
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${c.badgeClass}`}>
                      {c.rarity}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-black text-slate-900">{c.name}</h3>
                  <p className="mt-1 text-xs font-medium leading-relaxed text-slate-500">
                    {c.description}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-extrabold">
                    <span className="text-slate-500">Unlock at {c.required_xp} XP</span>
                    <span className={c.unlocked ? 'text-emerald-600' : 'text-amber-600'}>
                      {c.unlocked ? 'Unlocked' : `${c.xp_remaining} XP left`}
                    </span>
                  </div>

                  {!c.unlocked ? (
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  ) : null}

                  <button
                    type="button"
                    disabled={!c.unlocked || c.is_selected || savingKey === c.key}
                    onClick={() => handleEquip(c)}
                    className={`flex w-full items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-extrabold transition ${
                      c.is_selected
                        ? 'bg-emerald-600 text-white'
                        : c.unlocked
                          ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                          : 'cursor-not-allowed bg-slate-200 text-slate-500'
                    }`}
                  >
                    {c.is_selected ? (
                      <>
                        <Check className="h-4 w-4" />
                        Flying With You
                      </>
                    ) : c.unlocked ? (
                      savingKey === c.key ? 'Switching...' : 'Equip Companion'
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        Locked ({c.required_xp} XP)
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}