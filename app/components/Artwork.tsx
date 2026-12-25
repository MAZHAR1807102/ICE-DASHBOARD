'use client';

import { useEffect, useRef } from 'react';

// A living backdrop: hundreds of fine lines drifting through a slowly turning current, like wind on
// water. Each line is a particle drawn with its recent path as a tail, so nothing smears or ghosts.
// The pointer stirs a soft whirl where it moves. A few lines are drawn in volt yellow.
//
// tone "dark" draws pale lines for ink panels; "light" draws ink lines for white pages.
// intensity "bold" is the full artwork; "calm" is fewer, fainter, slower lines behind working pages.
// It pauses when the tab is hidden or the canvas is off screen, and with reduced motion it draws one
// still frame.

type Props = { tone?: 'dark' | 'light'; intensity?: 'bold' | 'calm'; className?: string };

type P = { x: number[]; y: number[]; head: number; len: number; age: number; life: number; volt: boolean; w: number };

const TAIL = 56;

export default function Artwork({ tone = 'dark', intensity = 'bold', className = '' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const bold = intensity === 'bold';
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const line = tone === 'dark' ? '207,236,242' : '33,63,70';
    const volt = '242,234,29';
    const alpha = tone === 'dark' ? (bold ? 0.7 : 0.4) : bold ? 0.42 : 0.13;
    const speed = bold ? 1.9 : 1.2;
    const frameGap = bold ? 1000 / 60 - 2 : 1000 / 30 - 2; // bold is capped at ~60 fps (120 Hz screens too); calm backdrops run at ~30 fps

    let w = 0, h = 0, dpr = 1;
    const parts: P[] = [];
    let t = Math.random() * 1000;
    let drawn = false;
    const mouse = { x: -9999, y: -9999, power: 0 };

    const spawn = (p?: P): P => {
      const x = Math.random() * w, y = Math.random() * h;
      const q = p ?? { x: new Array(TAIL), y: new Array(TAIL), head: 0, len: 0, age: 0, life: 0, volt: false, w: 1 };
      q.x.fill(x); q.y.fill(y);
      q.head = 0; q.len = 1; q.age = 0;
      if (!p) q.age = -Math.floor(Math.random() * 90); // first lines are born at different moments
      q.life = 160 + Math.random() * 320;
      q.volt = Math.random() < (bold ? 0.05 : 0.03);
      q.w = q.volt ? 1.6 : 0.6 + Math.random() * 0.9;
      return q;
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const want = Math.min(bold ? 700 : 260, Math.max(bold ? 140 : 60, Math.round((w * h) / (bold ? 1900 : 5200))));
      while (parts.length < want) parts.push(spawn());
      parts.length = want;
      parts.forEach((p) => { if (p.x[p.head] > w || p.y[p.head] > h) spawn(p); });
      if (drawn) draw(); // resizing a canvas wipes it: paint again straight away
    };

    // The current: layered waves that slowly change shape over time.
    const angle = (x: number, y: number) => {
      const s = 0.0021;
      let a = Math.sin(x * s + t * 0.31) * Math.cos(y * s * 1.3 - t * 0.23) * 2.2
        + Math.sin((x + y) * s * 0.55 + t * 0.17) * 1.4
        + Math.cos(Math.hypot(x - w * 0.62, y - h * 0.38) * s * 1.6 - t * 0.4) * 0.9;
      if (mouse.power > 0.01) {
        const dx = x - mouse.x, dy = y - mouse.y, d2 = dx * dx + dy * dy, R = 180;
        if (d2 < R * R * 4) {
          const k = Math.exp(-d2 / (R * R)) * mouse.power;
          a = a * (1 - k) + (Math.atan2(dy, dx) + Math.PI / 2 + 0.5) * k; // whirl around the pointer
        }
      }
      return a;
    };

    const step = () => {
      t += 0.0045 * speed;
      mouse.power *= 0.985;
      for (const p of parts) {
        const x = p.x[p.head], y = p.y[p.head];
        const a = angle(x, y);
        const v = speed * (p.volt ? 1.6 : 1.1);
        const nx = x + Math.cos(a) * v, ny = y + Math.sin(a) * v;
        p.head = (p.head + 1) % TAIL;
        p.x[p.head] = nx; p.y[p.head] = ny;
        p.len = Math.min(TAIL, p.len + 1);
        p.age++;
        if (p.age > p.life || nx < -20 || ny < -20 || nx > w + 20 || ny > h + 20) spawn(p);
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const p of parts) {
        if (p.len < 3) continue;
        // Fade in at birth and out at death, so lines appear and vanish softly.
        const life = Math.min(1, p.age / 50, (p.life - p.age) / 50);
        if (life <= 0) continue;
        // The tail is drawn in three pieces, fainter towards its end.
        for (let seg = 0; seg < 3; seg++) {
          const from = Math.floor((p.len - 1) * (seg / 3)), to = Math.floor((p.len - 1) * ((seg + 1) / 3));
          ctx.beginPath();
          for (let i = from; i <= to; i++) {
            const k = (p.head - (p.len - 1) + i + TAIL * 2) % TAIL;
            if (i === from) ctx.moveTo(p.x[k], p.y[k]); else ctx.lineTo(p.x[k], p.y[k]);
          }
          const a = (p.volt ? 0.95 : alpha) * life * (0.25 + 0.75 * ((seg + 1) / 3));
          ctx.strokeStyle = `rgba(${p.volt ? volt : line},${a.toFixed(3)})`;
          ctx.lineWidth = p.w;
          ctx.stroke();
        }
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Run the current for a moment before the first frame, so the page opens already full of lines.
    for (let i = 0; i < TAIL + 90; i++) step();
    draw();
    drawn = true;

    if (still) {
      return () => ro.disconnect();
    }

    let raf = 0, last = 0, visible = true;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < frameGap) return;
      last = now;
      step();
      draw();
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (visible && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); });
    io.observe(canvas);
    const onVis = () => run();
    document.addEventListener('visibilitychange', onVis);
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      mouse.power = Math.min(1, mouse.power + 0.08);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    run();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pointermove', onMove);
    };
  }, [tone, intensity]);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none block size-full ${className}`} />;
}
