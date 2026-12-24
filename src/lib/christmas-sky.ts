// Canvas renderer for the Christmas card sky. It is a pure module with no runtime imports so the GIF
// renderer (`scripts/christmas-2026/render-gif.mjs`) can transpile and reuse the exact same drawing code.

export type SkyState = {
  /** Starfield visibility, 0 to 1. */
  field: number;
  /** Constellation lines between nearby stars, 0 to 1. */
  links: number;
  /** Five stars gathering into the Nodo isotype, 0 to 1. */
  gather: number;
  /** Isotype straightening into the Star of Bethlehem, 0 to 1. */
  star: number;
  /** Star position: 0 centre, 1 above the nativity, 2 above the final greeting. */
  anchor: number;
  /** Nativity visibility, 0 to 1. */
  nativity: number;
  /** Stars gathering into a ring of light around the star, 0 to 1. */
  ring: number;
  /** Warm light wash, 0 to 1. */
  warmth: number;
};

export const initialSkyState: SkyState = {
  field: 0,
  links: 0,
  gather: 0,
  star: 0,
  anchor: 0,
  nativity: 0,
  ring: 0,
  warmth: 0
};

type Vec = { x: number; y: number };

type SkyAnchor = Vec & { scale: number };

type SkyStar = {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  phase: number;
  speed: number;
  drift: number;
  delay: number;
  warm: boolean;
};

type SkyEdge = { a: number; b: number; rank: number };

export type Sky = {
  field: SkyStar[];
  mark: SkyStar[];
  ring: SkyStar[];
  edgeCache: Map<string, SkyEdge[]>;
};

export type SkyLayout = {
  width: number;
  height: number;
  /** Size of the isotype and star, in CSS pixels. */
  unit: number;
  anchors: [SkyAnchor, SkyAnchor, SkyAnchor];
  ringRadius: number;
  nativity: { x: number; y: number; scale: number };
  /** Maximum number of field stars drawn for this viewport. */
  fieldCount: number;
};

export type SkyRenderOptions = {
  motion: boolean;
  showNativity?: boolean;
  /** Keep the star's halo constant while it morphs. Used by the GIF, where every changed pixel costs bytes. */
  steadyGlow?: boolean;
};

type Rgb = [number, number, number];

const white: Rgb = [255, 255, 255];
const lavender: Rgb = [196, 181, 253];
const purple: Rgb = [124, 58, 237];
const gold: Rgb = [245, 206, 134];
const amber: Rgb = [236, 160, 92];
const ivory: Rgb = [255, 246, 222];

// Nodo isotype geometry, relative to the centre node and normalised by the logo's arm length.
// Order: centre, left, right, top, bottom (the purple node).
const isotypeNodes: Vec[] = [
  { x: 0, y: 0 },
  { x: -0.633, y: 0.067 },
  { x: 0.633, y: -0.1 },
  { x: 0.317, y: -0.667 },
  { x: -0.45, y: 0.967 }
];

// The same five points straightened into the Star of Bethlehem. The purple node becomes the long tail.
const starNodes: Vec[] = [
  { x: 0, y: 0 },
  { x: -0.62, y: 0 },
  { x: 0.62, y: 0 },
  { x: 0, y: -0.74 },
  { x: 0, y: 1.32 }
];

const isotypeRadii = [0.1, 0.12, 0.12, 0.12, 0.165];
const ringStarCount = 16;

export function clamp(value: number, min = 0, max = 1) {
  return Math.min(Math.max(value, min), max);
}

export function lerp(from: number, to: number, progress: number) {
  return from + (to - from) * progress;
}

function lerpVec(from: Vec, to: Vec, progress: number): Vec {
  return { x: lerp(from.x, to.x, progress), y: lerp(from.y, to.y, progress) };
}

function ease(progress: number) {
  const value = clamp(progress);

  return value * value * (3 - 2 * value);
}

function segment(value: number, start: number, end: number) {
  return clamp((value - start) / (end - start));
}

function mix(from: Rgb, to: Rgb, progress: number): Rgb {
  return [lerp(from[0], to[0], progress), lerp(from[1], to[1], progress), lerp(from[2], to[2], progress)];
}

function rgba(color: Rgb, alpha: number) {
  return `rgba(${Math.round(color[0])}, ${Math.round(color[1])}, ${Math.round(color[2])}, ${clamp(alpha)})`;
}

function createRandom(seed: number) {
  let value = seed >>> 0;

  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let next = value;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);

    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

