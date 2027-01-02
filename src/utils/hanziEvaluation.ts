import { HanziGuideChar } from '../data/hanziStrokeGuides';

export interface Point2D {
  x: number;
  y: number;
}

export interface EvaluableStroke {
  points: Point2D[];
}

export type EvaluationStatus = 'empty' | 'great' | 'good' | 'almost' | 'try-again';

export interface HanziEvaluationResult {
  status: EvaluationStatus;
  recognizable: boolean;
  score: number;
  headline: string;
  feedback: string[];
  metrics: {
    userStrokeCount: number;
    expectedStrokeCount: number;
    shapeCloseness: number;
    directionMatch: number;
  };
}

export interface StrokeArrowGeometry {
  start: Point2D;
  end: Point2D;
  endAngleDeg: number;
  pathLength: number;
}

interface BBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

interface StrokeMetrics {
  points: Point2D[];
  length: number;
  chord: number;
  straightness: number;
  dx: number;
  dy: number;
  cx: number;
  cy: number;
  kind: 'horizontal' | 'vertical' | 'diagonal' | 'dot' | 'compound';
}

const SAMPLE_COUNT = 24;

function dist(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function polylineLength(pts: Point2D[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += dist(pts[i - 1], pts[i]);
  }
  return len;
}

function resamplePolyline(pts: Point2D[], count: number): Point2D[] {
  if (pts.length === 0) return [];
  if (pts.length === 1) return Array.from({ length: count }, () => ({ ...pts[0] }));

  const total = polylineLength(pts);
  if (total < 1e-6) {
    return Array.from({ length: count }, () => ({ ...pts[0] }));
  }

  const out: Point2D[] = [{ ...pts[0] }];
  const step = total / (count - 1);
  let accum = 0;
  let prev = pts[0];

  for (let i = 1; i < pts.length; i++) {
    let curr = pts[i];
    let segLen = dist(prev, curr);
    while (accum + segLen >= step && out.length < count - 1) {
      const t = (step - accum) / Math.max(1e-9, segLen);
      const interpolated: Point2D = {
        x: prev.x + t * (curr.x - prev.x),
        y: prev.y + t * (curr.y - prev.y),
      };
      out.push(interpolated);
      prev = interpolated;
      segLen = dist(prev, curr);
      accum = 0;
    }
    accum += segLen;
    prev = curr;
  }

  while (out.length < count) {
    out.push({ ...pts[pts.length - 1] });
  }
  return out;
}

/**
 * Parse simple SVG path commands (M, L, Q, C, H, V) in a 0..100 viewBox
 * into sampled points in viewBox space. Pure math, no DOM dependency.
 */
function parseSvgPathRaw(svgPath: string): Point2D[] {
  const tokens =
    svgPath.match(/[MLQCHVZmlqchvz]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g) ?? [];
  const pts: Point2D[] = [];
  let idx = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;

  const nextNum = (): number => {
    const val = Number(tokens[idx]);
    idx += 1;
    return Number.isFinite(val) ? val : 0;
  };

  while (idx < tokens.length) {
    const tok = tokens[idx];
    if (/^[MLQCHVZmlqchvz]$/.test(tok)) {
      cmd = tok;
      idx += 1;
      if (cmd === 'Z' || cmd === 'z') {
        if (pts.length > 0) pts.push({ ...pts[0] });
      }
      continue;
    }

    if (cmd === 'M' || cmd === 'm') {
      const x = nextNum() + (cmd === 'm' ? cx : 0);
      const y = nextNum() + (cmd === 'm' ? cy : 0);
      cx = x;
      cy = y;
      pts.push({ x, y });
      cmd = cmd === 'm' ? 'l' : 'L';
    } else if (cmd === 'L' || cmd === 'l') {
      const x = nextNum() + (cmd === 'l' ? cx : 0);
      const y = nextNum() + (cmd === 'l' ? cy : 0);
      const steps = 10;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        pts.push({ x: cx + (x - cx) * t, y: cy + (y - cy) * t });
      }
      cx = x;
      cy = y;
    } else if (cmd === 'H' || cmd === 'h') {
      const x = nextNum() + (cmd === 'h' ? cx : 0);
      const steps = 8;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        pts.push({ x: cx + (x - cx) * t, y: cy });
      }
      cx = x;
    } else if (cmd === 'V' || cmd === 'v') {
      const y = nextNum() + (cmd === 'v' ? cy : 0);
      const steps = 8;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        pts.push({ x: cx, y: cy + (y - cy) * t });
      }
      cy = y;
    } else if (cmd === 'Q' || cmd === 'q') {
      const qx = nextNum() + (cmd === 'q' ? cx : 0);
      const qy = nextNum() + (cmd === 'q' ? cy : 0);
      const x = nextNum() + (cmd === 'q' ? cx : 0);
      const y = nextNum() + (cmd === 'q' ? cy : 0);
      const steps = 16;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const mt = 1 - t;
        pts.push({
          x: mt * mt * cx + 2 * mt * t * qx + t * t * x,
          y: mt * mt * cy + 2 * mt * t * qy + t * t * y,
        });
      }
      cx = x;
      cy = y;
    } else if (cmd === 'C' || cmd === 'c') {
      const c1x = nextNum() + (cmd === 'c' ? cx : 0);
      const c1y = nextNum() + (cmd === 'c' ? cy : 0);
      const c2x = nextNum() + (cmd === 'c' ? cx : 0);
      const c2y = nextNum() + (cmd === 'c' ? cy : 0);
      const x = nextNum() + (cmd === 'c' ? cx : 0);
      const y = nextNum() + (cmd === 'c' ? cy : 0);
      const steps = 18;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const mt = 1 - t;
        pts.push({
          x: mt * mt * mt * cx + 3 * mt * mt * t * c1x + 3 * mt * t * t * c2x + t * t * t * x,
          y: mt * mt * mt * cy + 3 * mt * mt * t * c1y + 3 * mt * t * t * c2y + t * t * t * y,
        });
      }
      cx = x;
      cy = y;
    } else {
      idx += 1;
    }
  }

  return pts;
}

