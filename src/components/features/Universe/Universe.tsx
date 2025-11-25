"use client";

import React, { useEffect, useState, useRef } from 'react';
import { usePhysics } from '@/hooks/usePhysics';
import { Star } from '@/components/features/Star/Star';
import { StarBackground } from '@/components/ui/StarBackground';

// モックデータ: 意識高い系のワードで埋めておく
const INITIAL_IDEAS = [
  'Quantum', 'Blockchain', 'AI Agent', 'Neural Link', 
  'Zero Knowledge', 'Metaverse', 'Spatial', 'Generative',
  'Hyper Scale', 'Edge Compute', 'Dark Mode', 'Glassmorphism',
  'Serverless', 'Microservices', 'Rust'
];

interface StarData {
  id: string;
  text: string;
  x: number;
  y: number;
}

export default function Universe() {
  const { registerStar, unregisterStar, onPointerDown } = usePhysics();
  const [stars, setStars] = useState<StarData[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // クライアントサイドでのみ座標計算を行う
    const w = window.innerWidth;
    const h = window.innerHeight;
    
    // Starのサイズ (Visual Radius 48px + Buffer)
    // 少し余裕を持たせて半径60pxとして計算する
    const RADIUS = 60; 
    const generatedStars: StarData[] = [];

    // 重なり回避の配置ロジック
    for (let i = 0; i < INITIAL_IDEAS.length; i++) {
      let x, y;
      let overlapping = false;
      let attempts = 0;
      const maxAttempts = 100; // 無限ループ防止

      do {
        overlapping = false;
        // 壁際すぎない位置にランダム生成
        // マージンを大きく取って「中央寄り」に集めるとなお良い
        const padding = 100;
        x = padding + Math.random() * (w - padding * 2);
        y = padding + Math.random() * (h - padding * 2);

        // 既存の星との距離チェック
        for (const existing of generatedStars) {
          const dx = existing.x - x;
          const dy = existing.y - y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          // 2つの半径分の距離が必要 (ここでは余裕を見て)
          if (distance < RADIUS * 2.5) {
            overlapping = true;
            break;
          }
        }
        attempts++;
      } while (overlapping && attempts < maxAttempts);

      // 配置に成功、または諦めた場合に追加
      generatedStars.push({
        id: `idea-${i}`,
        text: INITIAL_IDEAS[i],
        x: x,
        y: y,
      });
    }

    setStars(generatedStars);
  }, []);

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-dvh overflow-hidden touch-none bg-transparent"
    >
      <StarBackground />

      {stars.map((star) => (
        <Star
          key={star.id}
          id={star.id}
          text={star.text}
          x={star.x}
          y={star.y}
          registerStar={registerStar}
          unregisterStar={unregisterStar}
          onPointerDown={onPointerDown}
        />
      ))}
    </div>
  );
}