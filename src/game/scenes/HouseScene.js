import Phaser from 'phaser';
import { HOUSE_H, HOUSE_W, STATIONS } from '../constants';
import { gameEvents } from '../eventBus';

const SOLID_WALLS = [
  { x: 0, y: 0, w: 800, h: 38 },
  { x: 0, y: 516, w: 800, h: 24 },
  { x: 0, y: 0, w: 24, h: 540 },
  { x: 776, y: 0, w: 24, h: 540 },
  { x: 392, y: 38, w: 16, h: 148 },
  { x: 392, y: 356, w: 16, h: 160 },
  { x: 24, y: 260, w: 226, h: 24 },
  { x: 550, y: 260, w: 226, h: 24 },
];

const FURNITURE_COLLIDERS = [
  { x: 34, y: 38, w: 54, h: 66 },
  { x: 96, y: 38, w: 196, h: 50 },
  { x: 64, y: 152, w: 94, h: 58 },
  { x: 508, y: 38, w: 166, h: 54 },
  { x: 706, y: 38, w: 56, h: 56 },
  { x: 36, y: 346, w: 78, h: 118 },
  { x: 140, y: 284, w: 86, h: 48 },
  { x: 552, y: 284, w: 74, h: 48 },
  { x: 642, y: 284, w: 66, h: 58 },
  { x: 642, y: 446, w: 112, h: 48 },
];

export default class HouseScene extends Phaser.Scene {
  constructor() {
    super('HouseScene');
    this.spriteUrl = null;
    this.heroName = 'Hero';
    this.inputLocked = false;
    this.highlightedRoom = null;
    this.giftsCount = 0;
    this.clickTarget = null;
    this.nearbyStationId = null;
    this.walkPhase = 0;
    this.facing = 1;
    this.dustCooldown = 0;
  }

  init(data) {
    this.spriteUrl = data?.spriteUrl || null;
    this.heroName = data?.heroName || 'Hero';
    this.inputLocked = Boolean(data?.inputLocked);
    this.highlightedRoom = data?.highlightedRoom || null;
    this.giftsCount = data?.giftsCount || 0;
  }

  create() {
    this.physics.world.setBounds(0, 0, HOUSE_W, HOUSE_H);

    this.createParticleTexture();
    this.drawHouseEnvironment();
    this.createColliders();
    this.createStationVisuals();
    this.createGiftChest();
    this.createPlayer();
    this.setupInputs();
    this.bindExternalEvents();

    if (this.spriteUrl) {
      this.loadHeroSpriteTexture(this.spriteUrl);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanupListeners, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.cleanupListeners, this);
  }