/**
 * Extract start point, end point, ending tangent angle, and total path length
 * in the 0..100 SVG viewBox coordinate space for step-by-step arrow rendering.
 */
export function getSvgStrokeGeometry(svgPath: string): StrokeArrowGeometry {
  const pts = parseSvgPathRaw(svgPath);
  if (pts.length === 0) {
    return { start: { x: 50, y: 50 }, end: { x: 50, y: 50 }, endAngleDeg: 0, pathLength: 0 };
  }
  const start = pts[0];
  const end = pts[pts.length - 1];
  const pathLength = polylineLength(pts);

  // Look back a short distance from the end so tangent direction isn't noisy
  let anchor = pts[0];
  for (let i = pts.length - 2; i >= 0; i--) {
    if (dist(pts[i], end) >= 2.2 || i === 0) {
      anchor = pts[i];
      break;
    }
  }
  const endAngleDeg = (Math.atan2(end.y - anchor.y, end.x - anchor.x) * 180) / Math.PI;
  return { start, end, endAngleDeg, pathLength };
}

function sampleSvgStroke01(svgPath: string): Point2D[] {
  const raw = parseSvgPathRaw(svgPath).map((p) => ({ x: p.x / 100, y: p.y / 100 }));
  return resamplePolyline(raw, SAMPLE_COUNT);
}

function computeBBox(strokes: Point2D[][]): BBox {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const stroke of strokes) {
    for (const pt of stroke) {
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
  }

  if (!Number.isFinite(minX)) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0, width: 0, height: 0, cx: 0.5, cy: 0.5 };
  }

  const width = maxX - minX;
  const height = maxY - minY;
  return {
    minX,
    maxX,
    minY,
    maxY,
    width,
    height,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
  };
}

