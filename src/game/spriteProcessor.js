import { EYE_COLORS, FANTASY_OUTFITS, HAIR_COLORS } from './constants';

export function renderRpgHeroSprite(dna) {
  const skin = dna.skin_hex || '#fed7aa';
  const hair = dna.hair_hex || '#1e293b';
  const eye = dna.eye_hex || '#0284c7';
  const suit = dna.suit_hex || '#4f46e5';
  const cape = dna.cape_hex || '#ef4444';
  const accent = dna.accent_hex || '#facc15';
  const hairStyle = dna.hair_style || 'short';
  const headgear = dna.headgear || 'none';
  const accessory = dna.accessory || 'none';

  const c = document.createElement('canvas');
  c.width = 180;
  c.height = 220;
  const ctx = c.getContext('2d');

  ctx.translate(90, 132);
  ctx.scale(3.1, 3.1);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const outline = '#0f172a';

  if (accessory === 'cape_wings') {
    ctx.fillStyle = accent;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(-26, -14, -22, 4);
    ctx.quadraticCurveTo(-18, 12, -10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, -4);
    ctx.quadraticCurveTo(26, -14, 22, 4);
    ctx.quadraticCurveTo(18, 12, 10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = cape;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-11, -5);
  ctx.lineTo(11, -5);
  ctx.lineTo(16, 17);
  ctx.lineTo(-16, 17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (hairStyle === 'long' || hairStyle === 'twin_tails') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.roundRect(-13, -15, 26, 20, 6);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-7.5, 8, 5.5, 10);
  ctx.fillRect(2, 8, 5.5, 10);

  ctx.fillStyle = cape;
  ctx.beginPath();
  ctx.roundRect(-9, 15, 7.5, 6, 2.5);
  ctx.roundRect(1.5, 15, 7.5, 6, 2.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = suit;
  ctx.beginPath();
  ctx.roundRect(-11, -7, 22, 17, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.fillRect(-10.5, 4, 21, 2.6);
  ctx.beginPath();
  ctx.arc(0, -1, 3.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = suit;
  ctx.beginPath();
  ctx.roundRect(-15.5, -5, 5, 11, 2.5);
  ctx.roundRect(10.5, -5, 5, 11, 2.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(-13, 6.5, 2.4, 0, Math.PI * 2);
  ctx.arc(13, 6.5, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (accessory === 'shield') {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-18, -3);
    ctx.lineTo(-10, -3);
    ctx.lineTo(-10, 6);
    ctx.lineTo(-14, 11);
    ctx.lineTo(-18, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (accessory === 'wand' || accessory === 'star_staff') {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 14);
    ctx.lineTo(18, -10);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(18, -12, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (accessory === 'sword') {
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(14, 4);
    ctx.lineTo(19, -12);
    ctx.lineTo(21, -10);
    ctx.lineTo(16, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(11.5, 4, 7, 2.5);
  } else if (accessory === 'bow') {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(13, 2, 10, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(14.5, -7.8);
    ctx.lineTo(14.5, 11.8);
    ctx.stroke();
  }

  ctx.fillStyle = skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, -15, 11.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(0, -17, 12, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (hairStyle === 'spiky') {
    ctx.beginPath();
    ctx.moveTo(-10, -23);
    ctx.lineTo(-6, -30);
    ctx.lineTo(-2, -25);
    ctx.lineTo(2, -31);
    ctx.lineTo(6, -25);
    ctx.lineTo(10, -29);
    ctx.lineTo(11, -21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'bob' || hairStyle === 'long') {
    ctx.beginPath();
    ctx.roundRect(-12.5, -17, 4.5, hairStyle === 'long' ? 16 : 11, 2);
    ctx.roundRect(8, -17, 4.5, hairStyle === 'long' ? 16 : 11, 2);
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'twin_tails') {
    ctx.beginPath();
    ctx.arc(-14, -14, 4.5, 0, Math.PI * 2);
    ctx.arc(14, -14, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-4.2, -14, 2.7, 0, Math.PI * 2);
  ctx.arc(4.2, -14, 2.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = eye;
  ctx.beginPath();
  ctx.arc(-4.2, -14, 1.7, 0, Math.PI * 2);
  ctx.arc(4.2, -14, 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-4.8, -14.8, 0.7, 0, Math.PI * 2);
  ctx.arc(3.6, -14.8, 0.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#9a3412';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, -10.5, 3, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;

  if (headgear === 'wizard_hat') {
    ctx.fillStyle = suit;
    ctx.beginPath();
    ctx.moveTo(-15, -23);
    ctx.lineTo(15, -23);
    ctx.lineTo(0, -39);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(-12, -25.5, 24, 3);
  } else if (headgear === 'crown') {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-8, -24);
    ctx.lineTo(-8, -33);
    ctx.lineTo(-3, -28);
    ctx.lineTo(0, -34);
    ctx.lineTo(3, -28);
    ctx.lineTo(8, -33);
    ctx.lineTo(8, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'headband') {
    ctx.fillStyle = accent;
    ctx.fillRect(-11.5, -22, 23, 3.8);
    ctx.strokeRect(-11.5, -22, 23, 3.8);
  } else if (headgear === 'cat_ears') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-10, -23);
    ctx.lineTo(-12, -33);
    ctx.lineTo(-3, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -23);
    ctx.lineTo(12, -33);
    ctx.lineTo(3, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'helmet') {
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(0, -19, 12.8, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(-2, -33, 4, 8);
  } else if (headgear === 'visor') {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(-9, -17, 18, 5.5, 2.5);
    ctx.fill();
    ctx.stroke();
  } else if (headgear === 'hood') {
    ctx.strokeStyle = cape;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, -16, 13.5, Math.PI * 0.85, Math.PI * 2.15);
    ctx.stroke();
  }

  return c.toDataURL('image/png');
}

export function generateLocalFallbackSprite(config) {
  const hair = HAIR_COLORS.find((h) => h.id === config.hair_color) || HAIR_COLORS[0];
  const eye = EYE_COLORS.find((e) => e.id === config.eye_color) || EYE_COLORS[0];
  const outfit = FANTASY_OUTFITS.find((o) => o.id === config.outfit) || FANTASY_OUTFITS[0];

  const headgearMap = {
    wizard: 'wizard_hat',
    royal: 'crown',
    ninja: 'headband',
    knight: 'helmet',
    astronaut: 'visor',
    superhero: 'none',
  };

  const accessoryMap = {
    wizard: 'wand',
    knight: 'shield',
    ninja: 'sword',
    royal: 'star_staff',
    superhero: 'cape_wings',
    astronaut: 'none',
  };

  return renderRpgHeroSprite({
    skin_hex: '#fed7aa',
    hair_hex: hair.hex,
    hair_style: config.gender === 'girl' ? 'long' : 'spiky',
    eye_hex: eye.hex,
    suit_hex: outfit.suitHex,
    cape_hex: outfit.capeHex,
    accent_hex: '#facc15',
    headgear: headgearMap[config.outfit] || 'none',
    accessory: accessoryMap[config.outfit] || 'none',
  });
}