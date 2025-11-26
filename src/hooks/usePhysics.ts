import { useEffect, useRef, useCallback } from 'react';
import Matter from 'matter-js';
import type { PhysicsHookOptions, FusionEvent } from '@/types/physics';

const SETTINGS = {
  ENGINE_ITERATIONS: 8,
  COLLISION_BUFFER: 1, 
  WALL_THICKNESS: 500,
  WALL_RESTITUTION: 1.0, 
  RESTITUTION: 0.8,
  FRICTION: 0.1,
  FRICTION_AIR: 0.02,
  MOUSE_STIFFNESS: 0.9, 
  THROW_POWER: 1.8,
  DRIFT_FORCE: 0.003,
  DRIFT_SPEED_SCALE: 0.0001,
  DRIFT_THRESHOLD: 0.2,
  
  // Fusion Settings
  FUSION_DISTANCE_MULTIPLIER: 1.2,
  FUSION_MAX_SPEED: 8.0, 
  
  // Scale Animation
  SCALE_TARGET_LOCKED: 1.3,
  SCALE_NORMAL: 1.0,
  SCALE_LERP: 0.2,
};

const CATEGORY = {
  WALL: 0x0001,
  STAR: 0x0002,
};

interface StarData {
  body: Matter.Body;
  element: HTMLElement;
  visualRadius: number;
  driftOffset: number;
  currentScale: number;
  mass: number;
}

