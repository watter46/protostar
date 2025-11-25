import { useEffect, useRef, useCallback } from 'react';
import Matter from 'matter-js';

// --- PHYSICS CONSTANTS ---
const SETTINGS = {
  ENGINE_ITERATIONS: 8,
  
  // 衝突判定の余白
  COLLISION_BUFFER: 1, 

  // 壁
  WALL_THICKNESS: 500,
  WALL_RESTITUTION: 1.0, 

  // Star
  RESTITUTION: 0.8,
  FRICTION: 0.1,
  FRICTION_AIR: 0.02,
  
  // 操作
  MOUSE_STIFFNESS: 0.8,
  THROW_POWER: 1.8,
  
  // Drift
  DRIFT_FORCE: 0.003,
  DRIFT_SPEED_SCALE: 0.0001,
  DRIFT_THRESHOLD: 0.2,
};

interface StarData {
  body: Matter.Body;
  element: HTMLElement;
  visualRadius: number;
  driftOffset: number;
}

export function usePhysics() {
  const engineRef = useRef<Matter.Engine | null>(null);
  const runnerRef = useRef<Matter.Runner | null>(null);
  const renderLoopRef = useRef<number | null>(null);
  
  const starsRef = useRef<Map<string, StarData>>(new Map());
  const dragConstraintRef = useRef<Matter.Constraint | null>(null);
  const isDraggingRef = useRef<string | null>(null);

  // 1. Engine Initialization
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
        render: { visible: false }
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

    // 2. Game Loop
    const loop = () => {
      if (!engineRef.current) return;
      
      const now = performance.now();

      starsRef.current.forEach(({ body, element, visualRadius, driftOffset }, id) => {
        // Drift Logic
        if (isDraggingRef.current !== id) {
          const speed = Matter.Vector.magnitude(body.velocity);
          if (speed < SETTINGS.DRIFT_THRESHOLD) {
            const timeScale = now * SETTINGS.DRIFT_SPEED_SCALE;
            const forceX = Math.cos(timeScale + driftOffset) * SETTINGS.DRIFT_FORCE;
            const forceY = Math.sin(timeScale + driftOffset) * SETTINGS.DRIFT_FORCE;
            Matter.Body.applyForce(body, body.position, { x: forceX, y: forceY });
          }
        }

        // DOM Sync
        const { x, y } = body.position;
        element.style.transform = `translate3d(${x - visualRadius}px, ${y - visualRadius}px, 0)`;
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

  // 3. Register Star
  const registerStar = useCallback((id: string, initialPos: { x: number; y: number }, visualRadius: number, element: HTMLElement) => {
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
    });

    Matter.Composite.add(engineRef.current.world, body);
    const driftOffset = Math.random() * Math.PI * 2;
    starsRef.current.set(id, { body, element, visualRadius, driftOffset });
  }, []);

  const unregisterStar = useCallback((id: string) => { 
    const star = starsRef.current.get(id);
    if (star && engineRef.current) {
      Matter.Composite.remove(engineRef.current.world, star.body);
      starsRef.current.delete(id);
    }
  }, []);

  // 4. Interaction (Radius-Aware Clamp)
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
        // ★修正: 半径を考慮してClampする
        // これで中心点が壁際まで行かなくなり、めり込みが物理的に不可能になる
        const minX = star.visualRadius + SETTINGS.COLLISION_BUFFER;
        const minY = star.visualRadius + SETTINGS.COLLISION_BUFFER;
        const maxX = window.innerWidth - (star.visualRadius + SETTINGS.COLLISION_BUFFER);
        const maxY = window.innerHeight - (star.visualRadius + SETTINGS.COLLISION_BUFFER);

        const clampedX = Math.max(minX, Math.min(maxX, ev.clientX));
        const clampedY = Math.max(minY, Math.min(maxY, ev.clientY));

        dragConstraintRef.current.pointA = { x: clampedX, y: clampedY };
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

      Matter.Body.setVelocity(star.body, {
        x: star.body.velocity.x * SETTINGS.THROW_POWER,
        y: star.body.velocity.y * SETTINGS.THROW_POWER
      });

      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }, []);

  return { registerStar, unregisterStar, onPointerDown };
}