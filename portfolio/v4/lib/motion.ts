import type { createBrackets, Pose } from "./brackets";

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: Pose, b: Pose, t: number): Pose => ({
  x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), gap: mix(a.gap, b.gap, t), size: mix(a.size, b.size, t),
  tall: mix(a.tall, b.tall, t), roll: mix(a.roll, b.roll, t), spin: mix(a.spin, b.spin, t), rest: mix(a.rest, b.rest, t),
});

/** Eases a frame from one list item to the next. Kept in page coordinates, so it stays put while scrolling. */
class Holder {
  private at: number[] | null = null;
  /** how far it still has to travel, in px; negative is upwards */
  travel = 0;
  follow(x: number, y: number, halfW: number, halfH: number, ease: number) {
    const to = [x, y, halfW, halfH];
    const at = (this.at ??= to);
    to.forEach((v, i) => { at[i] += (v - at[i]) * ease; });
    this.travel = y - at[1];
    return { x: at[0], y: at[1], halfW: at[2], halfH: at[3] };
  }
}

const one = (s: string) => document.querySelector<HTMLElement>(s)!;
const all = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];

/**
 * Runs every scroll-driven animation from a single frame loop and returns its cleanup.
 * Content is server-rendered; this only moves and lights up what is already on the page.
 */