function normalizeCharacterStrokes(strokes: Point2D[][], box: BBox): Point2D[][] {
  // Clamp min scale so a single straight stroke doesn't blow up noise across orthogonal axis
  const scale = Math.max(box.width, box.height, 0.2);
  return strokes.map((stroke) =>
    stroke.map((pt) => ({
      x: (pt.x - box.cx) / scale,
      y: (pt.y - box.cy) / scale,
    }))
  );
}

function analyzeStroke(pts: Point2D[]): StrokeMetrics {
  const length = polylineLength(pts);
  const start = pts[0];
  const end = pts[pts.length - 1];
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const chord = Math.hypot(dx, dy);
  const straightness = length > 1e-6 ? Math.min(1, chord / length) : 1;

  let sx = 0;
  let sy = 0;
  for (const p of pts) {
    sx += p.x;
    sy += p.y;
  }
  const cx = sx / Math.max(1, pts.length);
  const cy = sy / Math.max(1, pts.length);

  let kind: StrokeMetrics['kind'] = 'diagonal';
  if (length < 0.17) {
    kind = 'dot';
  } else if (straightness < 0.85) {
    kind = 'compound';
  } else if (Math.abs(dx) > Math.abs(dy) * 2.6) {
    kind = 'horizontal';
  } else if (Math.abs(dy) > Math.abs(dx) * 2.6) {
    kind = 'vertical';
  }

  return { points: pts, length, chord, straightness, dx, dy, cx, cy, kind };
}

function ordinalLabel(index0: number): string {
  const n = index0 + 1;
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  if (n % 10 === 1) return `${n}st`;
  if (n % 10 === 2) return `${n}nd`;
  if (n % 10 === 3) return `${n}rd`;
  return `${n}th`;
}

function strokePairSimilarity(user: StrokeMetrics, ref: StrokeMetrics): {
  cost: number;
  polylineErr: number;
  dirDot: number;
  lenRatio: number;
} {
  // Forward polyline error
  let fwdErr = 0;
  for (let i = 0; i < user.points.length; i++) {
    fwdErr += dist(user.points[i], ref.points[i]);
  }
  fwdErr /= user.points.length;

  // Direction alignment (cosine of overall start->end vectors)
  const uMag = Math.hypot(user.dx, user.dy);
  const rMag = Math.hypot(ref.dx, ref.dy);
  let dirDot = 1;
  if (uMag > 1e-5 && rMag > 1e-5) {
    dirDot = (user.dx * ref.dx + user.dy * ref.dy) / (uMag * rMag);
  }

  const lenRatio = user.length / Math.max(0.05, ref.length);
  const centerDist = Math.hypot(user.cx - ref.cx, user.cy - ref.cy);

  // Cost balances polyline path, direction, and relative position
  const dirPenalty = (1 - dirDot) * 0.28;
  const cost = fwdErr * 0.65 + centerDist * 0.35 + dirPenalty;

  return { cost, polylineErr: fwdErr, dirDot, lenRatio };
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)));
  return sorted[idx];
}

function directedDistances(sourcePts: Point2D[], targetPts: Point2D[]): number[] {
  const distances: number[] = [];
  for (const sp of sourcePts) {
    let best = Infinity;
    for (const tp of targetPts) {
      const d = dist(sp, tp);
      if (d < best) best = d;
    }
    distances.push(best);
  }
  return distances;
}

/**
 * Lightweight, deterministic geometric handwriting evaluation comparing normalized
 * user strokes against the target character's verified SVG guide paths.
 * Designed to be forgiving of minor beginner variation in scale, position, spacing,
 * and curvature while reliably catching unrelated drawings or missing parts.
 */
