import Phaser from 'phaser';
import { gameEvents } from '../eventBus';
import { playCatchSound, playHitSound, playVictorySound } from '../../utils/soundFx';

const HEALTHY_POOL = [
  { emoji: '🍎', pts: 10 },
  { emoji: '🥦', pts: 15 },
  { emoji: '🥕', pts: 10 },
  { emoji: '🥗', pts: 15 },
  { emoji: '💧', pts: 20 },
  { emoji: '⭐', pts: 25 },
];

const JUNK_POOL = ['🍩', '🥤', '🍟', '🍬'];

export default class CatcherScene extends Phaser.Scene {
  constructor() {
    super('CatcherScene');
  }

  init(data) {
    this.spriteUrl = data?.spriteUrl || null;
  }

  create() {
    const W = 640;
    const H = 380;

    this.score = 0;
    this.lives = 3;
    this.combo = 0;
    this.gameOver = false;
    this.targetPointerX = null;

    const bg = this.add.graphics();
    bg.fillGradientStyle(0xe0f2fe, 0xe0f2fe, 0xdcfce7, 0xdcfce7, 1);
    bg.fillRect(0, 0, W, H);
    bg.fillStyle(0x86efac, 1);
    bg.fillRect(0, H - 30, W, 30);
    bg.fillStyle(0x4ade80, 1);
    bg.fillRect(0, H - 30, W, 6);

    if (!this.textures.exists('spark')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xffffff, 1);
      g.fillCircle(5, 5, 5);
      g.generateTexture('spark', 10, 10);
      g.destroy();
    }

    this.player = this.add.container(W / 2, H - 24).setDepth(10);
    this.playerShadow = this.add.ellipse(0, 2, 44, 12, 0x0f172a, 0.25);
    this.fallbackHero = this.add.text(0, -34, '🦸', { fontSize: '46px' }).setOrigin(0.5);
    this.player.add([this.playerShadow, this.fallbackHero]);

    this.physics.add.existing(this.player);
    this.player.body.setSize(48, 64);
    this.player.body.setOffset(-24, -64);
    this.player.body.setCollideWorldBounds(true);

    if (this.spriteUrl) {
      this.loadHeroTexture(this.spriteUrl);
    }

    this.drops = this.physics.add.group();