export function usePhysics(options?: PhysicsHookOptions) {
  const { onFusion, onTargetLock } = options || {};
  
  const engineRef = useRef<Matter.Engine | null>(null);
  const runnerRef = useRef<Matter.Runner | null>(null);
  const renderLoopRef = useRef<number | null>(null);
  
  const starsRef = useRef<Map<string, StarData>>(new Map());
  const dragConstraintRef = useRef<Matter.Constraint | null>(null);
  const isDraggingRef = useRef<string | null>(null);
  const targetBodyRef = useRef<string | null>(null);

  useEffect(() => {
    const engine = Matter.Engine.create({
      gravity: { x: 0, y: 0 },
      positionIterations: SETTINGS.ENGINE_ITERATIONS,
      velocityIterations: SETTINGS.ENGINE_ITERATIONS,
    });
    engineRef.current = engine;

    const runner = Matter.Runner.create();
    runnerRef.current = runner;
    Matter.Runner.run(runner, engine);

    const updateWalls = () => {
      if (!engineRef.current) return;
      const world = engineRef.current.world;
      const w = window.innerWidth;
      const h = window.innerHeight;

      const walls = Matter.Composite.allBodies(world).filter(b => b.label === 'wall');
      Matter.Composite.remove(world, walls);

      const t = SETTINGS.WALL_THICKNESS;
      const opts = { 
        isStatic: true, 
        label: 'wall', 
        restitution: SETTINGS.WALL_RESTITUTION, 
        friction: 0, 
        slop: 0, 
        render: { visible: false },
        collisionFilter: {
          category: CATEGORY.WALL,
          mask: CATEGORY.STAR,
        }
      };

      Matter.Composite.add(world, [
        Matter.Bodies.rectangle(w / 2, -t / 2, w + t * 2, t, opts),
        Matter.Bodies.rectangle(w / 2, h + t / 2, w + t * 2, t, opts),
        Matter.Bodies.rectangle(w + t / 2, h / 2, t, h + t * 2, opts),
        Matter.Bodies.rectangle(-t / 2, h / 2, t, h + t * 2, opts),
      ]);
    };

    updateWalls();
    
    const handleResize = () => {
      updateWalls();
    };
    window.addEventListener('resize', handleResize);

    // --- GAME LOOP ---
    const loop = () => {
      if (!engineRef.current) return;
      
      const now = performance.now();
      const isDragging = isDraggingRef.current !== null;

      starsRef.current.forEach((star, id) => {
        const { body, element, visualRadius, driftOffset } = star;

        // === FAILSAFE ===
        if (!isDragging) {
          if (body.isStatic) Matter.Body.setStatic(body, false);
          if (body.isSensor) body.isSensor = false;
          if (element.hasAttribute('data-locked')) element.removeAttribute('data-locked');
        }

        // 1. Drift Logic
        if (isDraggingRef.current !== id && targetBodyRef.current !== id) {
          const speed = Matter.Vector.magnitude(body.velocity);
          if (speed < SETTINGS.DRIFT_THRESHOLD) {
            const timeScale = now * SETTINGS.DRIFT_SPEED_SCALE;
            const forceX = Math.cos(timeScale + driftOffset) * SETTINGS.DRIFT_FORCE;
            const forceY = Math.sin(timeScale + driftOffset) * SETTINGS.DRIFT_FORCE;
            Matter.Body.applyForce(body, body.position, { x: forceX, y: forceY });
          }
        }

        // 2. Scale Animation
        const isLocked = element.getAttribute('data-locked') === 'true';
        const targetScale = isLocked ? SETTINGS.SCALE_TARGET_LOCKED : SETTINGS.SCALE_NORMAL;
        star.currentScale += (targetScale - star.currentScale) * SETTINGS.SCALE_LERP;

        // 3. DOM Sync
        const { x, y } = body.position;
        element.style.transform = `translate3d(${x - visualRadius}px, ${y - visualRadius}px, 0) scale(${star.currentScale})`;
      });
      
      renderLoopRef.current = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (renderLoopRef.current) cancelAnimationFrame(renderLoopRef.current);
      if (runnerRef.current) Matter.Runner.stop(runnerRef.current);
      if (engineRef.current) Matter.Engine.clear(engineRef.current);
    };
  }, []);

  const calculateDistance = useCallback((pos1: Matter.Vector, pos2: Matter.Vector): number => {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }, []);

  const clampPosition = useCallback((x: number, y: number, radius: number): { x: number; y: number } => {
    const minX = radius + SETTINGS.COLLISION_BUFFER;
    const minY = radius + SETTINGS.COLLISION_BUFFER;
    const maxX = window.innerWidth - (radius + SETTINGS.COLLISION_BUFFER);
    const maxY = window.innerHeight - (radius + SETTINGS.COLLISION_BUFFER);
    
    return {
      x: Math.max(minX, Math.min(maxX, x)),
      y: Math.max(minY, Math.min(maxY, y)),
    };
  }, []);

  const findClosestStar = useCallback((activeId: string): StarData | null => {
    const activeStar = starsRef.current.get(activeId);
    if (!activeStar) return null;

    let closestStar: StarData | null = null;
    let closestDistance = Infinity;

    starsRef.current.forEach((star, id) => {
      if (id === activeId) return;
      
      const distance = calculateDistance(activeStar.body.position, star.body.position);
      const threshold = (activeStar.visualRadius + star.visualRadius) * SETTINGS.FUSION_DISTANCE_MULTIPLIER;
      
      if (distance < threshold && distance < closestDistance) {
        closestDistance = distance;
        closestStar = star;
      }
    });

    return closestStar;
  }, [calculateDistance]);

  // ★修正: mass引数を追加
  const registerStar = useCallback((id: string, initialPos: { x: number; y: number }, visualRadius: number, mass: number, element: HTMLElement) => {
    if (!engineRef.current || starsRef.current.has(id)) return;

    const physicsRadius = visualRadius + SETTINGS.COLLISION_BUFFER;

    const body = Matter.Bodies.circle(initialPos.x, initialPos.y, physicsRadius, {
      label: id,
      restitution: SETTINGS.RESTITUTION,
      friction: SETTINGS.FRICTION,
      frictionAir: SETTINGS.FRICTION_AIR,
      inertia: Infinity,
      inverseInertia: 0,
      slop: 0,
      collisionFilter: {
        category: CATEGORY.STAR,
        mask: CATEGORY.WALL | CATEGORY.STAR,
      },
    });

    Matter.Composite.add(engineRef.current.world, body);
    const driftOffset = Math.random() * Math.PI * 2;
    // ★ massを保存
    starsRef.current.set(id, { body, element, visualRadius, driftOffset, currentScale: 1.0, mass });
  }, []);

  const unregisterStar = useCallback((id: string) => { 
    const star = starsRef.current.get(id);
    if (star && engineRef.current) {
      Matter.Composite.remove(engineRef.current.world, star.body);
      starsRef.current.delete(id);
    }
  }, []);

  const onPointerDown = useCallback((e: React.PointerEvent, id: string) => {
    const star = starsRef.current.get(id);
    if (!star || !engineRef.current) return;

    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    isDraggingRef.current = id;

    if (dragConstraintRef.current) Matter.Composite.remove(engineRef.current.world, dragConstraintRef.current);

    const constraint = Matter.Constraint.create({
      pointA: { x: e.clientX, y: e.clientY },
      bodyB: star.body,
      pointB: { x: 0, y: 0 },
      stiffness: SETTINGS.MOUSE_STIFFNESS,
      damping: 0,
      length: 0,
      render: { visible: false }
    });

    Matter.Composite.add(engineRef.current.world, constraint);
    dragConstraintRef.current = constraint;

    const onMove = (ev: PointerEvent) => {
      if (dragConstraintRef.current) {
        const minX = star.visualRadius + SETTINGS.COLLISION_BUFFER;
        const minY = star.visualRadius + SETTINGS.COLLISION_BUFFER;
        const maxX = window.innerWidth - (star.visualRadius + SETTINGS.COLLISION_BUFFER);
        const maxY = window.innerHeight - (star.visualRadius + SETTINGS.COLLISION_BUFFER);

        const clampedX = Math.max(minX, Math.min(maxX, ev.clientX));
        const clampedY = Math.max(minY, Math.min(maxY, ev.clientY));

        dragConstraintRef.current.pointA = { x: clampedX, y: clampedY };
        
        const speed = Matter.Vector.magnitude(star.body.velocity);
        let newTargetId = null;

        if (targetBodyRef.current) {
          const closestStar = findClosestStar(id);
          if (closestStar && closestStar.body.label === targetBodyRef.current) {
            newTargetId = targetBodyRef.current;
          }
        } 
        else {
          if (speed < SETTINGS.FUSION_MAX_SPEED) {
            const closestStar = findClosestStar(id);
            newTargetId = closestStar ? closestStar.body.label : null;
          }
        }
        
        if (newTargetId !== targetBodyRef.current) {
          if (targetBodyRef.current) {
            const prevTarget = starsRef.current.get(targetBodyRef.current);
            if (prevTarget) {
              prevTarget.element.removeAttribute('data-locked');
              Matter.Body.setStatic(prevTarget.body, false);
              prevTarget.body.isSensor = false;
            }
          }
          
          if (newTargetId) {
            const newTarget = starsRef.current.get(newTargetId);
            if (newTarget) {
              newTarget.element.setAttribute('data-locked', 'true');
              Matter.Body.setStatic(newTarget.body, true);
              newTarget.body.isSensor = true;
            }
          }
          
          targetBodyRef.current = newTargetId;
          onTargetLock?.(newTargetId);
        }
      }
    };

    const onUp = (ev: PointerEvent) => {
      if (isDraggingRef.current !== id) return;
      isDraggingRef.current = null;
      target.releasePointerCapture(ev.pointerId);

      if (dragConstraintRef.current && engineRef.current) {
        Matter.Composite.remove(engineRef.current.world, dragConstraintRef.current);
        dragConstraintRef.current = null;
      }

      if (targetBodyRef.current && engineRef.current) {
        const targetStar = starsRef.current.get(targetBodyRef.current);
        
        if (targetStar) {
          const pos1 = star.body.position;
          const pos2 = targetStar.body.position;
          const midX = (pos1.x + pos2.x) / 2;
          const midY = (pos1.y + pos2.y) / 2;
          
          const r1 = star.visualRadius;
          const r2 = targetStar.visualRadius;
          const newRadius = Math.sqrt(r1 * r1 + r2 * r2);
          // ★追加: 質量を加算
          const newMass = star.mass + targetStar.mass;
          
          const clampedPos = clampPosition(midX, midY, newRadius);
          
          Matter.Composite.remove(engineRef.current.world, [star.body, targetStar.body]);
          starsRef.current.delete(id);
          starsRef.current.delete(targetBodyRef.current);
          
          const fusionEvent: FusionEvent = {
            starId1: id,
            starId2: targetBodyRef.current,
            newX: clampedPos.x,
            newY: clampedPos.y,
            newRadius: newRadius,
            newMass: newMass, // ★イベントに含める
          };
          onFusion?.(fusionEvent);
        }
      } else {
        Matter.Body.setVelocity(star.body, {
          x: star.body.velocity.x * SETTINGS.THROW_POWER,
          y: star.body.velocity.y * SETTINGS.THROW_POWER
        });
      }
      
      if (targetBodyRef.current) {
        const prevTarget = starsRef.current.get(targetBodyRef.current);
        if (prevTarget) {
          prevTarget.element.removeAttribute('data-locked');
          Matter.Body.setStatic(prevTarget.body, false);
          prevTarget.body.isSensor = false; 
        }
      }

      targetBodyRef.current = null;
      onTargetLock?.(null);

      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }, [findClosestStar, clampPosition, onFusion, onTargetLock]);

  return { registerStar, unregisterStar, onPointerDown };
}