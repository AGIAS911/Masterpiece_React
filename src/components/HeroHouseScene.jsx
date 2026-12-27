import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Camera,
  Gift,
  Sparkles,
  Utensils,
  Wand2,
  Zap,
} from 'lucide-react';

const HERO_QUOTES = [
  'Ready for a healthy adventure!',
  'Tap any room to power up!',
  'Let us earn some XP today!',
  'You are a Diabetes Super Hero!',
];

const ROOM_CARDS = [
  {
    id: 'kitchen',
    side: 'left',
    title: 'Smart Kitchen',
    subtitle: 'AI Meal Scan & Fridge',
    xpBadge: '+10 XP',
    icon: Utensils,
    emoji: '🍳',
    gradient: 'from-amber-400 via-orange-400 to-orange-500',
    border: 'border-amber-200/90',
    shadow: 'shadow-amber-500/20',
    decor: ['🍎', '🥗', '🥦'],
  },
  {
    id: 'bedroom',
    side: 'left',
    title: 'Hero Bedroom',
    subtitle: 'Magic AI Mirror',
    xpBadge: 'Customize',
    icon: Wand2,
    emoji: '🪞',
    gradient: 'from-fuchsia-500 via-pink-500 to-rose-500',
    border: 'border-pink-200/90',
    shadow: 'shadow-pink-500/20',
    decor: ['✨', '👑', '🦸'],
  },
  {
    id: 'clinic',
    side: 'right',
    title: 'Health Corner',
    subtitle: 'Glucose, Insulin & Weight',
    xpBadge: '+15 XP',
    icon: Activity,
    emoji: '🩸',
    gradient: 'from-emerald-400 via-teal-500 to-cyan-600',
    border: 'border-emerald-200/90',
    shadow: 'shadow-emerald-500/20',
    decor: ['🩸', '💉', '⚖️'],
  },
  {
    id: 'playroom',
    side: 'right',
    title: 'AR Workout Arena',
    subtitle: 'Move & Play with Camera',
    xpBadge: 'Up to +60 XP',
    icon: Camera,
    emoji: '📸',
    gradient: 'from-indigo-500 via-violet-600 to-cyan-500',
    border: 'border-indigo-200/90',
    shadow: 'shadow-indigo-500/25',
    decor: ['⚡', '🏆', '🔥'],
  },
];

