"use client";

import { useEffect, useState, useRef, useCallback } from 'react';
import { usePhysics } from '@/hooks/usePhysics';
import { Star } from '@/components/features/Star/Star';
import { StarBackground } from '@/components/ui/StarBackground';
import { BASE_STAR_SIZE } from '@/components/features/Star/utils';
import type { FusionEvent } from '@/types/physics';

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
  mass: number; 
  isGenerating?: boolean;
}

const generateFusionIdea = async (text1: string, text2: string): Promise<string> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  return `${text1} × ${text2}`; 
};

export default function Universe() {
  const [stars, setStars] = useState<StarData[]>([]);
  const starsStateRef = useRef<StarData[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    starsStateRef.current = stars;
  }, [stars]);

  const handleFusion = useCallback(async (event: FusionEvent) => {
    const { starId1, starId2, newX, newY, newMass } = event;

    const currentStars = starsStateRef.current;
    const parent1 = currentStars.find(s => s.id === starId1);
    const parent2 = currentStars.find(s => s.id === starId2);

    if (!parent1 || !parent2) return;

    const newId = `star-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const newStar: StarData = {
      id: newId, 
      text: 'Fusing...',        
      x: newX,
      y: newY,
      mass: newMass, 
      isGenerating: true,       
    };

    setStars(prev => [
      ...prev.filter(s => s.id !== starId1 && s.id !== starId2),
      newStar
    ]);

    try {
      const newIdea = await generateFusionIdea(parent1.text, parent2.text);

      setStars(prev => prev.map(star => {
        if (star.id === newId) {
           return { ...star, text: newIdea, isGenerating: false };
        }
        return star;
      }));
    } catch (error) {
      console.error("Fusion Failed:", error);
      setStars(prev => prev.map(star => {
        if (star.id === newId) {
           return { ...star, text: "Error", isGenerating: false };
        }
        return star;
      }));
    }
  }, []); 

  const { registerStar, unregisterStar, onPointerDown } = usePhysics({
    onFusion: handleFusion,
  });

  // 初期化ロジック
  useEffect(() => {
    if (stars.length > 0) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    // ★修正: utilsからインポートした定数を使用
    const RADIUS = BASE_STAR_SIZE / 2; 
    const generatedStars: StarData[] = [];

    for (let i = 0; i < INITIAL_IDEAS.length; i++) {
      let x, y;
      let overlapping = false;
      let attempts = 0;

      do {
        overlapping = false;
        const padding = 100;
        x = padding + Math.random() * (w - padding * 2);
        y = padding + Math.random() * (h - padding * 2);

        for (const existing of generatedStars) {
          const dx = existing.x - x;
          const dy = existing.y - y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < RADIUS * 2.5) {
            overlapping = true;
            break;
          }
        }
        attempts++;
      } while (overlapping && attempts < 100);

      generatedStars.push({
        id: `idea-${i}`,
        text: INITIAL_IDEAS[i],
        x: x,
        y: y,
        mass: 1, 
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
          mass={star.mass} 
          registerStar={registerStar}
          unregisterStar={unregisterStar}
          onPointerDown={onPointerDown}
        />
      ))}
    </div>
  );
}