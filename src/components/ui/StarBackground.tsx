"use client";

import React, { useEffect, useState } from 'react';

// 星の数
const STAR_COUNT = 200;

export const StarBackground = React.memo(() => {
  // 初期値は空文字 (サーバーとクライアントの整合性を保つため)
  const [starsShadow, setStarsShadow] = useState("");

  useEffect(() => {
    // マウント後 (クライアントのみ) にランダム値を生成
    let shadow = "";
    const width = typeof window !== 'undefined' ? window.innerWidth : 2000;
    const height = typeof window !== 'undefined' ? window.innerHeight : 2000;

    for (let i = 0; i < STAR_COUNT; i++) {
      const x = Math.floor(Math.random() * width);
      const y = Math.floor(Math.random() * height);
      const opacity = Math.random().toFixed(2);
      
      shadow += `${x}px ${y}px 0 rgba(255, 255, 255, ${opacity}), `;
    }
    
    setStarsShadow(shadow.slice(0, -2));
  }, []);

  // Hydration前は何も表示しない（あるいはプレースホルダーを表示する）
  // これでエラーは消える
  if (!starsShadow) return <div className="fixed inset-0 -z-10 bg-slate-950" />;

  return (
    <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
      {/* Deep Space Gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#020617] via-[#0f172a] to-[#020617]" />
      
      {/* Stars Layer 1: Static */}
      <div 
        className="absolute w-[1px] h-[1px] rounded-full bg-transparent"
        style={{ boxShadow: starsShadow }} 
      />

      {/* Stars Layer 2: Pulse Animation */}
      <div className="absolute inset-0 animate-pulse-slow" />

      {/* Radial Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03)_0%,transparent_70%)]" />
      
      <style jsx>{`
        .animate-pulse-slow {
          animation: pulse 8s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 0.7; }
        }
      `}</style>
    </div>
  );
});

StarBackground.displayName = 'StarBackground';