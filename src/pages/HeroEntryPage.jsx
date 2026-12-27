import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Delete, KeyRound, Lock, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useKidAuth } from '../context/KidAuthContext';
import InstallAppButton from '../components/InstallAppButton';

const AVATAR_COLORS = [
  'from-amber-400 to-orange-500',
  'from-sky-400 to-blue-600',
  'from-emerald-400 to-teal-600',
  'from-fuchsia-400 to-purple-600',
];

const NUMPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'];

export default function HeroEntryPage() {
  const {
    savedHeroes,
    loginWithCode,
    loginWithPin,
    setupPin,
    removeHeroFromDevice,
    resetFamilyDevice,
  } = useKidAuth();
  const navigate = useNavigate();

  const [view, setView] = useState(savedHeroes.length > 0 ? 'picker' : 'code');
  const [selectedHero, setSelectedHero] = useState(null);
  const [loginCode, setLoginCode] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleOpenPinForHero = (hero) => {
    setError('');
    setInfo('');
    setPin('');
    setSelectedHero(hero);

    if (!hero.has_pin) {
      setError('Please enter your Hero Code once to set up a 4-digit PIN.');
      setView('code');
      return;
    }

    setView('pin');
  };

  const handleCodeSubmit = async (e) => {
    e.preventDefault();
    if (!loginCode.trim()) return;

    setError('');
    setInfo('');
    setBusy(true);

    try {
      const result = await loginWithCode(loginCode);
      setLoginCode('');

      if (result.needsPinSetup) {
        setSelectedHero(result.profile);
        setPin('');
        setInfo(
          result.alreadyExisted
            ? 'Hero already added on this device — pick a 4-digit PIN!'
            : 'Now pick a secret 4-digit PIN to lock your hero!'
        );
        setView('setup-pin');
      } else {
        navigate('/world', { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid hero code. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handlePinDigit = async (digit) => {
    if (busy) return;
    setError('');

    if (digit === 'back') {
      setPin((prev) => prev.slice(0, -1));
      return;
    }

    if (pin.length >= 4) return;
    const nextPin = pin + digit;
    setPin(nextPin);

    if (nextPin.length === 4) {
      setBusy(true);
      try {
        if (view === 'setup-pin') {
          await setupPin(nextPin);
          navigate('/world', { replace: true });
        } else if (view === 'pin' && selectedHero) {
          const res = await loginWithPin(selectedHero, nextPin);
          if (res.ok) {
            navigate('/world', { replace: true });
          } else {
            setPin('');
            setError(res.message);
            if (res.codeExpired) {
              setView('code');
            }
          }
        }
      } catch (err) {
        setPin('');
        setError(err.response?.data?.message || 'Could not save PIN. Try again.');
      } finally {
        setBusy(false);
      }
    }
  };

  const handleRemove = (e, patientId) => {
    e.stopPropagation();
    removeHeroFromDevice(patientId);
    if (savedHeroes.length <= 1) {
      setView('code');
    }
  };

  const handleSwitchFamily = () => {
    resetFamilyDevice();
    setSelectedHero(null);
    setPin('');
    setError('');
    setInfo('');
    setView('code');
  };

  const renderHeader = () => {
    if (view === 'pin' && selectedHero) {
      return {
        title: `Hi, ${selectedHero.name}!`,
        subtitle: 'Enter your 4-digit secret PIN to start playing',
      };
    }
    if (view === 'setup-pin' && selectedHero) {
      return {
        title: `Create Your Secret PIN`,
        subtitle: `Pick 4 easy numbers for ${selectedHero.name}`,
      };
    }
    if (view === 'picker' && savedHeroes.length > 0) {
      return {
        title: 'Who Is Playing Today?',
        subtitle: 'Tap your hero icon to jump straight into Tawazun World',
      };
    }
    return {
      title: 'Hero Login',
      subtitle: 'Enter the secret hero code from your parent',
    };
  };

  const { title, subtitle } = renderHeader();

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-200 via-indigo-100 to-amber-100 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-3xl rounded-3xl bg-white/90 backdrop-blur-md shadow-xl p-8 border-4 border-white">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white shadow-lg mb-3">
            {view === 'pin' || view === 'setup-pin' ? (
              <Lock className="h-8 w-8" />
            ) : (
              <Sparkles className="h-9 w-9" />
            )}
          </div>
          <h1 className="text-3xl font-extrabold text-slate-800">{title}</h1>
          <p className="text-slate-500 mt-1">{subtitle}</p>
        </div>

        {info && (
          <div className="mb-5 rounded-2xl bg-sky-50 border border-sky-200 px-4 py-3 text-center text-sm font-semibold text-sky-700">
            {info}
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-center text-sm font-semibold text-rose-600">
            {error}
          </div>
        )}

        {/* VIEW 1: FAMILY HERO PICKER */}
        {view === 'picker' && savedHeroes.length > 0 && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
              {savedHeroes.map((hero, index) => {
                const color = AVATAR_COLORS[index % AVATAR_COLORS.length];
                return (
                  <div
                    key={hero.patient_id}
                    onClick={() => handleOpenPinForHero(hero)}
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
                      Level {hero.level}
                    </span>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfo('');
                  setView('code');
                }}
                className="rounded-3xl border-2 border-dashed border-slate-300 hover:border-sky-400 bg-white/60 hover:bg-sky-50 p-5 flex flex-col items-center justify-center transition-all hover:-translate-y-1 min-h-[190px]"
              >
                <div className="h-20 w-20 rounded-full bg-sky-100 flex items-center justify-center text-sky-600">
                  <Plus className="h-10 w-10" />
                </div>
                <span className="mt-3 text-base font-bold text-slate-700">Add Sibling</span>
              </button>
            </div>

            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={handleSwitchFamily}
                className="text-xs font-bold text-slate-400 hover:text-rose-500 transition-colors"
              >
                Not your family? Clear heroes from this device
              </button>
            </div>
          </>
        )}

        {/* VIEW 2 & 3: KID PIN ENTRY / SETUP NUMPAD */}
        {(view === 'pin' || view === 'setup-pin') && (
          <div className="max-w-xs mx-auto">
            {/* 4 PIN Dots */}
            <div className="flex justify-center gap-4 mb-6">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`h-5 w-5 rounded-full border-2 transition-all ${
                    pin.length > idx
                      ? 'bg-amber-500 border-amber-500 scale-110'
                      : 'bg-slate-100 border-slate-300'
                  }`}
                />
              ))}
            </div>

            {/* Friendly Numpad */}
            <div className="grid grid-cols-3 gap-3">
              {NUMPAD_KEYS.map((key, idx) => {
                if (key === '') return <div key={idx} />;
                if (key === 'back') {
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={busy || pin.length === 0}
                      onClick={() => handlePinDigit('back')}
                      className="h-16 rounded-2xl bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-600 flex items-center justify-center transition-colors disabled:opacity-40"
                    >
                      <Delete className="h-6 w-6" />
                    </button>
                  );
                }
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={busy}
                    onClick={() => handlePinDigit(key)}
                    className="h-16 rounded-2xl bg-slate-50 hover:bg-amber-100 active:scale-95 border-2 border-slate-200 hover:border-amber-400 text-2xl font-extrabold text-slate-800 transition-all"
                  >
                    {key}
                  </button>
                );
              })}
            </div>

            {view === 'pin' && (
              <div className="mt-6 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setPin('');
                    setView('picker');
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Heroes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setPin('');
                    setInfo('Ask your parent for the Hero Code to sign in.');
                    setView('code');
                  }}
                  className="text-xs font-bold text-slate-400 hover:text-sky-600 py-1"
                >
                  Forgot PIN? Use Hero Code
                </button>
              </div>
            )}
          </div>
        )}

        {/* VIEW 4: HERO CODE FORM */}
        {view === 'code' && (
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
                  placeholder="TWZ-ABC123"
                  autoFocus
                  required
                  className="w-full rounded-2xl border-2 border-slate-200 focus:border-amber-400 focus:outline-none pl-12 pr-4 py-4 text-center text-2xl font-extrabold tracking-widest text-slate-800 uppercase"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white font-extrabold text-lg py-4 shadow-lg transition-all disabled:opacity-60"
            >
              {busy ? 'Entering World...' : 'Start Adventure'}
            </button>

            {savedHeroes.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfo('');
                  setView('picker');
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
      <InstallAppButton />
    </div>
  );
}