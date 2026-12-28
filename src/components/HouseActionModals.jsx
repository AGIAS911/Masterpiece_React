import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Camera,
  Check,
  Gift,
  Lock,
  ShoppingBag,
  Sparkles,
  Syringe,
  Utensils,
  X,
} from 'lucide-react';
import api from '../api/axios';

const ROOM_ITEMS = [
  { key: 'plant_pot', name: 'Sunny Plant', emoji: '🪴', requiredLevel: 1 },
  { key: 'star_lamp', name: 'Star Lamp', emoji: '💡', requiredLevel: 1 },
  { key: 'hero_poster', name: 'Space Poster', emoji: '🚀', requiredLevel: 2 },
  { key: 'trophy_cup', name: 'Gold Trophy', emoji: '🏆', requiredLevel: 2 },
  { key: 'pet_cushion', name: 'Cat Buddy', emoji: '🐱', requiredLevel: 3 },
  { key: 'boombox', name: 'Music Box', emoji: '📻', requiredLevel: 4 },
];

const QUICK_MEALS = [
  { food_name: 'Apple & Peanut Butter', meal_type: 'snack', calories: 180, carbs_grams: 22, emoji: '🍎' },
  { food_name: 'Grilled Chicken & Salad', meal_type: 'lunch', calories: 360, carbs_grams: 18, emoji: '🥗' },
  { food_name: 'Oatmeal with Berries', meal_type: 'breakfast', calories: 250, carbs_grams: 38, emoji: '🥣' },
  { food_name: 'Cheese Sandwich & Cucumber', meal_type: 'dinner', calories: 290, carbs_grams: 30, emoji: '🥪' },
];

