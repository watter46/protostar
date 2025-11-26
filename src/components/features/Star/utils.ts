export const BASE_STAR_SIZE = 60;

export function calculateStarSize(mass: number): number {
  return BASE_STAR_SIZE * Math.sqrt(mass);
}

export function getStarColor(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = text.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const colors = [
    "shadow-[0_0_20px_rgba(6,182,212,0.5)] border-cyan-400/40 hover:shadow-[0_0_30px_rgba(6,182,212,0.7)]",
    "shadow-[0_0_20px_rgba(168,85,247,0.5)] border-purple-400/40 hover:shadow-[0_0_30px_rgba(168,85,247,0.7)]",
    "shadow-[0_0_20px_rgba(16,185,129,0.5)] border-emerald-400/40 hover:shadow-[0_0_30px_rgba(16,185,129,0.7)]",
    "shadow-[0_0_20px_rgba(244,63,94,0.5)] border-rose-400/40 hover:shadow-[0_0_30px_rgba(244,63,94,0.7)]",
    "shadow-[0_0_20px_rgba(245,158,11,0.5)] border-amber-400/40 hover:shadow-[0_0_30px_rgba(245,158,11,0.7)]",
    "shadow-[0_0_20px_rgba(59,130,246,0.5)] border-blue-400/40 hover:shadow-[0_0_30px_rgba(59,130,246,0.7)]",
  ];

  return colors[Math.abs(hash) % colors.length];
}