    this.physics.add.overlap(this.player, this.drops, (_, drop) => {
      if (this.gameOver || !drop.active) return;
      this.handleCatch(drop);
    });

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);

    this.input.on('pointermove', (pointer) => {
      if (!this.gameOver) {
        this.targetPointerX = Phaser.Math.Clamp(pointer.worldX, 36, W - 36);
      }
    });
    this.input.on('pointerdown', (pointer) => {
      if (!this.gameOver) {
        this.targetPointerX = Phaser.Math.Clamp(pointer.worldX, 36, W - 36);
      }
    });

    this.spawnTimer = this.time.addEvent({
      delay: 720,
      loop: true,
      callback: () => this.spawnDrop(),
    });

    gameEvents.emit('catcher:hud', { score: 0, lives: 3, combo: 0 });
  }

  loadHeroTexture(url) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!this.scene || !this.textures) return;
      const key = `catcher_hero_${Date.now()}`;
      this.textures.addImage(key, img);
      this.fallbackHero.setVisible(false);

      const scale = 78 / img.height;
      this.heroImg = this.add.image(0, 4, key).setOrigin(0.5, 1).setScale(scale);
      this.heroBaseScale = scale;
      this.player.add(this.heroImg);
    };
    img.src = url;
  }

  spawnDrop() {
    if (this.gameOver) return;

    const isHealthy = Math.random() < 0.68;
    const x = Phaser.Math.Between(36, 604);

    let emoji;
    let pts = 0;

    if (isHealthy) {
      const picked = Phaser.Utils.Array.GetRandom(HEALTHY_POOL);
      emoji = picked.emoji;
      pts = picked.pts;
    } else {
      emoji = Phaser.Utils.Array.GetRandom(JUNK_POOL);
    }

    const drop = this.add.text(x, -20, emoji, { fontSize: '32px' }).setOrigin(0.5).setDepth(6);
    this.physics.add.existing(drop);
    drop.body.setCircle(16);

    const speed = 155 + Math.min(200, this.score * 0.9) + Phaser.Math.Between(0, 45);
    drop.body.setVelocityY(speed);
    drop.setData('isHealthy', isHealthy);
    drop.setData('pts', pts);

    this.drops.add(drop);
  }

  burstParticles(x, y, color) {
    for (let i = 0; i < 8; i++) {
      const p = this.add.image(x, y, 'spark').setTint(color).setScale(0.9).setDepth(15);
      const angle = (Math.PI * 2 * i) / 8;
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * 42,
        y: y + Math.sin(angle) * 42,
        alpha: 0,
        scale: 0.2,
        duration: 380,
        onComplete: () => p.destroy(),
      });
    }
  }

  showFloatingText(x, y, text, color) {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color,
        stroke: '#ffffff',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.tweens.add({
      targets: label,
      y: y - 48,
      alpha: 0,
      duration: 650,
      onComplete: () => label.destroy(),
    });
  }

  handleCatch(drop) {
    const isHealthy = drop.getData('isHealthy');
    const pts = drop.getData('pts');
    const dx = drop.x;
    const dy = drop.y;
    drop.destroy();

    if (isHealthy) {
      this.combo += 1;
      const bonus = Math.min(20, Math.floor(this.combo / 3) * 5);
      const gained = pts + bonus;
      this.score += gained;

      playCatchSound();
      this.burstParticles(dx, dy, 0x22c55e);
      this.showFloatingText(dx, dy, `+${gained}`, '#16a34a');
      this.tweens.add({
        targets: this.player,
        scaleY: 1.12,
        duration: 90,
        yoyo: true,
      });
    } else {
      this.combo = 0;
      this.lives = Math.max(0, this.lives - 1);

      playHitSound();
      this.cameras.main.shake(180, 0.012);
      this.burstParticles(dx, dy, 0xf43f5e);
      this.showFloatingText(dx, dy, 'Too Sweet! 💔', '#e11d48');

      if (this.lives <= 0) {
        this.endGame();
        return;
      }
    }

    gameEvents.emit('catcher:hud', {
      score: this.score,
      lives: this.lives,
      combo: this.combo,
    });
  }

  endGame() {
    this.gameOver = true;
    this.spawnTimer.remove();
    this.drops.clear(true, true);
    playVictorySound();

    const earnedXp = Math.max(10, Math.floor(this.score / 2));
    gameEvents.emit('catcher:gameover', {
      score: this.score,
      earnedXp,
    });
  }

  update(_, delta) {
    if (this.gameOver) return;

    const moveSpeed = 390;
    let vx = 0;

    if (this.cursors.left.isDown || this.keyA.isDown) {
      this.targetPointerX = null;
      vx = -moveSpeed;
    } else if (this.cursors.right.isDown || this.keyD.isDown) {
      this.targetPointerX = null;
      vx = moveSpeed;
    } else if (this.targetPointerX !== null) {
      const diff = this.targetPointerX - this.player.x;
      if (Math.abs(diff) > 4) {
        vx = Phaser.Math.Clamp(diff * 12, -480, 480);
      }
    }

    this.player.body.setVelocityX(vx);
    this.player.x = Phaser.Math.Clamp(this.player.x, 36, 604);

    if (this.heroImg && Math.abs(vx) > 20) {
      const dir = vx > 0 ? 1 : -1;
      this.heroImg.setScale(dir * this.heroBaseScale, this.heroBaseScale);
      this.heroImg.rotation = dir * 0.08;
    } else if (this.heroImg) {
      this.heroImg.rotation = 0;
    }

    this.drops.getChildren().forEach((drop) => {
      drop.angle += delta * 0.08;
      if (drop.y > 400) {
        drop.destroy();
      }
    });
  }
}