function createStar(random: () => number, x: number, y: number, bright = false): SkyStar {
  return {
    x,
    y,
    radius: bright ? 1.5 + random() * 1.1 : 0.6 + random() * 1.1,
    alpha: bright ? 0.82 : 0.28 + random() * 0.5,
    phase: random() * Math.PI * 2,
    speed: 0.6 + random() * 1.3,
    drift: 2 + random() * 5,
    delay: random() * 0.45,
    warm: random() > 0.68
  };
}

export function createSky(seed = 2026, maxFieldStars = 120): Sky {
  const random = createRandom(seed);
  const field = Array.from({ length: maxFieldStars }, () => createStar(random, random(), random(), random() > 0.9));
  // The five isotype stars start scattered around the centre so their journey stays readable.
  const mark = isotypeNodes.map(() => createStar(random, 0.2 + random() * 0.6, 0.12 + random() * 0.44, true));
  const ring = Array.from({ length: ringStarCount }, () => createStar(random, random(), random(), true));

  return { field, mark, ring, edgeCache: new Map() };
}

export function getSkyLayout(width: number, height: number): SkyLayout {
  const short = height < 560;
  const unit = Math.max(44, Math.min(width * 0.26, height * 0.17));
  const centreY = height * (short ? 0.31 : 0.34);
  const nativityWidth = Math.min(width * 0.84, height * 0.56, 520);
  const nativityScale = nativityWidth / 400;
  const nativityBaseline = height * (short ? 0.6 : 0.585);

  return {
    width,
    height,
    unit,
    anchors: [
      { x: width / 2, y: centreY, scale: 1 },
      { x: width / 2, y: height * (short ? 0.13 : 0.12), scale: 0.62 },
      { x: width / 2, y: height * (short ? 0.11 : 0.1), scale: 0.4 }
    ],
    ringRadius: unit * 1.45,
    nativity: {
      x: (width - nativityWidth) / 2,
      y: nativityBaseline - 210 * nativityScale,
      scale: nativityScale
    },
    fieldCount: Math.round(clamp((width * height) / 9500, 46, 120))
  };
}

export function getAnchor(layout: SkyLayout, anchor: number): SkyAnchor {
  const [centre, top, finale] = layout.anchors;
  const from = anchor <= 1 ? centre : top;
  const to = anchor <= 1 ? top : finale;
  const progress = ease(anchor <= 1 ? anchor : anchor - 1);

  return {
    x: lerp(from.x, to.x, progress),
    y: lerp(from.y, to.y, progress),
    scale: lerp(from.scale, to.scale, progress)
  };
}

function getEdges(sky: Sky, layout: SkyLayout) {
  const key = `${Math.round(layout.width)}x${Math.round(layout.height)}`;
  const cached = sky.edgeCache.get(key);

  if (cached) {
    return cached;
  }

  const random = createRandom(layout.fieldCount * 31 + 7);
  const maxDistance = Math.max(90, Math.min(layout.width, layout.height) * 0.2);
  const stars = sky.field.slice(0, layout.fieldCount);
  const seen = new Set<string>();
  const edges: SkyEdge[] = [];

  stars.forEach((star, index) => {
    const neighbours = stars
      .map((other, otherIndex) => ({
        otherIndex,
        distance: Math.hypot((star.x - other.x) * layout.width, (star.y - other.y) * layout.height)
      }))
      .filter(({ otherIndex, distance }) => otherIndex !== index && distance < maxDistance)
      .sort((first, second) => first.distance - second.distance)
      .slice(0, 2);

    neighbours.forEach(({ otherIndex }) => {
      const edgeKey = index < otherIndex ? `${index}-${otherIndex}` : `${otherIndex}-${index}`;

      if (!seen.has(edgeKey)) {
        seen.add(edgeKey);
        edges.push({ a: index, b: otherIndex, rank: random() });
      }
    });
  });

  sky.edgeCache.set(key, edges);

  return edges;
}

function starPosition(star: SkyStar, layout: SkyLayout, time: number): Vec {
  return {
    x: star.x * layout.width + Math.sin(time * 0.11 * star.speed + star.phase) * star.drift,
    y: star.y * layout.height + Math.cos(time * 0.09 * star.speed + star.phase) * star.drift
  };
}

