import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import HouseScene from './scenes/HouseScene';
import CatcherScene from './scenes/CatcherScene';
import { HOUSE_H, HOUSE_W } from './constants';
import { gameEvents } from './eventBus';

export default function PhaserGameCanvas({
  mode = 'house',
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

    const isHouse = mode === 'house';
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: isHouse ? HOUSE_W : 640,
      height: isHouse ? HOUSE_H : 380,
      backgroundColor: isHouse ? '#1e140e' : '#e0f2fe',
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
      scene: isHouse ? [HouseScene] : [CatcherScene],
    });

    game.scene.start(isHouse ? 'HouseScene' : 'CatcherScene', {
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
  }, [mode]);

  useEffect(() => {
    if (mode === 'house' && spriteUrl) {
      gameEvents.emit('react:update-sprite', spriteUrl);
    }
  }, [mode, spriteUrl]);

  useEffect(() => {
    if (mode === 'house') {
      gameEvents.emit('react:set-lock', inputLocked);
    }
  }, [mode, inputLocked]);

  useEffect(() => {
    if (mode === 'house') {
      gameEvents.emit('react:highlight-room', highlightedRoom);
    }
  }, [mode, highlightedRoom]);

  useEffect(() => {
    if (mode === 'house') {
      gameEvents.emit('react:update-gifts', giftsCount);
    }
  }, [mode, giftsCount]);

  return (
    <div
      ref={containerRef}
      className="w-full overflow-hidden rounded-3xl border-4 border-white shadow-2xl"
      style={{ aspectRatio: mode === 'house' ? '800 / 540' : '640 / 380' }}
    />
  );
}