export function evaluateHanziAttempt(
  rawUserStrokes: EvaluableStroke[],
  target: HanziGuideChar
): HanziEvaluationResult {
  const nonEmptyUser = rawUserStrokes
    .map((s) => s.points)
    .filter((pts) => pts.length > 0);

  if (nonEmptyUser.length === 0) {
    return {
      status: 'empty',
      recognizable: false,
      score: 0,
      headline: 'Draw in the grid box to check your writing',
      feedback: [`Follow the step-by-step guide to draw ${target.char} (${target.pinyin}).`],
      metrics: {
        userStrokeCount: 0,
        expectedStrokeCount: target.strokeCount,
        shapeCloseness: 0,
        directionMatch: 0,
      },
    };
  }

  const refRaw = target.guidePaths.map(sampleSvgStroke01);
  const expectedCount = refRaw.length;
  const userResampledRaw = nonEmptyUser.map((pts) => resamplePolyline(pts, SAMPLE_COUNT));

  // Total ink length guard
  const totalUserInk = userResampledRaw.reduce((sum, s) => sum + polylineLength(s), 0);
  if (totalUserInk < 0.12) {
    return {
      status: 'try-again',
      recognizable: false,
      score: 12,
      headline: 'Your strokes look too tiny',
      feedback: [
        'Draw slightly larger strokes inside the rice-grid box so each part is clear.',
      ],
      metrics: {
        userStrokeCount: nonEmptyUser.length,
        expectedStrokeCount: expectedCount,
        shapeCloseness: 0,
        directionMatch: 0,
      },
    };
  }

  // Raw canvas placement & scale diagnostics (used for feedback, not harsh rejection)
  const rawUserBox = computeBBox(userResampledRaw);
  const rawRefBox = computeBBox(refRaw);
  const tips: string[] = [];

  if (rawUserBox.cx < 0.34) {
    tips.push('Your character is too far to the left — try centering it on the cross.');
  } else if (rawUserBox.cx > 0.66) {
    tips.push('Your character is too far to the right — try centering it on the cross.');
  }
  if (rawUserBox.cy < 0.32) {
    tips.push('Your character is sitting too high in the box.');
  } else if (rawUserBox.cy > 0.68) {
    tips.push('Your character is sitting too low in the box.');
  }
  if (Math.max(rawUserBox.width, rawUserBox.height) < 0.28) {
    tips.push('Try writing slightly larger to fill more of the grid box.');
  }

  // Unified aspect-preserving centered normalization
  const normUserStrokes = normalizeCharacterStrokes(userResampledRaw, rawUserBox);
  const normRefStrokes = normalizeCharacterStrokes(refRaw, rawRefBox);

  const userMetrics = normUserStrokes.map(analyzeStroke);
  const refMetrics = normRefStrokes.map(analyzeStroke);

  // Bidirectional point-cloud distances in normalized character space
  const allUserPts = normUserStrokes.flat();
  const allRefPts = normRefStrokes.flat();

  const u2r = directedDistances(allUserPts, allRefPts);
  const r2u = directedDistances(allRefPts, allUserPts);

  const u2rSorted = [...u2r].sort((a, b) => a - b);
  const r2uSorted = [...r2u].sort((a, b) => a - b);

  const u2rMean = u2r.reduce((a, b) => a + b, 0) / Math.max(1, u2r.length);
  const r2uMean = r2u.reduce((a, b) => a + b, 0) / Math.max(1, r2u.length);
  const u2rP92 = percentile(u2rSorted, 0.92);
  const r2uP92 = percentile(r2uSorted, 0.92);

  // Per-reference-stroke coverage: catches an entire missing bar/component (e.g. 口 vs 日)
  let missingRefStrokes = 0;
  let missingLowerStroke = false;
  let missingUpperStroke = false;
  for (const rStroke of normRefStrokes) {
    const dToUser = directedDistances(rStroke, allUserPts);
    const meanD = dToUser.reduce((a, b) => a + b, 0) / Math.max(1, dToUser.length);
    const maxD = Math.max(...dToUser);
    if (meanD > 0.145 || maxD > 0.27) {
      missingRefStrokes += 1;
      const avgY = rStroke.reduce((s, p) => s + p.y, 0) / Math.max(1, rStroke.length);
      if (avgY > 0.08) missingLowerStroke = true;
      if (avgY < -0.08) missingUpperStroke = true;
    }
  }

  // Per-user-stroke stray check: catches completely unrelated extra strokes
  let strayUserStrokes = 0;
  for (const uStroke of normUserStrokes) {
    const dToRef = directedDistances(uStroke, allRefPts);
    const meanD = dToRef.reduce((a, b) => a + b, 0) / Math.max(1, dToRef.length);
    if (meanD > 0.165) {
      strayUserStrokes += 1;
    }
  }

  // Regional missing/misplaced checks (upper, lower, left, right)
  const regionMean = (pts: Point2D[], dists: number[], pred: (p: Point2D) => boolean) => {
    let sum = 0;
    let cnt = 0;
    for (let i = 0; i < pts.length; i++) {
      if (pred(pts[i])) {
        sum += dists[i];
        cnt += 1;
      }
    }
    return cnt > 0 ? sum / cnt : 0;
  };

  const r2uUpper = regionMean(allRefPts, r2u, (p) => p.y < -0.05);
  const r2uLower = regionMean(allRefPts, r2u, (p) => p.y > 0.05);
  const r2uLeft = regionMean(allRefPts, r2u, (p) => p.x < -0.05);
  const r2uRight = regionMean(allRefPts, r2u, (p) => p.x > 0.05);

  // Aspect ratio sanity check (e.g., flat horizontal line vs tall/square character)
  const userAspect =
    Math.max(0.14, rawUserBox.width) / Math.max(0.14, rawUserBox.height);
  const refAspect =
    Math.max(0.14, rawRefBox.width) / Math.max(0.14, rawRefBox.height);
  const aspectRatioDiff = Math.max(userAspect / refAspect, refAspect / userAspect);
  const aspectPenalty = aspectRatioDiff > 1.75 ? Math.min(28, (aspectRatioDiff - 1.75) * 18) : 0;

  // Greedy 1-to-1 best stroke matching for specific geometric feedback
  const pairs: Array<{
    uIdx: number;
    rIdx: number;
    cost: number;
    polylineErr: number;
    dirDot: number;
    lenRatio: number;
  }> = [];

  for (let u = 0; u < userMetrics.length; u++) {
    for (let r = 0; r < refMetrics.length; r++) {
      const sim = strokePairSimilarity(userMetrics[u], refMetrics[r]);
      pairs.push({ uIdx: u, rIdx: r, ...sim });
    }
  }
  pairs.sort((a, b) => a.cost - b.cost);

  const usedU = new Set<number>();
  const usedR = new Set<number>();
  const matched: typeof pairs = [];
  for (const p of pairs) {
    if (!usedU.has(p.uIdx) && !usedR.has(p.rIdx)) {
      usedU.add(p.uIdx);
      usedR.add(p.rIdx);
      matched.push(p);
    }
  }

  // Average direction match & straightness/length feedback from matched strokes
  let dirScoreSum = 0;
  let matchedPolylineSum = 0;
  let straightAdviceGiven = false;
  let lengthAdviceGiven = false;
  let directionAdviceGiven = false;
  let scribblePenalty = 0;

  const matchedSortedByRef = [...matched].sort((a, b) => a.rIdx - b.rIdx);
  for (const m of matchedSortedByRef) {
    const uStroke = userMetrics[m.uIdx];
    const rStroke = refMetrics[m.rIdx];
    const clampedDot = Math.max(-1, Math.min(1, m.dirDot));
    // Forgiving within ±25° (dot >= 0.90), drops cleanly to 0 for perpendicular/reversed strokes
    const dirCloseness = clampedDot <= 0 ? 0 : Math.pow(clampedDot, 1.8);
    dirScoreSum += dirCloseness;
    matchedPolylineSum += m.polylineErr;

    // Catch winding loop/scribble drawn over a straight or simple stroke
    if (rStroke.straightness > 0.85 && uStroke.straightness < 0.45 && uStroke.length > 0.25) {
      scribblePenalty += 12;
    }

    if (!directionAdviceGiven && clampedDot < -0.25 && rStroke.kind !== 'dot') {
      tips.push(
        `Check the direction of the ${ordinalLabel(m.rIdx)} stroke — follow the arrow in the tutorial.`
      );
      directionAdviceGiven = true;
    }

    if (
      !straightAdviceGiven &&
      rStroke.kind === 'horizontal' &&
      rStroke.straightness >= 0.94 &&
      uStroke.straightness < 0.82 &&
      m.polylineErr > 0.08
    ) {
      tips.push(
        `Try making the ${ordinalLabel(m.rIdx)} horizontal stroke a little straighter.`
      );
      straightAdviceGiven = true;
    } else if (
      !straightAdviceGiven &&
      rStroke.kind === 'vertical' &&
      rStroke.straightness >= 0.94 &&
      uStroke.straightness < 0.82 &&
      m.polylineErr > 0.08
    ) {
      tips.push(
        `Try keeping the ${ordinalLabel(m.rIdx)} vertical stroke straighter up and down.`
      );
      straightAdviceGiven = true;
    }

    if (!lengthAdviceGiven && rStroke.length >= 0.25 && m.polylineErr < 0.22) {
      if (m.lenRatio < 0.52) {
        tips.push(`The ${ordinalLabel(m.rIdx)} stroke should be slightly longer.`);
        lengthAdviceGiven = true;
      } else if (m.lenRatio > 1.68) {
        tips.push(`The ${ordinalLabel(m.rIdx)} stroke is a bit long — try keeping it shorter.`);
        lengthAdviceGiven = true;
      }
    }
  }

  const avgDirMatch =
    matched.length > 0 ? dirScoreSum / Math.max(matched.length, expectedCount * 0.7) : 0;
  const meanMatchedErr =
    matched.length > 0 ? matchedPolylineSum / matched.length : 0.4;

  // Regional mismatch feedback if lower/upper/left/right noticeably differs
  if (missingLowerStroke || (r2uLower > 0.13 && r2uUpper < 0.11)) {
    tips.unshift('Almost there! Check the position of the lower part.');
  } else if (missingUpperStroke || (r2uUpper > 0.13 && r2uLower < 0.11)) {
    tips.unshift('Check the upper part of the character — compare with the stroke guide.');
  } else if (r2uLeft > 0.13 && r2uRight < 0.11) {
    tips.unshift('Check the left side of the character — a stroke looks missing or shifted.');
  } else if (r2uRight > 0.13 && r2uLeft < 0.11) {
    tips.unshift('Check the right side of the character — a stroke looks missing or shifted.');
  }

  // Gentle stroke count handling (tolerates ±1–2 splits/merges, penalizes big mismatches)
  const strokeDiff = Math.abs(nonEmptyUser.length - expectedCount);
  const maxGentleDiff = expectedCount >= 8 ? 3 : expectedCount >= 5 ? 2 : 1;
  let strokePenalty = 0;
  if (nonEmptyUser.length < Math.max(1, Math.ceil(expectedCount * 0.5)) && expectedCount >= 3) {
    strokePenalty = Math.min(40, (expectedCount - nonEmptyUser.length) * 14);
    tips.unshift(
      `${target.char} has ${expectedCount} strokes — you drew ${nonEmptyUser.length} so far.`
    );
  } else if (nonEmptyUser.length > expectedCount + maxGentleDiff + 1) {
    strokePenalty = Math.min(35, (nonEmptyUser.length - expectedCount) * 8);
    tips.unshift(
      `Try cleaner strokes — ${target.char} uses ${expectedCount} strokes, and you drew ${nonEmptyUser.length}.`
    );
  } else if (strokeDiff > maxGentleDiff) {
    strokePenalty = (strokeDiff - maxGentleDiff) * 7;
  }

  // Compute shape closeness score (0..100), calibrated cleanly for beginner handwriting
  const meanChamfer = (u2rMean + r2uMean) / 2;
  const p92Chamfer = Math.max(u2rP92, r2uP92);

  const chamferComponent = Math.max(0, 100 - Math.max(0, meanChamfer - 0.025) * 410);
  const coverageComponent = Math.max(0, 100 - Math.max(0, p92Chamfer - 0.09) * 330);
  const strokeComponent = Math.max(0, 100 - Math.max(0, meanMatchedErr - 0.05) * 320);
  const dirComponent = Math.min(100, Math.max(0, avgDirMatch * 100));

  const missingStrokePenalty =
    missingRefStrokes > 0 ? Math.min(42, (missingRefStrokes / Math.max(1, expectedCount)) * 90) : 0;
  const strayStrokePenalty = Math.min(28, strayUserStrokes * 12);

  const rawScore =
    chamferComponent * 0.36 +
    coverageComponent * 0.24 +
    strokeComponent * 0.20 +
    dirComponent * 0.20 -
    aspectPenalty -
    strokePenalty -
    missingStrokePenalty -
    strayStrokePenalty -
    Math.min(28, scribblePenalty);

  const score = Math.round(Math.max(0, Math.min(100, rawScore)));

  // Extra gate so a missing-stroke or wildly wrong-shape attempt cannot slip past
  const tooFewStrokes =
    expectedCount >= 3 && nonEmptyUser.length < Math.ceil(expectedCount * 0.55);
  const hasUnmatchedMajorStroke = expectedCount <= 6 && missingRefStrokes >= 1 && p92Chamfer > 0.2;
  const severeShapeMiss =
    meanChamfer > 0.145 ||
    p92Chamfer > 0.26 ||
    meanMatchedErr > 0.22 ||
    avgDirMatch < 0.45 ||
    hasUnmatchedMajorStroke;

  let status: EvaluationStatus;
  let recognizable = false;
  let headline: string;

  if (score >= 82 && !tooFewStrokes && !severeShapeMiss) {
    status = 'great';
    recognizable = true;
    headline = 'Great writing! Your character looks clear and well-balanced.';
  } else if (score >= 60 && !tooFewStrokes && !severeShapeMiss) {
    status = 'good';
    recognizable = true;
    headline = 'Good attempt! Your character is recognizable.';
  } else if (score >= 42) {
    status = 'almost';
    recognizable = false;
    headline = 'Almost there! A quick adjustment will make it much clearer.';
  } else {
    status = 'try-again';
    recognizable = false;
    headline = `That doesn't look quite like ${target.char} (${target.pinyin}) yet.`;
  }

  // Deduplicate and cap feedback to 2 concise, helpful items
  const uniqueTips = Array.from(new Set(tips)).slice(0, 2);
  if (uniqueTips.length === 0) {
    if (status === 'great') {
      uniqueTips.push('Nice stroke direction and proportions inside the grid.');
    } else if (status === 'good') {
      uniqueTips.push('Watch the step-by-step tutorial if you want to refine the balance.');
    } else {
      uniqueTips.push(
        `Follow the step-by-step guide on the left to trace ${target.char} stroke by stroke.`
      );
    }
  }

  return {
    status,
    recognizable,
    score,
    headline,
    feedback: uniqueTips,
    metrics: {
      userStrokeCount: nonEmptyUser.length,
      expectedStrokeCount: expectedCount,
      shapeCloseness: Math.round(chamferComponent),
      directionMatch: Math.round(dirComponent),
    },
  };
}