export default function HouseActionModals({
  activeModal,
  onClose,
  onSuccess,
  level,
  unlockedItems,
  unclaimedGifts,
  onClaimGift,
  claimingGiftId,
}) {
  const [readingValue, setReadingValue] = useState('115');
  const [measurementTime, setMeasurementTime] = useState('before_meal');
  const [insulinType, setInsulinType] = useState('rapid');
  const [insulinUnits, setInsulinUnits] = useState('4');
 

  const [mealType, setMealType] = useState('lunch');
  const [foodText, setFoodText] = useState('');
  const [mealImage, setMealImage] = useState(null);
  const [aiMealResult, setAiMealResult] = useState(null);
  const [aiMealMeta, setAiMealMeta] = useState(null);
  const [confirmingMeal, setConfirmingMeal] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!activeModal) return null;

  const resetAndClose = () => {
    setError('');
    setAiMealResult(null);
    setAiMealMeta(null);
    setConfirmingMeal(false);
    setMealImage(null);
    setFoodText('');
    onClose();
  };

  const handleGlucoseSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/patient/glucose-logs', {
        reading_value: Number(readingValue),
        measurement_time: measurementTime,
      });
      await onSuccess(`Glucose logged! +${data?.gamification?.points_earned || 15} XP`, data?.gamification?.leveled_up);
      resetAndClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save glucose reading.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInsulinSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/patient/insulin-logs', {
        insulin_type: insulinType,
        units: Number(insulinUnits),
      });
      await onSuccess(`Insulin dose logged! +${data?.gamification?.points_earned || 15} XP`, data?.gamification?.leveled_up);
      resetAndClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save insulin dose.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWeightSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/patient/weight-logs', {
        weight: Number(weightValue),
      });
      await onSuccess(`Weight updated! +${data?.gamification?.points_earned || 20} XP`, data?.gamification?.leveled_up);
      resetAndClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save weight.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickMeal = async (meal) => {
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/patient/meal-logs', {
        meal_type: meal.meal_type,
        food_name: meal.food_name,
        calories: meal.calories,
        carbs_grams: meal.carbs_grams,
        input_source: 'quick_list',
      });
      await onSuccess(`Yum! ${meal.food_name} logged! +${data?.gamification?.points_earned || 10} XP`, data?.gamification?.leveled_up);
      resetAndClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not log quick meal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAiMealSubmit = async (e) => {
    e.preventDefault();
    if (!foodText.trim() && !mealImage) {
      setError('Type a meal or upload a meal photo first.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('meal_type', mealType);
      formData.append('language', 'en');
      formData.append('auto_save', '0');
      if (foodText.trim()) formData.append('food_text', foodText.trim());
      if (mealImage) formData.append('image', mealImage);

      const { data } = await api.post('/ai/analyze-meal', formData, {
        timeout: 60000,
      });

      setAiMealResult(data.analysis);
      setAiMealMeta(
        data.meal_meta || {
          meal_type: mealType,
          input_source: mealImage ? 'image' : 'text',
          image_url: null,
        }
      );
    } catch (err) {
      setError(err.response?.data?.message || 'AI meal scan failed. Check your connection or daily limit.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmAiMeal = async () => {
    if (!aiMealResult || confirmingMeal) return;

    setError('');
    setConfirmingMeal(true);
    try {
      const { data } = await api.post('/ai/confirm-meal', {
        meal_type: aiMealMeta?.meal_type || mealType,
        food_name: aiMealResult.food_name,
        calories: aiMealResult.calories ?? 0,
        carbs_grams: aiMealResult.carbs_grams ?? 0,
        sugar_grams: aiMealResult.sugar_grams ?? 0,
        glycemic_index: aiMealResult.glycemic_index ?? null,
        input_source: aiMealMeta?.input_source || (mealImage ? 'image' : 'text'),
        image_url: aiMealMeta?.image_url || null,
        ai_advice: aiMealResult.ai_advice || null,
      });

      await onSuccess(
        `Meal confirmed: ${aiMealResult.food_name}! +${data?.gamification?.points_earned || 10} XP`,
        data?.gamification?.leveled_up
      );
      resetAndClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not confirm and save this meal.');
    } finally {
      setConfirmingMeal(false);
    }
  };

  const handleUnlockDecor = async (item) => {
    setError('');
    setSubmitting(true);
    try {
      await api.post('/patient/gamification/unlock-item', {
        item_key: item.key,
        required_level: item.requiredLevel,
      });
      await onSuccess(`${item.name} placed in your Hero House!`, false);
    } catch (err) {
      setError(err.response?.data?.message || 'Cannot unlock this item yet.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={resetAndClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border-4 border-white bg-white p-6 text-slate-900 shadow-2xl"
      >
        <button
          type="button"
          onClick={resetAndClose}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
        >
          <X className="h-5 w-5" />
        </button>

        {error && (
          <div className="mb-4 mt-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-600">
            {error}
          </div>
        )}

        {activeModal === 'glucose' && (
          <form onSubmit={handleGlucoseSubmit} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
                <Activity className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Log Blood Sugar</h3>
                <p className="text-xs font-bold text-slate-500">Earn +15 XP for every check</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase text-slate-600">
                Reading (mg/dL)
              </label>
              <input
                type="number"
                min="20"
                max="700"
                required
                value={readingValue}
                onChange={(e) => setReadingValue(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border-2 border-slate-200 px-4 py-3 text-2xl font-extrabold text-indigo-700 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase text-slate-600">
                When?
              </label>
              <select
                value={measurementTime}
                onChange={(e) => setMeasurementTime(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border-2 border-slate-200 px-4 py-3 text-sm font-bold text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                <option value="fasting">Morning Fasting</option>
                <option value="before_meal">Before Meal</option>
                <option value="after_meal">After Meal</option>
                <option value="bedtime">Bedtime</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-indigo-600 py-3.5 text-base font-extrabold text-white shadow-md hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Sugar Check (+15 XP)'}
            </button>
          </form>
        )}

        {activeModal === 'insulin' && (
          <form onSubmit={handleInsulinSubmit} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-100 text-cyan-600">
                <Syringe className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Log Insulin Dose</h3>
                <p className="text-xs font-bold text-slate-500">Earn +15 XP for staying balanced</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase text-slate-600">
                Insulin Type
              </label>
              <select
                value={insulinType}
                onChange={(e) => setInsulinType(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border-2 border-slate-200 px-4 py-3 text-sm font-bold text-slate-800"
              >
                <option value="rapid">Rapid (Mealtime)</option>
                <option value="basal">Basal (Long-Acting)</option>
                <option value="premixed">Premixed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase text-slate-600">
                Units
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="200"
                required
                value={insulinUnits}
                onChange={(e) => setInsulinUnits(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border-2 border-slate-200 px-4 py-3 text-2xl font-extrabold text-cyan-700"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-cyan-600 py-3.5 text-base font-extrabold text-white shadow-md hover:bg-cyan-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Dose (+15 XP)'}
            </button>
          </form>
        )}


        {activeModal === 'quick_meal' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                <Utensils className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Smart Fridge Snacks</h3>
                <p className="text-xs font-bold text-slate-500">Tap a healthy meal to log (+10 XP)</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {QUICK_MEALS.map((meal) => (
                <button
                  key={meal.food_name}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickMeal(meal)}
                  className="flex flex-col items-start rounded-2xl border-2 border-emerald-100 bg-emerald-50/60 p-4 text-left transition hover:border-emerald-400 disabled:opacity-60"
                >
                  <span className="text-3xl">{meal.emoji}</span>
                  <span className="mt-2 text-sm font-extrabold text-slate-900">{meal.food_name}</span>
                  <span className="mt-0.5 text-xs font-bold text-emerald-700">
                    {meal.calories} kcal &middot; {meal.carbs_grams}g carbs
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeModal === 'ai_meal' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
                <Camera className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Gemini AI Food Scanner</h3>
                <p className="text-xs font-bold text-slate-500">
                  Check a meal first, then confirm if you ate it (+10 XP)
                </p>
              </div>
            </div>

            {aiMealResult ? (
              <div className="space-y-4 rounded-2xl border-2 border-indigo-100 bg-indigo-50/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-lg font-extrabold text-slate-900">{aiMealResult.food_name}</p>
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-extrabold uppercase text-white ${
                      aiMealResult.safety_badge === 'red'
                        ? 'bg-rose-500'
                        : aiMealResult.safety_badge === 'yellow'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                  >
                    {aiMealResult.safety_badge || 'green'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-white p-2.5">
                    <p className="text-[11px] font-bold text-slate-500">Calories</p>
                    <p className="text-base font-extrabold text-slate-900">{aiMealResult.calories}</p>
                  </div>
                  <div className="rounded-xl bg-white p-2.5">
                    <p className="text-[11px] font-bold text-slate-500">Carbs</p>
                    <p className="text-base font-extrabold text-slate-900">{aiMealResult.carbs_grams}g</p>
                  </div>
                  <div className="rounded-xl bg-white p-2.5">
                    <p className="text-[11px] font-bold text-slate-500">Sugar</p>
                    <p className="text-base font-extrabold text-slate-900">{aiMealResult.sugar_grams}g</p>
                  </div>
                </div>

                <p className="text-sm font-bold text-indigo-900">{aiMealResult.ai_advice}</p>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    disabled={confirmingMeal}
                    onClick={handleConfirmAiMeal}
                    className="flex-1 rounded-2xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-md hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {confirmingMeal ? 'Logging Meal...' : 'Confirm & Log Meal (+10 XP)'}
                  </button>

                  <button
                    type="button"
                    disabled={confirmingMeal}
                    onClick={() => {
                      setAiMealResult(null);
                      setAiMealMeta(null);
                      setMealImage(null);
                      setFoodText('');
                      setError('');
                    }}
                    className="rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-sm font-extrabold text-slate-600 hover:bg-slate-50"
                  >
                    Just Checking
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAiMealSubmit} className="space-y-3.5">
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value)}
                  className="w-full rounded-2xl border-2 border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-800"
                >
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="dinner">Dinner</option>
                  <option value="snack">Snack</option>
                </select>

                <input
                  type="text"
                  value={foodText}
                  onChange={(e) => setFoodText(e.target.value)}
                  placeholder="What did you eat? e.g. Rice and chicken"
                  className="w-full rounded-2xl border-2 border-slate-200 px-4 py-3 text-sm font-bold text-slate-800"
                />

                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/50 px-4 py-4 text-sm font-extrabold text-indigo-700 hover:bg-indigo-50">
                  <Sparkles className="h-5 w-5" />
                  <span>{mealImage ? mealImage.name : 'Or Choose a Meal Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setMealImage(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 py-3.5 text-base font-extrabold text-white shadow-md disabled:opacity-60"
                >
                  {submitting ? 'Gemini is Analyzing...' : 'Check Meal with AI'}
                </button>
              </form>
            )}
          </div>
        )}

        {activeModal === 'decor' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">House Decor Shop</h3>
                <p className="text-xs font-bold text-slate-500">Unlock items to decorate your Hero Room</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {ROOM_ITEMS.map((item) => {
                const owned = unlockedItems.includes(item.key);
                const canUnlock = level >= item.requiredLevel;

                return (
                  <div
                    key={item.key}
                    className={`flex flex-col items-center rounded-2xl border-2 p-4 text-center ${
                      owned
                        ? 'border-emerald-300 bg-emerald-50/70'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <span className="text-4xl">{item.emoji}</span>
                    <p className="mt-2 text-sm font-extrabold text-slate-900">{item.name}</p>
                    <p className="text-[11px] font-bold text-slate-500">Level {item.requiredLevel}</p>

                    {owned ? (
                      <span className="mt-3 inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white">
                        <Check className="h-3.5 w-3.5" />
                        In Room
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canUnlock || submitting}
                        onClick={() => handleUnlockDecor(item)}
                        className={`mt-3 inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-extrabold ${
                          canUnlock
                            ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                            : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {!canUnlock && <Lock className="h-3.5 w-3.5" />}
                        {canUnlock ? 'Place in Room' : `Lv.${item.requiredLevel}`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeModal === 'gifts' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
                <Gift className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Doctor Gift Chest</h3>
                <p className="text-xs font-bold text-slate-500">Special XP rewards from your doctor</p>
              </div>
            </div>

            {unclaimedGifts.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 p-6 text-center text-sm font-bold text-slate-500">
                No waiting gifts right now. Keep logging your health and playing to earn rewards!
              </div>
            ) : (
              <div className="space-y-3">
                {unclaimedGifts.map((gift) => (
                  <button
                    key={gift.id}
                    type="button"
                    disabled={claimingGiftId === gift.id}
                    onClick={() => onClaimGift(gift)}
                    className="flex w-full items-center justify-between rounded-2xl border-2 border-amber-200 bg-amber-50 p-4 text-left hover:border-amber-400 disabled:opacity-60"
                  >
                    <div>
                      <p className="text-base font-extrabold text-slate-900">+{gift.points} Bonus XP</p>
                      <p className="text-xs font-semibold text-slate-600">
                        {gift.message || 'Tap to open your reward!'}
                      </p>
                    </div>
                    <span className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-white">
                      {claimingGiftId === gift.id ? 'Opening...' : 'Open'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
} 