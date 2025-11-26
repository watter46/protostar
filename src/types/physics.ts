export interface Point {
  x: number;
  y: number;
}

export interface Velocity {
  vx: number;
  vy: number;
}

export interface PhysicsBody {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  isDragging: boolean;
  element: HTMLElement | null;
}

export interface FusionEvent {
  starId1: string;
  starId2: string;
  newX: number;
  newY: number;
  newRadius: number;
  newMass: number;
}

export interface PhysicsHookOptions {
  onFusion?: (event: FusionEvent) => void;
  onTargetLock?: (targetId: string | null) => void;
}