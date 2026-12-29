// The companies we work with. Their logos move slowly by, and a finger, the mouse or the trackpad can
// push them on and back. They stand still when all of them fit, and for people who asked for less motion.
import { useEffect, useRef, useState } from "preact/hooks";
import { useSite } from "../site.ts";
import { texts } from "../texts.ts";
import type { Company } from "../types.ts";

const SPEED = 24; // pixels a second
const REST = 4000; // milliseconds, after somebody has pushed them

const { logos: say } = texts;
export const logoFile = (file: string): string => (PREVIEW ? `logos/${file}` : `/logos/${file}`);

// Every logo gets the same area, so that a wide one doesn't look bigger than a round one.
const heightOf = (width: number, height: number) => Math.round(Math.min(52, Math.max(22, Math.sqrt((3600 * height) / width))));

function Logo({ name, logo }: Company) {
  const [broken, setBroken] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  // It may have failed before the page's script was there to hear it.
  useEffect(() => {
    if (image.current?.complete && image.current.naturalWidth === 0) setBroken(true);
  }, []);
  if (!logo || broken) return <span>{name}</span>;
  const { file, width, height } = logo;
  return (
    <img
      ref={image}
      src={logoFile(file)}
      alt={name}
      width={width}
      height={height}
      style={{ "--height": `${heightOf(width, height)}px` }}
      fetchpriority="low"
      decoding="async"
      draggable={false}
      onError={() => setBroken(true)}
    />
  );
}

export function Logos() {
  const { companies = [] } = useSite().start;
  if (companies.length === 0) return null;
  // The place at the left edge is the first to leave, so the last company stands there.
  return <Row companies={[...companies.slice(-1), ...companies.slice(0, -1)]} />;
}

function Row({ companies }: { companies: Company[] }) {
  const row = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const mover = useRef<Mover | null>(null);
  // The list is there as often as it takes to fill the row while it moves. Once, and it stands still.
  const [{ copies, width }, setSize] = useState({ copies: 1, width: 0 });
  const [stopped, setStopped] = useState(false);
  const moves = copies > 1;

  useEffect(() => {
    const [view, one] = [row.current as Element, list.current as Element];
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const measure = () => {
      const [room, width] = [view.clientWidth, one.getBoundingClientRect().width];
      const copies = calm.matches || width <= room ? 1 : Math.ceil(room / width) + 1;
      setSize((before) => (before.copies === copies && before.width === width ? before : { copies, width }));
    };
    const watch = new ResizeObserver(measure);
    watch.observe(view);
    watch.observe(one);
    calm.addEventListener("change", measure);
    return () => {
      watch.disconnect();
      calm.removeEventListener("change", measure);
    };
  }, []);

  const passed = useRef(0);
  useEffect(() => {
    if (!moves) return;
    const now = (mover.current = createMover((row.current as Element).firstElementChild as Element, width, passed.current));
    return () => {
      passed.current = now.end();
      mover.current = null;
    };
  }, [moves, width]);
  useEffect(() => mover.current?.stop(stopped), [stopped, moves, width]);

  return (
    <section class="logos">
      <h2>{say.title}</h2>
      <div
        ref={row}
        class={moves ? "row moves" : "row"}
        onPointerDown={(event) => mover.current?.press(event)}
        onPointerMove={(event) => mover.current?.drag(event)}
        onPointerUp={(event) => mover.current?.release(event)}
        onPointerCancel={(event) => mover.current?.release(event)}
        onPointerEnter={(event) => event.pointerType === "mouse" && mover.current?.over(true)}
        onPointerLeave={() => mover.current?.over(false)}
        onWheel={(event) => mover.current?.wheel(event)}
      >
        <div>
          {Array.from({ length: copies }, (_, copy) => (
            <ul key={copy} ref={copy === 0 ? list : undefined} aria-hidden={copy > 0 ? "true" : undefined}>
              {companies.map((company) => (
                <li key={company.name}>
                  <Logo {...company} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      {moves && (
        <button class="btn hold" type="button" onClick={() => setStopped(!stopped)}>
          {stopped ? say.move : say.stop}
        </button>
      )}
    </section>
  );
}

type Mover = ReturnType<typeof createMover>;

// Moves the lists by the width of one, over and over. The browser does that by itself, so it stays
// smooth while the page is busy. `passed`: how much of the first list has gone by already, from 0 to 1.
function createMover(track: Element, width: number, passed: number) {
  const round = (width / SPEED) * 1000;
  const run = track.animate({ transform: ["translateX(0)", `translateX(${-width}px)`] }, { duration: round, iterations: Infinity });
  const at = () => (((run.currentTime as number) / round) % 1) + 1; // from 1 to 2, so that it can be pushed back as well
  run.currentTime = (1 + passed) * round;

  let finger: { id: number; x: number; time: number; speed: number } | null = null;
  let [over, stopped, resting, rolling] = [false, false, 0, 0];
  const settle = () => (finger || over || stopped || resting || rolling ? run.pause() : run.play());
  const push = (pixels: number) => void (run.currentTime = (at() + pixels / width) * round);

  const rest = () => {
    clearTimeout(resting);
    resting = window.setTimeout(() => {
      resting = 0;
      settle();
    }, REST);
    settle();
  };
  // A swipe rolls out.
  const roll = (speed: number, last: number) => {
    rolling = requestAnimationFrame((now) => {
      const seconds = Math.min(0.05, Math.max(0, now - last) / 1000);
      push(speed * seconds);
      const slower = speed * Math.exp(-4 * seconds);
      if (Math.abs(slower) > SPEED) return roll(slower, now);
      rolling = 0;
      rest();
    });
  };

  return {
    press(event: PointerEvent) {
      if (event.button !== 0 || event.ctrlKey) return; // that opens the browser's own menu, and it never says when it is let go
      cancelAnimationFrame(rolling);
      rolling = 0;
      finger = { id: event.pointerId, x: event.clientX, time: event.timeStamp, speed: 0 };
      (event.currentTarget as Element).setPointerCapture(event.pointerId);
      settle();
    },
    drag(event: PointerEvent) {
      if (finger?.id !== event.pointerId) return;
      const pixels = finger.x - event.clientX;
      const speed = (pixels / Math.max(4, event.timeStamp - finger.time)) * 1000;
      finger = { id: finger.id, x: event.clientX, time: event.timeStamp, speed: finger.speed * 0.4 + speed * 0.6 };
      push(pixels);
    },
    // Whoever held it still before letting go doesn't want it to roll.
    release(event: PointerEvent) {
      if (finger?.id !== event.pointerId) return;
      const { time, speed } = finger;
      finger = null;
      if (event.type === "pointerup" && event.timeStamp - time < 80) roll(speed, performance.now());
      rest();
    },
    // Two fingers on a trackpad. Up and down still scrolls the page.
    wheel(event: WheelEvent) {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      push(event.deltaMode ? event.deltaX * 16 : event.deltaX);
      rest();
    },
    over(mouse: boolean) {
      over = mouse;
      settle();
    },
    stop(now: boolean) {
      stopped = now;
      settle();
    },
    end() {
      const passed = at() - 1;
      clearTimeout(resting);
      cancelAnimationFrame(rolling);
      run.cancel();
      return passed;
    },
  };
}