export function startMotion(canvas: HTMLCanvasElement): () => void {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = matchMedia("(hover: none), (pointer: coarse)").matches;
  // same conditions as the plain-list timeline in globals.css
  const flat = matchMedia("(max-height: 540px), (prefers-reduced-motion: reduce)");
  const controller = new AbortController(), { signal } = controller;

  const root = document.documentElement;
  const heroPin = one(".hero-pin"), sayPin = one(".say-pin"), pathPin = one(".path-pin"), track = one(".track");
  const name = one(".name"), n1 = one(".n1"), n2 = one(".n2"), bar = one(".bar"), progress = one(".prog i");
  const slot = one(".pslot"), cursor = one(".cursor");
  const words = all(".say .w"), rows = all(".row"), panels = all(".pan"), years = all(".yr"), groups = all(".grp"), pubs = all(".pub");
  const work = one(".work"), stack = one(".stack"), research = one(".research"), sayTag = one(".say-wrap .tag"), say = one(".say"), poster = one(".poster");

  let W = 0, H = 0, trackW = 0, docH = 1, heroY = 0, stickH = 0;
  let stops: { x: number; y: number; halfW: number; halfH: number }[] = [];
  let sayBox = { y: 0, halfH: 0 };
  const setWidth = new Map<HTMLElement, number>();

  let interacted = false;
  for (const type of ["wheel", "touchstart", "keydown"]) {
    addEventListener(type, () => { interacted = true; }, { passive: true, once: true, signal });
  }

  function layout() {
    const widthChanged = innerWidth !== W;
    W = innerWidth;
    H = innerHeight;
    // Phones fire resize when the address bar slides away; re-measuring then would make the page jump.
    if (touch && !widthChanged) return;
    stickH = one(".stick").offsetHeight;
    trackW = track.scrollWidth;
    pathPin.style.height = flat.matches ? "" : `${trackW - W + stickH * 1.15}px`;
    stops = years.map((y) => ({
      x: y.offsetLeft + y.offsetWidth / 2, y: y.offsetTop + y.offsetHeight / 2, halfW: y.offsetWidth / 2, halfH: y.offsetHeight / 2,
    }));
    // a wrapped list is as wide as its column; the braces should hug the text itself
    for (const g of groups) {
      const left = g.querySelector(".set")!.getBoundingClientRect().left;
      setWidth.set(g, Math.max(...[...g.querySelectorAll("li")].map((li) => li.getBoundingClientRect().right - left)));
    }
    const sayTop = sayTag.offsetTop, sayEnd = say.offsetTop + say.offsetHeight;
    sayBox = { y: (sayTop + sayEnd) / 2, halfH: (sayEnd - sayTop) / 2 };
    heroY = (n1.offsetTop + n1.offsetHeight + n2.offsetTop) / 2;
    docH = root.scrollHeight - H;
  }

  let mx = -99, my = -99, cx = -99, cy = -99, px = 0, py = 0, pxs = 0, pys = 0;
  if (!touch) {
    addEventListener("pointermove", (e) => {
      mx = e.clientX;
      my = e.clientY;
      px = (mx / W) * 2 - 1;
      py = (my / H) * 2 - 1;
      cursor.style.opacity = "1";
    }, { passive: true, signal });
    document.addEventListener("pointerover", (e) => {
      cursor.classList.toggle("big", !!(e.target as Element).closest?.("a"));
    }, { signal });
  }

  // a row opens when pointed at or focused; otherwise the one nearest the reading line does
  let picked: HTMLElement | null = null, openRow: HTMLElement | null = null;
  rows.forEach((row) => {
    const pick = () => { picked = row; };
    const drop = () => { if (picked === row) picked = null; };
    if (!touch) {
      row.addEventListener("pointerenter", pick, { signal });
      row.addEventListener("pointerleave", drop, { signal });
    }
    row.addEventListener("focus", () => { if (row.matches(":focus-visible")) pick(); }, { signal });
    row.addEventListener("blur", drop, { signal });
  });

  /** the item closest to the reading line, if any is on screen */
  function nearest(items: HTMLElement[]) {
    let best: HTMLElement | null = null, distance = Infinity;
    for (const item of items) {
      const b = item.getBoundingClientRect();
      const d = Math.abs(b.top + b.height / 2 - H * 0.5);
      if (d < distance && b.top < H * 0.9 && b.bottom > H * 0.1) {
        distance = d;
        best = item;
      }
    }
    return best;
  }

  let brackets: ReturnType<typeof createBrackets> | null = null, bracketsAt = 0, fromPoster = false;
  import("./brackets")
    .then(({ createBrackets }) => {
      if (signal.aborted) return;
      brackets = createBrackets(canvas);
      bracketsAt = performance.now();
      // if the still is already showing, start from the same pose instead of playing the entrance
      fromPoster = Number(getComputedStyle(poster).opacity) > 0.05;
      pxs = pys = 0;
      root.classList.add("gl");
    })
    .catch(() => { canvas.style.display = "none"; });

  // ── Poses: where the braces belong in each section ──
  const rowHolder = new Holder(), groupHolder = new Holder(), yearHolder = new Holder(), pubHolder = new Holder();
  let heldRow = rows[0], heldGroup = groups[0], heldYear = years[0], heldPub = pubs[0];
  /** a nudge of rotation while the braces travel, so the metal catches the light */
  const swing = (travel: number) => (reduce ? 0 : clamp(travel / 160, -1, 1) * 1.1);

  function heroPose(intro: number): Pose {
    const size = Math.min(0.31 * H, 0.37 * W);
    return {
      x: W / 2, y: heroY, gap: size * 0.62 * mix(2.4, 1, intro), size: size * mix(0.5, 1, intro),
      tall: 1, roll: 0, spin: (1 - intro) * 4.2, rest: 1,
    };
  }

  function sayPose(drift: number, small: boolean): Pose {
    if (small) {
      // no room beside the text: one brace above it, one below
      const room = (H / 2 - 86 - sayBox.halfH) / 0.66;
      const size = room < 36 ? 0.01 : Math.min(room, W * 0.3); // too short for braces: leave the text alone
      return { x: W / 2, y: sayBox.y - drift, gap: sayBox.halfH + 14 + size * 0.32, size, tall: 1, roll: 1, spin: 0, rest: 0 };
    }
    const size = Math.min(0.35 * H, 0.19 * W);
    return { x: W / 2, y: H / 2 - drift, gap: W * 0.47 - size * 0.32, size, tall: 1, roll: 0, spin: 0, rest: 0 };
  }

  function workPose(ease: number, narrow: boolean): Pose {
    const b = heldRow.getBoundingClientRect(), n = heldRow.querySelector(".nm")!.getBoundingClientRect();
    const box = narrow ? n : b, room = narrow ? 34 : W * 0.064;
    const h = rowHolder.follow(b.left + b.width / 2, box.top + scrollY + box.height / 2, b.width / 2, (box.height / 2) * (narrow ? 1.15 : 0.92), ease);
    const size = Math.min(h.halfH, room / 0.72);
    return {
      x: h.x, y: h.y - scrollY, gap: narrow ? h.halfW - 17 : h.halfW + W * 0.037, size,
      tall: clamp(h.halfH / size, 1, 2), roll: 0, spin: swing(rowHolder.travel), rest: 0,
    };
  }

  function pathPose(i: number, k: number, tx: number): Pose {
    const a = stops[i], b = stops[i + 1] ?? a, t = smooth(k, 0.2, 0.8);
    const pin = pathPin.getBoundingClientRect(), top = Math.max(pin.top, Math.min(0, pin.bottom - stickH));
    const size = mix(a.halfH, b.halfH, t) * 1.12;
    return {
      x: mix(a.x, b.x, t) + tx, y: top + mix(a.y, b.y, t), gap: mix(a.halfW, b.halfW, t) + size * 0.32 + Math.min(16, W * 0.02), size,
      tall: 1, roll: 0, spin: reduce ? 0 : Math.sin(t * Math.PI) * 1.2, rest: 0,
    };
  }

  /** the same, when the timeline is a plain list */
  function yearPose(ease: number): Pose {
    const b = heldYear.getBoundingClientRect();
    const h = yearHolder.follow(b.left + b.width / 2, b.top + scrollY + b.height / 2, b.width / 2, b.height / 2, ease);
    const size = h.halfH * 1.12;
    return {
      x: h.x, y: h.y - scrollY, gap: h.halfW + size * 0.32 + Math.min(16, W * 0.02), size,
      tall: 1, roll: 0, spin: swing(yearHolder.travel), rest: 0,
    };
  }

  function stackPose(ease: number, narrow: boolean): Pose {
    const b = heldGroup.querySelector(".set")!.getBoundingClientRect(), w = setWidth.get(heldGroup) ?? b.width;
    const h = groupHolder.follow(b.left + w / 2, b.top + scrollY + b.height / 2, w / 2, Math.max(b.height * 0.56, narrow ? 34 : W * 0.04), ease);
    const size = Math.min(h.halfH, narrow ? 46 : W * 0.06);
    return {
      x: h.x, y: h.y - scrollY, gap: h.halfW + size * 0.32 + (narrow ? 8 : W * 0.012), size,
      tall: clamp(h.halfH / size, 1, 2.2), roll: 0, spin: swing(groupHolder.travel), rest: 0,
    };
  }

  function pubPose(ease: number, narrow: boolean): Pose {
    const b = heldPub.querySelector(".pb")!.getBoundingClientRect();
    const h = pubHolder.follow(b.left + b.width / 2, b.top + scrollY + b.height / 2, b.width / 2, b.height / 2, ease);
    const size = Math.min(h.halfH, narrow ? 46 : W * 0.06);
    return {
      x: h.x, y: h.y - scrollY, gap: h.halfW + size * 0.32 + (narrow ? 8 : W * 0.012), size,
      tall: clamp(h.halfH / size, 1, 2.2), roll: 0, spin: swing(pubHolder.travel), rest: 0,
    };
  }

  function contactPose(b: DOMRect, lag: number): Pose {
    const size = Math.min(b.height * 0.46, b.width * 0.36);
    return { x: b.left + b.width / 2, y: b.top + lag + b.height / 2, gap: size * 0.62, size, tall: 1, roll: 0, spin: 0, rest: 1 };
  }

  let eased = scrollY, before = 0, ticks = 0, litWords = -1, raf = 0;

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - before) / 1000 || 0.016);
    before = now;
    eased += (scrollY - eased) * (reduce ? 1 : 1 - Math.exp(-dt * 11));
    if (Math.abs(scrollY - eased) < 0.05) eased = scrollY;
    const s = eased, lag = scrollY - s;

    const hero = clamp(s / (heroPin.offsetHeight - stickH));
    if (!reduce) {
      n1.style.transform = `translate3d(${-hero * 26}vw,0,0)`;
      n2.style.transform = `translate3d(${hero * 26}vw,0,0)`;
    }
    name.style.opacity = String(1 - smooth(hero, 0.22, 0.78));
    heroPin.style.setProperty("--co", (1 - smooth(hero, 0, 0.18)).toFixed(3));
    root.style.setProperty("--hd", smooth(hero, 0.55, 0.95).toFixed(3));
    if ((ticks++ & 31) === 0) docH = root.scrollHeight - H;
    bar.style.transform = `scaleX(${clamp(s / docH)})`;

    const sayTop = sayPin.getBoundingClientRect().top + lag, sayRun = sayPin.offsetHeight - stickH;
    const lit = reduce ? words.length : Math.floor(clamp((H * 0.35 - sayTop) / (sayRun + H * 0.35)) * (words.length + 3));
    if (lit !== litWords) {
      words.forEach((w, i) => w.classList.toggle("lit", i < lit));
      litWords = lit;
    }

    const row = picked ?? nearest(rows);
    if (row !== openRow) {
      openRow?.classList.remove("on");
      row?.classList.add("on");
      openRow = row;
    }
    if (row) heldRow = row;
    const group = nearest(groups) ?? heldGroup;
    if (group !== heldGroup || !group.classList.contains("on")) {
      heldGroup.classList.remove("on");
      group.classList.add("on");
      heldGroup = group;
    }
    const pub = nearest(pubs) ?? heldPub;
    if (pub !== heldPub || !pub.classList.contains("on")) {
      heldPub.classList.remove("on");
      pub.classList.add("on");
      heldPub = pub;
    }

    const path = clamp((-pathPin.getBoundingClientRect().top - lag) / (pathPin.offsetHeight - stickH));
    const tx = -path * (trackW - W);
    track.style.transform = flat.matches ? "" : `translate3d(${tx}px,0,0)`;
    progress.style.transform = `scaleX(${path})`;
    // the highlight travels from the first year to the last, so both ends of the timeline fully light up
    const end = stops.length - 1, focus = mix(stops[0].x, stops[end].x, path);
    let stop = 0;
    while (stop < end - 1 && focus > stops[stop + 1].x) stop++;
    const between = clamp((focus - stops[stop].x) / (stops[stop + 1].x - stops[stop].x));
    const passed = smooth(between, 0.3, 0.7);
    if (flat.matches) {
      heldYear = nearest(years) ?? heldYear;
      panels.forEach((p, i) => p.style.setProperty("--f", years[i] === heldYear ? "1" : "0"));
    } else {
      panels.forEach((p, i) => p.style.setProperty("--f", (i === stop ? 1 - passed : i === stop + 1 ? passed : 0).toFixed(3)));
    }

    cx += (mx - cx) * 0.22;
    cy += (my - cy) * 0.22;
    cursor.style.transform = `translate3d(${cx}px,${cy}px,0)`;
    pxs += (px - pxs) * 0.06;
    pys += (py - pys) * 0.06;

    if (brackets) {
      const small = W <= 760, narrow = W <= 900, ease = reduce ? 1 : 1 - Math.exp(-dt * 9);
      const since = now - bracketsAt;
      const intro = reduce || fromPoster ? 1 : 1 - (1 - clamp((since - 100) / 2400)) ** 3;
      const entering = (section: HTMLElement, a: number, b: number) => smooth((H - section.getBoundingClientRect().top) / H, a, b);
      const slotBox = slot.getBoundingClientRect();

      // each section takes over from the one before as it scrolls in
      const steps: [number, () => Pose][] = [
        [smooth(hero, 0.1, 0.86), () => sayPose(Math.max(0, -sayTop - sayRun), small)],
        [entering(work, 0.3, 0.9), () => workPose(ease, narrow)],
        [entering(pathPin, 0.3, 1), () => (flat.matches ? yearPose(ease) : pathPose(stop, between, tx))],
        [entering(stack, 0.3, 0.9), () => stackPose(ease, narrow)],
        [entering(research, 0.3, 0.9), () => pubPose(ease, narrow)],
        [smooth((H - slotBox.top - lag) / slotBox.height, 0.3, 0.92), () => contactPose(slotBox, lag)],
      ];
      let pose = heroPose(intro), turns = 0, shown = intro;
      for (const [weight, next] of steps) {
        if (reduce) {
          // no travelling: fade out in one section, fade in in the next
          if (weight >= 0.5) pose = next();
          if (weight > 0) shown = Math.abs(weight * 2 - 1);
        } else {
          if (weight > 0) pose = weight < 1 ? blend(pose, next(), weight) : next();
          turns += weight;
        }
      }
      pose.spin += turns * Math.PI * 2;

      brackets.render({
        W, H, pose,
        t: reduce ? 0 : since / 1000,
        opacity: shown,
        mx: reduce ? 0 : pxs,
        my: reduce ? 0 : pys,
      });
    }
  }

  addEventListener("resize", layout, { signal });
  flat.addEventListener("change", () => { W = 0; layout(); }, { signal });
  layout();
  document.fonts.ready.then(() => {
    if (signal.aborted) return;
    W = 0; // force a full re-measure once the real fonts are in
    layout();
    // sections may have shifted since the browser jumped to #section, so land on it again
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (target && !interacted) {
      const land = () => target.scrollIntoView({ behavior: "instant" });
      land();
      requestAnimationFrame(land); // the browser's own smooth scroll may still have been moving
    }
  });
  raf = requestAnimationFrame(frame);

  return () => {
    controller.abort();
    cancelAnimationFrame(raf);
    root.classList.remove("gl");
    brackets?.dispose();
  };
}
