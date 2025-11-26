"use client";

import React, { memo, useEffect, useRef } from 'react';
import { getStarColor, calculateStarSize } from './utils';
import { cn } from '@/lib';

interface StarProps {
  id: string;
  text: string;
  x: number;
  y: number;
  mass?: number; 
  registerStar: (id: string, initialPos: { x: number; y: number }, visualRadius: number, mass: number, element: HTMLElement) => void;
  unregisterStar: (id: string) => void;
  onPointerDown: (e: React.PointerEvent, id: string) => void;
}

export const Star = memo(({ 
  id, 
  text, 
  x, 
  y, 
  mass = 1,
  registerStar, 
  unregisterStar, 
  onPointerDown 
}: StarProps) => {
  const elementRef = useRef<HTMLDivElement>(null);
  
  const size = calculateStarSize(mass);
  const radius = size / 2;

  useEffect(() => {
    if (elementRef.current) {
      registerStar(id, { x, y }, radius, mass, elementRef.current);
    }
    return () => unregisterStar(id);
  }, [id, x, y, radius, mass, registerStar, unregisterStar]); 

  return (
    <div
      ref={elementRef}
      onPointerDown={(e) => onPointerDown(e, id)}
      className={cn(
        "absolute top-0 left-0 rounded-full",
        "flex items-center justify-center text-center p-2",
        "cursor-grab active:cursor-grabbing touch-none select-none",
        "bg-white/5 border",
        `${getStarColor(text)}`,
        "shadow-[0_0_15px_rgba(255,255,255,0.05)]",
        "transition-colors duration-300 hover:bg-white/10 hover:border-white/20",
        "will-change-transform"
      )}
      style={{
        width: `${size}px`,
        height: `${size}px`,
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