function starAlpha(star: SkyStar, state: SkyState, time: number, motion: boolean) {
  const appear = clamp((state.field * 1.45 - star.delay) * 2.6);
  const twinkle = motion ? 0.7 + 0.3 * Math.sin(time * star.speed * 1.6 + star.phase) : 0.9;

  return star.alpha * appear * twinkle;
}

function starColor(star: SkyStar, state: SkyState) {
  const warmMix = star.warm ? clamp(state.star * 0.7 + state.warmth * 0.5) : state.warmth * 0.35;

  return mix(star.warm ? white : lavender, gold, warmMix);
}

function drawGlow(ctx: CanvasRenderingContext2D, point: Vec, radius: number, color: Rgb, alpha: number) {
  if (alpha <= 0.002 || radius <= 0) {
    return;
  }

  const gradient = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius);
  gradient.addColorStop(0, rgba(color, alpha));
  gradient.addColorStop(0.42, rgba(color, alpha * 0.32));
  gradient.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawDot(ctx: CanvasRenderingContext2D, point: Vec, radius: number, color: Rgb, alpha: number) {
  if (alpha <= 0.002 || radius <= 0) {
    return;
  }

  ctx.fillStyle = rgba(color, alpha);
  ctx.beginPath();
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawWarmth(ctx: CanvasRenderingContext2D, layout: SkyLayout, state: SkyState) {
  if (state.warmth <= 0.002) {
    return;
  }

  const centre = layout.anchors[0];
  const radius = Math.max(layout.width, layout.height) * 0.72;
  const gradient = ctx.createRadialGradient(centre.x, centre.y, 0, centre.x, centre.y, radius);
  gradient.addColorStop(0, rgba(amber, 0.3 * state.warmth));
  gradient.addColorStop(0.38, rgba(amber, 0.12 * state.warmth));
  gradient.addColorStop(1, rgba(amber, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, layout.width, layout.height);
}

function drawField(
  ctx: CanvasRenderingContext2D,
  sky: Sky,
  layout: SkyLayout,
  state: SkyState,
  time: number,
  motion: boolean
) {
  if (state.field <= 0.002) {
    return;
  }

  const stars = sky.field.slice(0, layout.fieldCount);
  const positions = stars.map((star) => starPosition(star, layout, time));
  const lineColor = mix(lavender, gold, clamp(state.star * 0.35 + state.warmth * 0.5));

  if (state.links > 0.002) {
    ctx.lineWidth = 0.8;
    getEdges(sky, layout).forEach((edge) => {
      const reveal = clamp((state.links * 1.3 - edge.rank) * 3.5);

      if (reveal <= 0) {
        return;
      }

      const from = positions[edge.a];
      const to = positions[edge.b];
      const alpha =
        0.26 *
        reveal *
        Math.min(starAlpha(stars[edge.a], state, time, motion), starAlpha(stars[edge.b], state, time, motion)) *
        1.6;

      ctx.strokeStyle = rgba(lineColor, alpha);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(lerp(from.x, to.x, reveal), lerp(from.y, to.y, reveal));
      ctx.stroke();
    });
  }

  stars.forEach((star, index) => {
    const alpha = starAlpha(star, state, time, motion);
    const color = starColor(star, state);

    if (star.radius > 1.4) {
      drawGlow(ctx, positions[index], star.radius * 5, color, alpha * 0.28);
    }

    drawDot(ctx, positions[index], star.radius, color, alpha);
  });
}

function drawRing(
  ctx: CanvasRenderingContext2D,
  sky: Sky,
  layout: SkyLayout,
  state: SkyState,
  time: number,
  motion: boolean
) {
  const centre = layout.anchors[0];
  const rotation = motion ? time * 0.05 : 0;
  const positions = sky.ring.map((star, index) => {
    const local = ease(clamp((state.ring * 1.35 - (index / ringStarCount) * 0.35) / 1));
    const angle = -Math.PI / 2 + (index / ringStarCount) * Math.PI * 2 + rotation;
    const target = {
      x: centre.x + Math.cos(angle) * layout.ringRadius,
      y: centre.y + Math.sin(angle) * layout.ringRadius
    };

    return { point: lerpVec(starPosition(star, layout, time), target, local), local };
  });

  if (state.ring > 0.002) {
    ctx.lineWidth = 1;

    positions.forEach(({ point, local }, index) => {
      const next = positions[(index + 1) % positions.length];
      const alpha = 0.5 * Math.min(local, next.local) ** 2;

      if (alpha <= 0.002) {
        return;
      }

      ctx.strokeStyle = rgba(gold, alpha);
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(next.point.x, next.point.y);
      ctx.stroke();
    });

    drawGlow(ctx, centre, layout.ringRadius * 1.1, amber, 0.16 * state.ring);
  }

  positions.forEach(({ point, local }, index) => {
    const star = sky.ring[index];
    const alpha = Math.max(starAlpha(star, state, time, motion), local * 0.95);
    const color = mix(white, gold, Math.max(local, state.warmth * 0.4));
    const radius = lerp(star.radius, 2.4, local);

    drawGlow(ctx, point, radius * 6, color, alpha * (0.2 + local * 0.25));
    drawDot(ctx, point, radius, color, alpha);
  });
}

type MarkGeometry = {
  centre: SkyAnchor;
  size: number;
  nodes: { point: Vec; local: number }[];
};

function getMarkGeometry(sky: Sky, layout: SkyLayout, state: SkyState, time: number, motion: boolean): MarkGeometry {
  const centre = getAnchor(layout, state.anchor);
  const size = layout.unit * centre.scale;
  const morph = ease(state.star);
  const nodes = isotypeNodes.map((isotypeNode, index) => {
    const shimmer = motion && index > 0 ? 1 + Math.sin(time * 1.7 + index * 1.3) * 0.035 * morph : 1;
    const relative = lerpVec(isotypeNode, starNodes[index], morph);
    const target = {
      x: centre.x + relative.x * size * shimmer,
      y: centre.y + relative.y * size * shimmer
    };
    const local = ease((state.gather - index * 0.06) / 0.76);

    return { point: lerpVec(starPosition(sky.mark[index], layout, time), target, local), local };
  });

  return { centre, size, nodes };
}

function rayPath(ctx: CanvasRenderingContext2D, from: Vec, to: Vec, baseHalf: number, tipHalf: number, pinch: number) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  const controlX = from.x + dx * 0.32;
  const controlY = from.y + dy * 0.32;
  const controlHalf = lerp((baseHalf + tipHalf) / 2, baseHalf * 0.3, pinch);

  ctx.moveTo(from.x + nx * baseHalf, from.y + ny * baseHalf);
  ctx.quadraticCurveTo(
    controlX + nx * controlHalf,
    controlY + ny * controlHalf,
    to.x + nx * tipHalf,
    to.y + ny * tipHalf
  );
  ctx.lineTo(to.x - nx * tipHalf, to.y - ny * tipHalf);
  ctx.quadraticCurveTo(
    controlX - nx * controlHalf,
    controlY - ny * controlHalf,
    from.x - nx * baseHalf,
    from.y - ny * baseHalf
  );
  ctx.closePath();
}

function drawMark(
  ctx: CanvasRenderingContext2D,
  geometry: MarkGeometry,
  state: SkyState,
  time: number,
  steadyGlow: boolean
) {
  const { centre, size, nodes } = geometry;
  const morph = ease(state.star);
  const lineAlpha = segment(state.gather, 0.55, 1);
  const visibility = clamp(state.field * 1.6);

  if (visibility <= 0.002) {
    return;
  }

  // Soft halo: violet while it is still the Nodo isotype, warm gold once it becomes the star.
  if (steadyGlow) {
    drawGlow(ctx, centre, size * 2.6, gold, 0.3);
  } else {
    drawGlow(ctx, centre, size * 1.7, purple, 0.3 * lineAlpha * (1 - morph));
    drawGlow(ctx, centre, size * 2.6, gold, 0.36 * morph);
  }

  const rayColor = mix(white, gold, morph);
  const lineHalf = size * 0.03;

  if (lineAlpha > 0.002) {
    ctx.save();
    ctx.shadowColor = rgba(gold, 0.85 * morph);
    ctx.shadowBlur = 22 * morph * centre.scale;
    ctx.fillStyle = rgba(rayColor, lineAlpha * visibility);
    ctx.beginPath();
    nodes.slice(1).forEach(({ point }) => {
      rayPath(ctx, nodes[0].point, point, lerp(lineHalf, size * 0.115, morph), lerp(lineHalf, 0, morph), morph);
    });
    ctx.fill();

    if (morph > 0.002) {
      ctx.fillStyle = rgba(ivory, morph * 0.9);
      ctx.beginPath();
      [Math.PI / 4, (Math.PI * 3) / 4, (Math.PI * 5) / 4, (Math.PI * 7) / 4].forEach((angle, index) => {
        const reach = size * (index > 1 ? 0.3 : 0.36) * morph;
        rayPath(
          ctx,
          nodes[0].point,
          { x: nodes[0].point.x + Math.cos(angle) * reach, y: nodes[0].point.y + Math.sin(angle) * reach },
          size * 0.05,
          0,
          1
        );
      });
      ctx.fill();
    }

    ctx.restore();
  }

  if (morph > 0.002) {
    const flare = ctx.createLinearGradient(centre.x - size * 2.4, 0, centre.x + size * 2.4, 0);
    flare.addColorStop(0, rgba(gold, 0));
    flare.addColorStop(0.5, rgba(ivory, 0.55 * morph));
    flare.addColorStop(1, rgba(gold, 0));
    ctx.fillStyle = flare;
    ctx.fillRect(centre.x - size * 2.4, nodes[0].point.y - 0.6, size * 4.8, 1.2);
  }

  nodes.forEach(({ point, local }, index) => {
    const isotypeRadius = isotypeRadii[index] * size;
    const baseColor = index === 4 ? purple : white;
    const color = mix(baseColor, index === 0 ? ivory : gold, morph);
    const radius =
      index === 0
        ? lerp(lerp(1.8, isotypeRadius, local), size * 0.13, morph)
        : lerp(1.8, isotypeRadius, local) * (1 - morph);

    if (index === 4 && local > 0.01) {
      drawGlow(ctx, point, radius * 3.2, purple, 0.45 * local * (1 - morph));
    }

    drawDot(ctx, point, radius, color, visibility * (0.75 + local * 0.25));
  });

  if (morph > 0.002) {
    const core = nodes[0].point;
    const pulse = 1 + Math.sin(time * 2.2) * 0.04;
    drawGlow(ctx, core, size * 0.62 * pulse, ivory, 0.95 * morph);
    drawDot(ctx, core, size * 0.07, white, morph);
  }
}

// Nativity silhouettes, drawn in a 400 x 220 view box with the ground line at y = 210.
const nativityPaths = {
  joseph:
    'M126 66C131 60 132 50 128 44C124 37 114 35 107 40C101 45 99 54 101 62C94 70 90 84 89 100C88 130 86 170 80 210L146 210C142 182 140 150 141 120C142 100 140 84 134 74C131 70 129 68 126 66Z',
  josephArm: 'M93 84C88 90 85 94 81 96L81 105C87 104 92 101 96 96Z',
  mary: 'M253 121C248 115 248 106 252 100C257 93 268 92 274 98C282 106 286 118 290 130C300 152 314 180 332 210L236 210C236 200 240 193 248 189C253 186 255 180 253 172C251 163 249 155 247 148L239 139L243 135C247 132 251 127 253 121Z',
  manger: 'M164 165L236 165L227 184L173 184Z'
};

const nativityStrokes = {
  staff: 'M80 210L82 34C82 26 90 24 93 30',
  mangerLegs: 'M177 180L191 210M191 180L177 210M209 180L223 210M223 180L209 210'
};

const stablePoints: Vec[] = [
  { x: 52, y: 210 },
  { x: 52, y: 88 },
  { x: 34, y: 96 },
  { x: 200, y: 22 },
  { x: 366, y: 96 },
  { x: 348, y: 88 },
  { x: 348, y: 210 }
];

const stableEdges: [number, number][] = [
  [0, 1],
  [2, 3],
  [3, 4],
  [6, 5]
];

let nativityPathCache: Record<keyof typeof nativityPaths | keyof typeof nativityStrokes, Path2D> | null = null;

function getNativityPaths() {
  if (!nativityPathCache && typeof Path2D !== 'undefined') {
    nativityPathCache = {
      joseph: new Path2D(nativityPaths.joseph),
      josephArm: new Path2D(nativityPaths.josephArm),
      mary: new Path2D(nativityPaths.mary),
      manger: new Path2D(nativityPaths.manger),
      staff: new Path2D(nativityStrokes.staff),
      mangerLegs: new Path2D(nativityStrokes.mangerLegs)
    };
  }

  return nativityPathCache;
}

function drawNativity(ctx: CanvasRenderingContext2D, layout: SkyLayout, state: SkyState, starTail: Vec) {
  const paths = getNativityPaths();

  if (state.nativity <= 0.002 || !paths) {
    return;
  }

  const { x, y, scale } = layout.nativity;
  const toCanvas = (point: Vec): Vec => ({ x: x + point.x * scale, y: y + point.y * scale });
  const lines = ease(segment(state.nativity, 0, 0.75));
  const figures = ease(segment(state.nativity, 0.2, 1));
  const manger = toCanvas({ x: 200, y: 160 });

  // Backlight from the manger: the figures read as silhouettes against it.
  const backlightRadius = 250 * scale;
  const backlight = ctx.createRadialGradient(manger.x, manger.y, 0, manger.x, manger.y, backlightRadius);
  backlight.addColorStop(0, rgba(gold, 0.46 * figures));
  backlight.addColorStop(0.35, rgba(amber, 0.16 * figures));
  backlight.addColorStop(1, rgba(amber, 0));
  ctx.fillStyle = backlight;
  ctx.beginPath();
  ctx.arc(manger.x, manger.y, backlightRadius, 0, Math.PI * 2);
  ctx.fill();

  // Beam from the star's tail down to the manger.
  const beam = ctx.createLinearGradient(starTail.x, starTail.y, manger.x, manger.y);
  beam.addColorStop(0, rgba(ivory, 0.32 * lines));
  beam.addColorStop(1, rgba(gold, 0.04 * lines));
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(starTail.x - 1.5, starTail.y);
  ctx.lineTo(starTail.x + 1.5, starTail.y);
  ctx.lineTo(manger.x + 46 * scale, manger.y);
  ctx.lineTo(manger.x - 46 * scale, manger.y);
  ctx.closePath();
  ctx.fill();

  // The stable, drawn as a constellation.
  ctx.lineWidth = 1;
  ctx.strokeStyle = rgba(gold, 0.5 * lines);
  stableEdges.forEach(([fromIndex, toIndex]) => {
    const from = toCanvas(stablePoints[fromIndex]);
    const to = toCanvas(stablePoints[toIndex]);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(lerp(from.x, to.x, lines), lerp(from.y, to.y, lines));
    ctx.stroke();
  });
  stablePoints.forEach((point, index) => {
    drawDot(ctx, toCanvas(point), index === 3 ? 2.4 : 1.6, gold, 0.75 * lines);
  });

  const ground = ctx.createLinearGradient(x - 40 * scale, 0, x + 440 * scale, 0);
  ground.addColorStop(0, rgba(gold, 0));
  ground.addColorStop(0.5, rgba(gold, 0.55 * lines));
  ground.addColorStop(1, rgba(gold, 0));
  ctx.fillStyle = ground;
  ctx.fillRect(x - 40 * scale, y + 210 * scale - 0.5, 480 * scale, 1);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.fillStyle = rgba([12, 8, 22], 0.96 * figures);
  ctx.strokeStyle = rgba(gold, 0.6 * figures);
  ctx.lineWidth = 1.1 / scale;

  [paths.joseph, paths.josephArm, paths.mary, paths.manger].forEach((path) => {
    ctx.fill(path);
    ctx.stroke(path);
  });

  ctx.lineWidth = 3.2;
  ctx.strokeStyle = rgba([12, 8, 22], 0.96 * figures);
  ctx.stroke(paths.staff);
  ctx.stroke(paths.mangerLegs);
  ctx.lineWidth = 1.1 / scale;
  ctx.strokeStyle = rgba(gold, 0.35 * figures);
  ctx.stroke(paths.staff);
  ctx.restore();

  // The Child: the one source of light in the scene.
  const child = toCanvas({ x: 199, y: 159 });
  drawGlow(ctx, child, 56 * scale, ivory, 0.75 * figures);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = rgba(ivory, figures);
  ctx.beginPath();
  ctx.ellipse(204, 160, 19, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(183, 158, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSky(
  ctx: CanvasRenderingContext2D,
  sky: Sky,
  layout: SkyLayout,
  state: SkyState,
  time: number,
  options: SkyRenderOptions
) {
  const { motion, showNativity = true, steadyGlow = false } = options;
  const ambientTime = motion ? time : 0;

  ctx.clearRect(0, 0, layout.width, layout.height);
  drawWarmth(ctx, layout, state);
  drawField(ctx, sky, layout, state, ambientTime, motion);

  const mark = getMarkGeometry(sky, layout, state, ambientTime, motion);

  if (showNativity) {
    drawNativity(ctx, layout, state, mark.nodes[4].point);
  }

  drawRing(ctx, sky, layout, state, ambientTime, motion);
  drawMark(ctx, mark, state, ambientTime, steadyGlow);
}
