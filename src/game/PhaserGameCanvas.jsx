import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import HouseScene from './scenes/HouseScene';
import { HOUSE_H, HOUSE_W } from './constants';
import { gameEvents } from './eventBus';

export default function PhaserGameCanvas({
  spriteUrl,
  heroName,
  inputLocked = false,
  highlightedRoom = null,
  giftsCount = 0,
}) {
  const containerRef = useRef(null);
  const gameRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: HOUSE_W,
      height: HOUSE_H,
      backgroundColor: '#1e140e',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { y: 0 },
          debug: false,
        },
      },
      scene: [HouseScene],
    });

    game.scene.start('HouseScene', {
      spriteUrl,
      heroName,
      inputLocked,
      highlightedRoom,
      giftsCount,
    });

    gameRef.current = game;

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (spriteUrl) {
      gameEvents.emit('react:update-sprite', spriteUrl);
    }
  }, [spriteUrl]);

  useEffect(() => {
    gameEvents.emit('react:set-lock', inputLocked);
  }, [inputLocked]);

  useEffect(() => {
    gameEvents.emit('react:highlight-room', highlightedRoom);
  }, [highlightedRoom]);

  useEffect(() => {
    gameEvents.emit('react:update-gifts', giftsCount);
  }, [giftsCount]);

  return (
    <div
      ref={containerRef}
      className="w-full overflow-hidden rounded-[2rem] border-4 border-white/90 bg-slate-950 shadow-[0_20px_50px_rgba(30,27,75,0.28)] ring-1 ring-indigo-200"
      style={{ aspectRatio: '800 / 540' }}
    />
  );
}