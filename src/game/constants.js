export const HOUSE_W = 800;
export const HOUSE_H = 540;

export const GENDERS = [
  { id: 'boy', label: 'Boy', icon: '👦' },
  { id: 'girl', label: 'Girl', icon: '👧' },
];

export const HAIR_COLORS = [
  { id: 'black', label: 'Black', hex: '#1e293b' },
  { id: 'brown', label: 'Brown', hex: '#713f12' },
  { id: 'blonde', label: 'Blonde', hex: '#eab308' },
  { id: 'ginger red', label: 'Ginger', hex: '#c2410c' },
  { id: 'electric blue', label: 'Magic Blue', hex: '#2563eb' },
];

export const EYE_COLORS = [
  { id: 'brown', label: 'Brown', hex: '#78350f' },
  { id: 'blue', label: 'Blue', hex: '#0284c7' },
  { id: 'green', label: 'Green', hex: '#16a34a' },
  { id: 'hazel', label: 'Hazel', hex: '#a16207' },
  { id: 'violet', label: 'Violet', hex: '#7c3aed' },
];

export const FANTASY_OUTFITS = [
  {
    id: 'superhero',
    label: 'Superhero',
    icon: '🦸',
    suitHex: '#2563eb',
    capeHex: '#ef4444',
    promptDesc: 'blue and gold superhero costume, flowing red cape, red boots, glowing star emblem on chest',
  },
  {
    id: 'wizard',
    label: 'Wizard',
    icon: '🧙',
    suitHex: '#6d28d9',
    capeHex: '#c084fc',
    promptDesc: 'starry purple wizard robe, pointed wizard hat with gold band, magic boots, holding tiny glowing wand',
  },
  {
    id: 'knight',
    label: 'Knight',
    icon: '🛡️',
    suitHex: '#64748b',
    capeHex: '#06b6d4',
    promptDesc: 'cute silver and turquoise fantasy knight armor, small cape, shiny boots, tiny shield',
  },
  {
    id: 'astronaut',
    label: 'Astronaut',
    icon: '🚀',
    suitHex: '#e2e8f0',
    capeHex: '#38bdf8',
    promptDesc: 'colorful cyan and navy space explorer suit with glowing badges and space boots, no helmet covering face',
  },
  {
    id: 'ninja',
    label: 'Ninja',
    icon: '🥷',
    suitHex: '#0f172a',
    capeHex: '#10b981',
    promptDesc: 'midnight-blue fantasy ninja outfit, glowing emerald headband, ninja boots',
  },
  {
    id: 'royal',
    label: 'Royal Hero',
    icon: '👑',
    suitHex: '#be185d',
    capeHex: '#facc15',
    promptDesc: 'royal crimson and gold adventurer tunic, small golden crown, velvet cape, fantasy boots',
  },
];

export const TUTORIAL_STEPS = [
  { highlightRoom: null, text: 'Welcome hero to Tawazun House! I am Labib, your guide on this healthy adventure.' },
  { highlightRoom: 'kitchen', text: 'This is the Smart Kitchen 🍳! Snap or type your meal so AI can analyze it and reward you with XP.' },
  { highlightRoom: 'clinic', text: 'Here is the Health Corner 🩸! Log your blood sugar, insulin, or weight to stay on track with your doctor.' },
  { highlightRoom: 'playroom', text: 'Over here is the AR Workout Arena 📸! Move your body in front of the camera to catch healthy foods and earn XP!' },
  { highlightRoom: 'bedroom', text: 'And finally, the Hero Bedroom 🪞! Stand by the magic mirror anytime to redesign your fantasy outfit with AI.' },
  { highlightRoom: null, text: 'Move using Arrow keys, WASD, or tap anywhere in the house and step into the glowing circles. Let us go! 🚀' },
  { highlightRoom: null, text: 'Just tap any glowing room in your Hero Base to log, customize, or jump into the AR Workout. Let us go! 🚀' },
];

export const STATIONS = [
  { id: 'kitchen', name: 'Smart Kitchen', label: 'AI Meal Scan', icon: '🍳', x: 195, y: 125, radius: 60, color: 0xf59e0b, hex: '#f59e0b' },
  { id: 'clinic', name: 'Health Corner', label: 'Glucose, Insulin & Weight', icon: '🩸', x: 590, y: 125, radius: 60, color: 0x10b981, hex: '#10b981' },
  { id: 'bedroom', name: 'Hero Bedroom', label: 'Magic Mirror (AI)', icon: '🪞', x: 185, y: 365, radius: 60, color: 0xec4899, hex: '#ec4899' },
  { id: 'playroom', name: 'AR Workout', label: 'Camera Fitness Game', icon: '📸', x: 655, y: 370, radius: 62, color: 0x6366f1, hex: '#6366f1' },
  { id: 'gifts', name: 'Gift Chest', label: 'Doctor Gifts', icon: '🎁', x: 400, y: 205, radius: 52, color: 0xfacc15, hex: '#eab308', optional: true },
];