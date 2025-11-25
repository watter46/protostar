"use client";

import React, { memo, useEffect, useRef } from 'react';
import { getStarColor } from './utils';
// import { cn } from '@/lib/utils'; // お前の環境のutilsを使うこと
// import { getStarColor } from './utils'; // 必要なら戻せ

// Tailwindのクラス結合用簡易関数 (cnがない場合用)
function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(' ');
}

interface StarProps {
  id: string;
  text: string;
  x: number;
  y: number;
  // ★追加: 個別にサイズを指定できるようにする (デフォルト96px)
  size?: number; 
  registerStar: (id: string, initialPos: { x: number; y: number }, radius: number, element: HTMLElement) => void;
  unregisterStar: (id: string) => void;
  onPointerDown: (e: React.PointerEvent, id: string) => void;
}

export const Star = memo(({ 
  id, 
  text, 
  x, 
  y, 
  size = 96, // デフォルト直径 (w-24相当)
  registerStar, 
  unregisterStar, 
  onPointerDown 
}: StarProps) => {
  const elementRef = useRef<HTMLDivElement>(null);
  
  // 半径は直径の半分
  const radius = size / 2;

  useEffect(() => {
    if (elementRef.current) {
      // ★重要: CSSのサイズ(radius)を正確に物理エンジンに伝える
      registerStar(id, { x, y }, radius, elementRef.current);
    }
    return () => unregisterStar(id);
  }, [id, x, y, radius, registerStar, unregisterStar]); // radiusが変われば再登録される

  return (
    <div
      ref={elementRef}
      onPointerDown={(e) => onPointerDown(e, id)}
      className={cn(
        "absolute top-0 left-0 rounded-full",
        "flex items-center justify-center text-center p-2",
        "cursor-grab active:cursor-grabbing touch-none select-none",
        // --- 以前の装飾 ---
        "bg-white/5 border",
        `${getStarColor(text)}`,
        "shadow-[0_0_15px_rgba(255,255,255,0.05)]",
        "transition-colors duration-300 hover:bg-white/10 hover:border-white/20",
        // ------------------
        "will-change-transform"
      )}
      style={{
        // Tailwindのクラスではなくstyleで動的にサイズを指定する
        // これにより、物理半径との不整合を絶対に防ぐ
        width: `${size}px`,
        height: `${size}px`,
        // 初期位置 (Hooksがマウント後にtranslate3dを上書きする)
        transform: `translate3d(${x - radius}px, ${y - radius}px, 0)`,
      }}
    >
      <span className="text-[11px] font-medium text-white/90 drop-shadow-md line-clamp-3 pointer-events-none leading-tight tracking-wide">
        {text}
      </span>
    </div>
  );
});

Star.displayName = 'Star';