  createParticleTexture() {
    if (this.textures.exists('soft_dot')) return;
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffffff, 1);
    g.fillCircle(6, 6, 6);
    g.generateTexture('soft_dot', 12, 12);
    g.destroy();
  }

  drawHouseEnvironment() {
    const g = this.add.graphics().setDepth(0);

    for (let y = 38; y < 260; y += 26) {
      for (let x = 24; x < 392; x += 26) {
        const isEven = (Math.floor(x / 26) + Math.floor(y / 26)) % 2 === 0;
        g.fillStyle(isEven ? 0xf8eedc : 0xeedec2, 1);
        g.fillRect(x, y, 26, 26);
      }
    }

    g.fillStyle(0xe0f2fe, 1);
    g.fillRect(408, 38, 368, 222);
    g.lineStyle(1, 0xbae6fd, 0.7);
    for (let x = 408; x <= 776; x += 32) {
      g.lineBetween(x, 38, x, 260);
    }
    for (let y = 38; y <= 260; y += 32) {
      g.lineBetween(408, y, 776, y);
    }

    g.fillStyle(0xd3a575, 1);
    g.fillRect(24, 284, 368, 232);
    g.lineStyle(1.5, 0xbe8d5d, 0.55);
    for (let y = 284; y < 516; y += 22) {
      g.lineBetween(24, y, 392, y);
    }
    g.fillStyle(0xf472b6, 1);
    g.fillRoundedRect(148, 388, 154, 86, 14);
    g.lineStyle(3, 0xfbcfe8, 1);
    g.strokeRoundedRect(156, 396, 138, 70, 10);

    g.fillStyle(0xede9fe, 1);
    g.fillRect(408, 284, 368, 232);
    g.fillStyle(0x312e81, 1);
    g.fillRoundedRect(450, 344, 158, 124, 16);
    g.lineStyle(3, 0x38bdf8, 0.9);
    g.strokeRoundedRect(460, 354, 138, 104, 12);

    g.fillStyle(0x9a6544, 1);
    g.fillRoundedRect(252, 186, 296, 170, 10);
    g.fillStyle(0xc7d2fe, 0.35);
    g.fillRoundedRect(272, 206, 256, 130, 12);
    g.lineStyle(2, 0xe0e7ff, 0.55);
    g.strokeRoundedRect(280, 214, 240, 114, 8);

    SOLID_WALLS.forEach((w) => {
      g.fillStyle(0x5c402c, 1);
      g.fillRect(w.x, w.y, w.w, w.h);
      g.fillStyle(0x332218, 1);
      g.fillRect(w.x, w.y, w.w, Math.min(12, w.h));
      g.lineStyle(1, 0x7c583d, 0.6);
      g.strokeRect(w.x, w.y, w.w, w.h);
    });

    g.fillStyle(0x0284c7, 1);
    g.fillRoundedRect(34, 38, 54, 66, 8);
    g.fillStyle(0x38bdf8, 1);
    g.fillRoundedRect(40, 44, 42, 24, 5);
    g.fillStyle(0xffffff, 0.85);
    g.fillRect(78, 50, 4, 16);

    g.fillStyle(0x78350f, 1);
    g.fillRoundedRect(96, 38, 196, 50, 6);
    g.fillStyle(0xf8fafc, 1);
    g.fillRoundedRect(98, 40, 192, 20, 4);
    g.fillStyle(0x334155, 1);
    g.fillCircle(250, 50, 7);
    g.fillCircle(272, 50, 7);

    g.fillStyle(0x92400e, 1);
    g.fillRoundedRect(64, 152, 94, 58, 10);
    g.fillStyle(0xb45309, 1);
    g.fillRoundedRect(70, 158, 82, 46, 8);

    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(508, 38, 166, 54, 8);
    g.lineStyle(2, 0xcbd5e1, 1);
    g.strokeRoundedRect(508, 38, 166, 54, 8);
    g.fillStyle(0x0f172a, 1);
    g.fillRoundedRect(560, 44, 62, 32, 6);
    g.lineStyle(2, 0x10b981, 1);
    g.beginPath();
    g.moveTo(568, 60);
    g.lineTo(580, 60);
    g.lineTo(586, 50);
    g.lineTo(594, 70);
    g.lineTo(602, 58);
    g.lineTo(614, 58);
    g.strokePath();

    g.fillStyle(0xf8fafc, 1);
    g.fillRoundedRect(706, 38, 56, 56, 8);
    g.lineStyle(2, 0xe2e8f0, 1);
    g.strokeRoundedRect(706, 38, 56, 56, 8);
    g.fillStyle(0xef4444, 1);
    g.fillRect(730, 52, 8, 28);
    g.fillRect(720, 62, 28, 8);

    g.fillStyle(0x78350f, 1);
    g.fillRoundedRect(36, 346, 78, 118, 10);
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(44, 354, 62, 26, 8);
    g.fillStyle(0x06b6d4, 1);
    g.fillRoundedRect(42, 384, 66, 72, 8);

    g.fillStyle(0x713f12, 1);
    g.fillRoundedRect(140, 284, 86, 48, 8);
    g.fillStyle(0xbae6fd, 1);
    g.fillRoundedRect(156, 290, 54, 34, 8);
    g.lineStyle(3, 0xfacc15, 1);
    g.strokeRoundedRect(156, 290, 54, 34, 8);

    g.fillStyle(0x78350f, 1);
    g.fillRoundedRect(552, 284, 74, 48, 8);
    g.fillStyle(0x312e81, 1);
    g.fillRoundedRect(642, 284, 66, 58, 10);
    g.fillStyle(0x38bdf8, 1);
    g.fillRoundedRect(650, 292, 50, 30, 6);
    g.fillStyle(0xf43f5e, 1);
    g.fillCircle(662, 332, 4);
    g.fillStyle(0x22c55e, 1);
    g.fillCircle(676, 332, 4);
    g.fillStyle(0xfacc15, 1);
    g.fillCircle(690, 332, 4);

    g.fillStyle(0x4f46e5, 1);
    g.fillRoundedRect(642, 446, 112, 48, 12);
    g.fillStyle(0x6366f1, 1);
    g.fillRoundedRect(650, 452, 96, 28, 8);

    this.add.text(132, 44, '🥗', { fontSize: '20px' }).setDepth(2);
    this.add.text(172, 44, '🍎', { fontSize: '20px' }).setDepth(2);
    this.add.text(172, 296, '✨', { fontSize: '18px' }).setDepth(2);
    this.add.text(663, 296, '🎮', { fontSize: '20px' }).setDepth(2);

    const roomTitleStyle = {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#1e293b',
      backgroundColor: 'rgba(255,255,255,0.72)',
      padding: { x: 8, y: 3 },
    };

    this.add.text(210, 242, 'Smart Kitchen', roomTitleStyle).setOrigin(0.5).setDepth(3);
    this.add.text(600, 242, 'Health Corner', roomTitleStyle).setOrigin(0.5).setDepth(3);
    this.add.text(210, 500, 'Hero Bedroom', roomTitleStyle).setOrigin(0.5).setDepth(3);
    this.add.text(530, 500, 'Game Room', roomTitleStyle).setOrigin(0.5).setDepth(3);
  }

  createColliders() {
    this.obstacles = this.physics.add.staticGroup();
    [...SOLID_WALLS, ...FURNITURE_COLLIDERS].forEach((b) => {
      const rect = this.add.rectangle(b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, 0x000000, 0);
      this.physics.add.existing(rect, true);
      this.obstacles.add(rect);
    });
  }

  createStationVisuals() {
    this.stationMarkers = {};

    STATIONS.filter((s) => !s.optional).forEach((s) => {
      const outer = this.add.circle(s.x, s.y, 24, s.color, 0.2).setDepth(4);
      outer.setStrokeStyle(3, s.color, 0.9);

      const spotlight = this.add.circle(s.x, s.y, 38, 0xfacc15, 0.28).setDepth(3).setVisible(false);
      spotlight.setStrokeStyle(4, 0xfacc15, 1);

      const icon = this.add.text(s.x, s.y - 2, s.icon, { fontSize: '20px' }).setOrigin(0.5).setDepth(5);

      this.tweens.add({
        targets: outer,
        scale: { from: 0.9, to: 1.18 },
        alpha: { from: 0.95, to: 0.45 },
        duration: 1100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      this.tweens.add({
        targets: spotlight,
        scale: { from: 0.92, to: 1.25 },
        duration: 650,
        yoyo: true,
        repeat: -1,
      });

      this.stationMarkers[s.id] = { outer, spotlight, icon };
    });

    this.updateHighlightVisuals();
  }

  createGiftChest() {
    const giftStation = STATIONS.find((s) => s.id === 'gifts');
    this.giftContainer = this.add.container(giftStation.x, giftStation.y).setDepth(6);

    const glow = this.add.circle(0, 0, 26, 0xfacc15, 0.35);
    glow.setStrokeStyle(3, 0xf59e0b, 1);
    const chest = this.add.text(0, -2, '🎁', { fontSize: '28px' }).setOrigin(0.5);
    this.giftBadge = this.add
      .text(16, -18, '1', {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#ef4444',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5);

    this.giftContainer.add([glow, chest, this.giftBadge]);

    this.tweens.add({
      targets: chest,
      angle: { from: -8, to: 8 },
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.updateGiftVisibility();
  }

  updateGiftVisibility() {
    if (!this.giftContainer) return;
    const hasGifts = this.giftsCount > 0;
    this.giftContainer.setVisible(hasGifts);
    if (hasGifts && this.giftBadge) {
      this.giftBadge.setText(String(this.giftsCount));
    }
  }

  createPlayer() {
    this.player = this.add.container(400, 290).setDepth(290);

    this.shadow = this.add.ellipse(0, 0, 36, 14, 0x0f172a, 0.28);

    this.placeholderGraphic = this.add.text(0, -34, '🦸', { fontSize: '46px' }).setOrigin(0.5, 0.5);

    this.nameTag = this.add
      .text(0, -82, this.heroName, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: 'rgba(15,23,42,0.78)',
        padding: { x: 8, y: 2 },
      })
      .setOrigin(0.5);

    this.player.add([this.shadow, this.placeholderGraphic, this.nameTag]);

    this.physics.add.existing(this.player);
    this.player.body.setSize(24, 16);
    this.player.body.setOffset(-12, -8);
    this.player.body.setCollideWorldBounds(true);

    this.physics.add.collider(this.player, this.obstacles, () => {
      if (this.clickTarget && !this.clickTarget.station) {
        this.clickTarget = null;
      }
    });

    this.targetRipple = this.add.circle(0, 0, 14, 0x4f46e5, 0.25).setDepth(3).setVisible(false);
    this.targetRipple.setStrokeStyle(2, 0x4f46e5, 0.9);
  }

  loadHeroSpriteTexture(url) {
    if (!url) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!this.scene || !this.textures) return;
      const key = `hero_sprite_${Date.now()}`;
      this.textures.addImage(key, img);

      if (this.heroSprite) {
        this.heroSprite.destroy();
      }
      if (this.placeholderGraphic) {
        this.placeholderGraphic.setVisible(false);
      }

      const targetH = 76;
      const scale = targetH / img.height;

      this.heroSprite = this.add.image(0, 4, key).setOrigin(0.5, 1);
      this.heroSprite.setScale(scale);
      this.heroBaseScale = scale;

      this.player.addAt(this.heroSprite, 1);
    };
    img.src = url;
  }

  setupInputs() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys(
      {
        up: Phaser.Input.Keyboard.KeyCodes.W,
        down: Phaser.Input.Keyboard.KeyCodes.S,
        left: Phaser.Input.Keyboard.KeyCodes.A,
        right: Phaser.Input.Keyboard.KeyCodes.D,
      },
      false
    );

    this.input.keyboard.clearCaptures();
    this.input.keyboard.enabled = !this.inputLocked;

    this.input.on('pointerdown', (pointer) => {
      if (this.inputLocked) return;

      const x = pointer.worldX;
      const y = pointer.worldY;

      const activeStations = STATIONS.filter((s) => !s.optional || this.giftsCount > 0);
      const clickedStation = activeStations.find((s) => Phaser.Math.Distance.Between(s.x, s.y, x, y) < 46);

      if (clickedStation) {
        this.clickTarget = { x: clickedStation.x, y: clickedStation.y + 10, station: clickedStation };
      } else {
        this.clickTarget = { x, y, station: null };
      }

      this.targetRipple.setPosition(this.clickTarget.x, this.clickTarget.y).setVisible(true).setScale(0.5).setAlpha(1);
      this.tweens.add({
        targets: this.targetRipple,
        scale: 1.5,
        alpha: 0,
        duration: 420,
        onComplete: () => this.targetRipple.setVisible(false),
      });
    });

    this.input.keyboard.on('keydown', (e) => {
      if (this.inputLocked) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const k = e.key.toLowerCase();
      if ((k === 'e' || k === ' ' || k === 'enter') && this.nearbyStationId) {
        const st = STATIONS.find((s) => s.id === this.nearbyStationId);
        if (st) gameEvents.emit('house:open-station', st);
      }
    });
  }
  bindExternalEvents() {
    this.onUpdateSprite = (url) => this.loadHeroSpriteTexture(url);
    this.onSetLock = (locked) => {
      this.inputLocked = Boolean(locked);
      if (this.input?.keyboard) {
        this.input.keyboard.enabled = !this.inputLocked;
        this.input.keyboard.resetKeys();
      }
      if (this.inputLocked && this.player?.body) {
        this.player.body.setVelocity(0, 0);
        this.clickTarget = null;
      }
    };
    this.onHighlightRoom = (roomId) => {
      this.highlightedRoom = roomId;
      this.updateHighlightVisuals();
    };
    this.onUpdateGifts = (count) => {
      this.giftsCount = count;
      this.updateGiftVisibility();
    };
    this.onWalkToStation = (stationId) => {
      if (this.inputLocked) return;
      const st = STATIONS.find((s) => s.id === stationId);
      if (st) {
        this.clickTarget = { x: st.x, y: st.y + 10, station: st };
      }
    };

    gameEvents.on('react:update-sprite', this.onUpdateSprite);
    gameEvents.on('react:set-lock', this.onSetLock);
    gameEvents.on('react:highlight-room', this.onHighlightRoom);
    gameEvents.on('react:update-gifts', this.onUpdateGifts);
    gameEvents.on('react:walk-to-station', this.onWalkToStation);
  }


  cleanupListeners() {
    gameEvents.off('react:update-sprite', this.onUpdateSprite);
    gameEvents.off('react:set-lock', this.onSetLock);
    gameEvents.off('react:highlight-room', this.onHighlightRoom);
    gameEvents.off('react:update-gifts', this.onUpdateGifts);
    gameEvents.off('react:walk-to-station', this.onWalkToStation);
  }

  updateHighlightVisuals() {
    Object.entries(this.stationMarkers || {}).forEach(([id, marker]) => {
      marker.spotlight.setVisible(this.highlightedRoom === id);
    });
  }

  spawnFootstepDust() {
    const dot = this.add.image(this.player.x, this.player.y + 2, 'soft_dot').setDepth(2);
    dot.setScale(0.45).setAlpha(0.55).setTint(0xfef3c7);
    this.tweens.add({
      targets: dot,
      y: dot.y - 10,
      scale: 0.9,
      alpha: 0,
      duration: 360,
      onComplete: () => dot.destroy(),
    });
  }

  update(time, delta) {
    if (!this.player?.body) return;

    const speed = 230;
    let vx = 0;
    let vy = 0;

    const tag = document.activeElement?.tagName;
    const typingInField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (!this.inputLocked && !typingInField) {
      if (this.cursors.left.isDown || this.wasd.left.isDown) vx -= 1;
      if (this.cursors.right.isDown || this.wasd.right.isDown) vx += 1;
      if (this.cursors.up.isDown || this.wasd.up.isDown) vy -= 1;
      if (this.cursors.down.isDown || this.wasd.down.isDown) vy += 1;

      if (vx !== 0 || vy !== 0) {
        this.clickTarget = null;
        const len = Math.hypot(vx, vy);
        vx = (vx / len) * speed;
        vy = (vy / len) * speed;
      } else if (this.clickTarget) {
        const dx = this.clickTarget.x - this.player.x;
        const dy = this.clickTarget.y - this.player.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 8) {
          const targetStation = this.clickTarget.station;
          this.clickTarget = null;
          if (targetStation) {
            gameEvents.emit('house:open-station', targetStation);
          }
        } else {
          vx = (dx / dist) * speed;
          vy = (dy / dist) * speed;
        }
      }
    }

    this.player.body.setVelocity(vx, vy);

    const moving = vx !== 0 || vy !== 0;
    if (vx > 0) this.facing = 1;
    if (vx < 0) this.facing = -1;

    this.player.setDepth(10 + this.player.y);

    if (moving) {
      this.walkPhase += delta * 0.014;
      const bob = Math.abs(Math.sin(this.walkPhase)) * 4;

      if (this.heroSprite) {
        this.heroSprite.y = 4 - bob;
        this.heroSprite.rotation = 0;
        this.heroSprite.setScale(this.facing * this.heroBaseScale, this.heroBaseScale);
      } else {
        this.placeholderGraphic.y = -34 - bob;
      }

      this.shadow.setScale(1 - bob * 0.02, 1 - bob * 0.02);

      this.dustCooldown -= delta;
      if (this.dustCooldown <= 0) {
        this.spawnFootstepDust();
        this.dustCooldown = 240;
      }
    } else {
      if (this.heroSprite) {
        this.heroSprite.y = 4;
        this.heroSprite.rotation = 0;
        this.heroSprite.setScale(this.facing * this.heroBaseScale, this.heroBaseScale);
      }
      this.shadow.setScale(1, 1);
    }

    const activeStations = STATIONS.filter((s) => !s.optional || this.giftsCount > 0);
    const closest =
      activeStations.find(
        (s) => Phaser.Math.Distance.Between(s.x, s.y, this.player.x, this.player.y) < s.radius
      ) || null;

    const nextId = closest?.id || null;
    if (nextId !== this.nearbyStationId) {
      this.nearbyStationId = nextId;
      gameEvents.emit('house:nearby-station', closest);
    }
  }
}