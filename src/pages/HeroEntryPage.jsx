import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useKidAuth } from '../context/KidAuthContext';
import InstallAppButton from '../components/InstallAppButton';

const AVATAR_COLORS = [
  'from-amber-400 to-orange-500',
  'from-sky-400 to-blue-600',
  'from-emerald-400 to-teal-600',
  'from-fuchsia-400 to-purple-600',
];

export default function HeroEntryPage() {
  const { savedHeroes, loginWithCode, selectSavedHero, removeHeroFromDevice } = useKidAuth();
  const navigate = useNavigate();

  const [showCodeForm, setShowCodeForm] = useState(savedHeroes.length === 0);
  const [loginCode, setLoginCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectingId, setSelectingId] = useState(null);
  const [error, setError] = useState('');

  const handleSelectHero = async (hero) => {
    setError('');
    setSelectingId(hero.patient_id);

    const result = await selectSavedHero(hero);
    setSelectingId(null);

    if (result.ok) {
      navigate('/world', { replace: true });
    } else {
      setError('Session expired for this hero. Please enter the hero code again.');
      setShowCodeForm(true);
    }
  };

  const handleCodeSubmit = async (e) => {
    e.preventDefault();
    if (!loginCode.trim()) return;

    setError('');
    setSubmitting(true);

    try {
      await loginWithCode(loginCode);
      navigate('/world', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid hero code. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = (e, patientId) => {
    e.stopPropagation();
    removeHeroFromDevice(patientId);
    if (savedHeroes.length <= 1) {
      setShowCodeForm(true);
    }
  };

  const isPickerView = savedHeroes.length > 0 && !showCodeForm;

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-200 via-indigo-100 to-amber-100 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-3xl rounded-3xl bg-white/90 backdrop-blur-md shadow-xl p-8 border-4 border-white">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white shadow-lg mb-3">
            <Sparkles className="h-9 w-9" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-800">
            {isPickerView ? 'Who Is Playing Today?' : 'Hero Login'}
          </h1>
          <p className="text-slate-500 mt-1">
            {isPickerView
              ? 'Tap your hero icon to jump straight into Tawazun World'
              : 'Enter the secret hero code from your parent'}
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-center text-sm font-medium text-rose-600">
            {error}
          </div>
        )}

        {isPickerView ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
            {savedHeroes.map((hero, index) => {
              const color = AVATAR_COLORS[index % AVATAR_COLORS.length];
              const isBusy = selectingId === hero.patient_id;

              return (
                <div
                  key={hero.patient_id}
                  onClick={() => !isBusy && handleSelectHero(hero)}
                  className="group relative cursor-pointer rounded-3xl bg-slate-50 hover:bg-amber-50 border-2 border-slate-200 hover:border-amber-400 p-5 flex flex-col items-center transition-all hover:-translate-y-1 shadow-sm hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={(e) => handleRemove(e, hero.patient_id)}
                    className="absolute top-3 right-3 rounded-full p-1.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label="Remove hero from device"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>

                  {hero.avatar_url ? (
                    <img
                      src={hero.avatar_url}
                      alt={hero.name}
                      className="h-24 w-24 rounded-full object-cover border-4 border-white shadow-md"
                    />
                  ) : (
                    <div
                      className={`h-24 w-24 rounded-full bg-gradient-to-br ${color} flex items-center justify-center text-white text-4xl font-extrabold border-4 border-white shadow-md`}
                    >
                      {hero.name.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <span className="mt-3 text-lg font-bold text-slate-800 truncate max-w-full">
                    {hero.name}
                  </span>

                  <span className="mt-1 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-700">
                    {isBusy ? 'Loading...' : `Level ${hero.level}`}
                  </span>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setError('');
                setShowCodeForm(true);
              }}
              className="rounded-3xl border-2 border-dashed border-slate-300 hover:border-sky-400 bg-white/60 hover:bg-sky-50 p-5 flex flex-col items-center justify-center transition-all hover:-translate-y-1 min-h-[190px]"
            >
              <div className="h-20 w-20 rounded-full bg-sky-100 flex items-center justify-center text-sky-600">
                <Plus className="h-10 w-10" />
              </div>
              <span className="mt-3 text-base font-bold text-slate-700">Add Hero</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleCodeSubmit} className="max-w-md mx-auto space-y-5">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Hero Code
              </label>
              <div className="relative">
                <KeyRound className="h-5 w-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={loginCode}
                  onChange={(e) => setLoginCode(e.target.value.toUpperCase())}
                  placeholder="HERO-1234"
                  autoFocus
                  required
                  className="w-full rounded-2xl border-2 border-slate-200 focus:border-amber-400 focus:outline-none pl-12 pr-4 py-4 text-center text-2xl font-extrabold tracking-widest text-slate-800 uppercase"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white font-extrabold text-lg py-4 shadow-lg transition-all disabled:opacity-60"
            >
              {submitting ? 'Entering World...' : 'Start Adventure'}
            </button>

            {savedHeroes.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setShowCodeForm(false);
                }}
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Saved Heroes
              </button>
            )}
          </form>
        )}
      </div>
      <InstallAppButton/>
    </div>
  );
}