function RoomCard({ room, highlightedRoom, onSelect }) {
  const Icon = room.icon;
  const isHighlighted = highlightedRoom === room.id;
  const isDimmed = Boolean(highlightedRoom) && !isHighlighted;

  return (
    <motion.button
      type="button"
      onClick={() => onSelect(room.id)}
      whileHover={{ y: -5, scale: 1.02 }}
      whileTap={{ scale: 0.96 }}
      animate={
        isHighlighted
          ? { scale: [1, 1.04, 1], transition: { repeat: Infinity, duration: 1.2 } }
          : { scale: 1 }
      }
      className={`group relative flex h-44 w-full flex-col justify-between overflow-hidden rounded-[1.8rem] border-4 p-4 text-left text-white shadow-xl transition-opacity duration-300 sm:h-48 ${
        room.border
      } ${room.shadow} bg-gradient-to-br ${room.gradient} ${
        isDimmed ? 'opacity-40 grayscale-[35%]' : 'opacity-100'
      } ${isHighlighted ? 'z-30 ring-4 ring-yellow-300 ring-offset-4 ring-offset-indigo-950' : ''}`}
    >
      {/* Soft architectural window light & floating decor */}
      <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/20 blur-xl transition-transform duration-500 group-hover:scale-125" />
      <div className="pointer-events-none absolute -bottom-10 -left-6 h-24 w-24 rounded-full bg-black/10 blur-xl" />

      {/* Top row: Icon + XP Pill */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/30 bg-white/20 shadow-inner backdrop-blur-sm transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
          <Icon className="h-6 w-6 text-white" />
        </div>

        <span className="inline-flex items-center gap-1 rounded-full border border-white/30 bg-black/20 px-2.5 py-1 text-[11px] font-black tracking-wide text-white backdrop-blur-sm">
          <Zap className="h-3 w-3 fill-amber-300 text-amber-300" />
          {room.xpBadge}
        </span>
      </div>

      {/* Subtle floating room props */}
      <div className="pointer-events-none relative z-10 my-1 flex items-center gap-2 opacity-90">
        {room.decor.map((item, idx) => (
          <motion.span
            key={item}
            animate={{ y: [0, -4, 0] }}
            transition={{
              repeat: Infinity,
              duration: 2.2 + idx * 0.4,
              ease: 'easeInOut',
            }}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 text-base backdrop-blur-xs"
          >
            {item}
          </motion.span>
        ))}
      </div>

      {/* Bottom row: Room Title */}
      <div className="relative z-10">
        <h3 className="text-lg font-black leading-tight drop-shadow-xs">
          {room.title}
        </h3>
        <p className="mt-0.5 text-xs font-bold text-white/90">
          {room.subtitle}
        </p>
      </div>

      {/* Tutorial Spotlight Label */}
      {isHighlighted && (
        <span className="absolute right-3 bottom-3 z-20 rounded-full bg-yellow-300 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-900 shadow">
          Look Here!
        </span>
      )}
    </motion.button>
  );
}

export default function HeroHouseScene({
  spriteUrl,
  heroName = 'Hero',
  level = 1,
  highlightedRoom = null,
  giftsCount = 0,
  latestGlucose = null,
  onOpenRoom,
}) {
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [heroJumpKey, setHeroJumpKey] = useState(0);

  const leftRooms = ROOM_CARDS.filter((r) => r.side === 'left');
  const rightRooms = ROOM_CARDS.filter((r) => r.side === 'right');

  const handleHeroTap = () => {
    setHeroJumpKey((k) => k + 1);
    setQuoteIndex((i) => (i + 1) % HERO_QUOTES.length);
  };

  return (
    <div className="relative overflow-hidden rounded-[2.4rem] border-4 border-white/90 bg-gradient-to-b from-sky-400 via-sky-200 to-emerald-200 p-4 shadow-[0_24px_60px_rgba(30,27,75,0.22)] sm:p-6">
      {/* === ANIMATED SKY BACKGROUND === */}
      {/* Glowing Sun */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 40, ease: 'linear' }}
        className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-gradient-to-br from-yellow-200 via-amber-300 to-orange-300 opacity-85 blur-[2px] shadow-[0_0_50px_rgba(253,224,71,0.8)]"
      />

      {/* Drifting Clouds */}
      <motion.div
        animate={{ x: [-20, 45, -20] }}
        transition={{ repeat: Infinity, duration: 18, ease: 'easeInOut' }}
        className="pointer-events-none absolute left-8 top-6 h-8 w-24 rounded-full bg-white/75 blur-[1px]"
      />
      <motion.div
        animate={{ x: [25, -35, 25] }}
        transition={{ repeat: Infinity, duration: 22, ease: 'easeInOut' }}
        className="pointer-events-none absolute right-24 top-10 h-7 w-28 rounded-full bg-white/65 blur-[1px]"
      />

      {/* Rolling Grass Hills at Bottom */}
      <div className="pointer-events-none absolute -bottom-12 -left-16 h-36 w-2/3 rounded-[100%] bg-emerald-400/70" />
      <div className="pointer-events-none absolute -bottom-16 -right-12 h-40 w-2/3 rounded-[100%] bg-green-500/60" />

      {/* === HERO HOUSE ROOF === */}
      <div className="relative z-10 mx-auto max-w-4xl">
        <div className="relative mx-auto mb-3 flex items-center justify-center">
          <div className="inline-flex items-center gap-2.5 rounded-full border-2 border-amber-300/80 bg-gradient-to-r from-indigo-900 via-violet-900 to-indigo-900 px-5 py-2 text-white shadow-lg">
            <Sparkles className="h-4 w-4 text-amber-300" />
            <span className="text-xs font-black uppercase tracking-widest sm:text-sm">
              {heroName}&apos;s Hero Base
            </span>
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-black text-slate-950">
              LVL {level}
            </span>
          </div>
        </div>

        {/* === CUTAWAY HOUSE FRAME === */}
        <div className="relative rounded-[2.2rem] border-[5px] border-amber-900/20 bg-white/55 p-3 shadow-inner backdrop-blur-md sm:p-5">
          <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-12">
            {/* LEFT WING: Kitchen + Bedroom */}
            <div className="order-2 flex flex-col gap-4 md:order-1 md:col-span-4">
              {leftRooms.map((room) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  highlightedRoom={highlightedRoom}
                  onSelect={onOpenRoom}
                />
              ))}
            </div>

            {/* CENTER STAGE: Living Hero Hub */}
            <div className="order-1 flex flex-col items-center justify-between rounded-[2rem] border-4 border-white/90 bg-gradient-to-b from-indigo-950 via-indigo-900 to-slate-900 p-5 text-center text-white shadow-2xl md:order-2 md:col-span-4">
              {/* Spotlight Cone */}
              <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-32 w-40 rounded-full bg-cyan-400/15 blur-2xl" />

              {/* Speech Bubble */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={quoteIndex}
                  initial={{ opacity: 0, y: 6, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.94 }}
                  className="relative z-10 rounded-2xl border border-white/20 bg-white/15 px-3.5 py-2 text-xs font-extrabold text-sky-100 backdrop-blur-md"
                >
                  &ldquo;{HERO_QUOTES[quoteIndex]}&rdquo;
                </motion.div>
              </AnimatePresence>

              {/* Interactive Hero Character on Glowing Pedestal */}
              <div className="relative z-10 my-4 flex flex-col items-center">
                <motion.button
                  key={heroJumpKey}
                  type="button"
                  onClick={handleHeroTap}
                  initial={{ y: 0, scale: 1 }}
                  animate={{
                    y: [0, -10, 0],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 2.8,
                    ease: 'easeInOut',
                  }}
                  whileTap={{ scale: 0.9, y: -18 }}
                  className="group relative flex flex-col items-center focus:outline-none"
                  title="Tap your hero!"
                >
                  <div className="relative h-40 w-40 sm:h-44 sm:w-44">
                    <div className="absolute inset-2 rounded-full bg-gradient-to-tr from-cyan-400/30 via-indigo-400/20 to-amber-300/30 blur-xl" />
                    <img
                      src={spriteUrl}
                      alt={heroName}
                      className="relative h-full w-full object-contain drop-shadow-[0_14px_18px_rgba(0,0,0,0.45)] transition-transform group-hover:scale-105"
                    />
                  </div>
                </motion.button>

                {/* Glowing Base Ring */}
                <div className="-mt-2 h-5 w-32 rounded-full bg-cyan-400/35 blur-md" />
                <div className="-mt-3 h-3 w-28 rounded-full border border-cyan-300/50 bg-indigo-500/40" />

                <p className="mt-2 text-[11px] font-bold text-indigo-300">
                  Tap your hero to cheer!
                </p>
              </div>

              {/* Bottom Center Action: Gift Chest OR Daily Health Pill */}
              <div className="relative z-10 w-full">
                {giftsCount > 0 ? (
                  <motion.button
                    type="button"
                    onClick={() => onOpenRoom('gifts')}
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ repeat: Infinity, duration: 1.4 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-orange-700 bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-3 text-sm font-black text-white shadow-lg shadow-amber-500/30"
                  >
                    <Gift className="h-5 w-5" />
                    Open {giftsCount} Doctor Gift{giftsCount > 1 ? 's' : ''}!
                  </motion.button>
                ) : (
                  <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-indigo-100">
                    {latestGlucose?.reading_value ? (
                      <span>
                        Latest Glucose:{' '}
                        <strong className="text-emerald-300">
                          {latestGlucose.reading_value} mg/dL
                        </strong>
                      </span>
                    ) : (
                      <span>Tap any room to start your mission!</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT WING: Health Corner + AR Workout */}
            <div className="order-3 flex flex-col gap-4 md:col-span-4">
              {rightRooms.map((room) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  highlightedRoom={highlightedRoom}
                  onSelect={onOpenRoom}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}