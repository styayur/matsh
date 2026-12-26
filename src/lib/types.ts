// Core domain types shared across content, math and visualizations.

export type Lang = 'zh-CN' | 'en' | 'bilingual';

/** A localized string pair. Bilingual mode renders both together. */
export interface Loc {
  en: string;
  zh: string;
}

/** Curve definition: evaluated with real math, never string-eval'd. */
export interface CurveSpec {
  /** f(x, params) -> y. Must return NaN/Infinity outside the domain. */
  fn: (x: number, p: Record<string, number>) => number;
  color?: string;
  width?: number;
  dash?: string; // CSS stroke-dasharray for reference/asymptote lines
  label?: Loc;
  legend?: boolean;
}

export interface SliderSpec {
  key: string;
  label: Loc;
  min: number;
  max: number;
  step: number;
  value: number;
  unit?: string;
}

export interface PointSpec {
  x: number;
  y?: number; // computed from fn if omitted
  label?: Loc;
  draggable?: boolean;
}

/** Optional computed overlays layered onto the plot. */
export interface OverlaySpec {
  kind:
    | 'secant'
    | 'tangent'
    | 'riemann'
    | 'area'
    | 'derivativeCurve'
    | 'taylorPoly'
    | 'newtonSteps'
    | 'arrow';
  fromKey?: string; // slider/point driving the overlay
  toKey?: string;
  curveIndex?: number; // which curve the overlay applies to
  n?: number; // rectangles / newton iterations
  count?: number; // taylor order
  at?: number; // base point
}

export interface VectorSpec {
  x: number;
  y: number;
  label?: Loc;
  color?: string;
}

export interface Function2DSpec {
  kind: 'function2d';
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  curves: CurveSpec[];
  sliders?: SliderSpec[];
  points?: PointSpec[];
  overlays?: OverlaySpec[];
  vectors?: VectorSpec[];
  animate?: { key: string; speed?: number };
}

export interface ParametricSpec {
  kind: 'parametric';
  tMin: number;
  tMax: number;
  x: (t: number, p: Record<string, number>) => number;
  y: (t: number, p: Record<string, number>) => number;
  sliders?: SliderSpec[];
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  color?: string;
}

export interface PolarSpec {
  kind: 'polar';
  thetaMin: number;
  thetaMax: number;
  r: (theta: number, p: Record<string, number>) => number;
  sliders?: SliderSpec[];
  span: number; // plot range for both axes
  color?: string;
}

export interface Surface3DSpec {
  kind: 'surface3d';
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  zMin?: number;
  zMax?: number;
  z: (x: number, y: number, p: Record<string, number>) => number;
  sliders?: SliderSpec[];
  resolution?: number;
  color?: Loc; // label for the surface
}

export interface VectorFieldSpec {
  kind: 'vectorField';
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  /** returns [P, Q] at (x,y) */
  field: (x: number, y: number, p: Record<string, number>) => [number, number];
  /** optional scalar f for direction field (dy/dx = f) */
  scalar?: (x: number, y: number, p: Record<string, number>) => number;
  sliders?: SliderSpec[];
  grid?: number;
  curves?: CurveSpec[]; // solution curves overlaid
}

export interface SequenceSpec {
  kind: 'sequence';
  /** a_n */
  term: (n: number, p: Record<string, number>) => number;
  /** cumulative sum if provided (series partial sums) */
  partial?: boolean;
  nMax: number;
  nMin?: number;
  sliders?: SliderSpec[];
  yMin: number;
  yMax: number;
  limit?: number; // reference horizontal line
  color?: string;
}

export type VizSpec =
  | Function2DSpec
  | ParametricSpec
  | PolarSpec
  | Surface3DSpec
  | VectorFieldSpec
  | SequenceSpec;

export interface SourceRef {
  file: string; // path relative to the upstream quarto/ tree
  section?: string;
  url?: string;
}

export interface Exercise {
  prompt: Loc;
  /** static reference answer / hint */
  answer?: Loc;
}

export interface ReadoutRow {
  label: string;
  value: string;
  hint?: string;
}

export interface Experiment {
  id: string;
  chapterId: string;
  part: 'P0' | 'P1' | 'P2';
  title: Loc;
  summary: Loc;
  concept: Loc;
  formula?: string; // KaTeX, language neutral
  derivation?: Loc;
  julia?: string;
  exercise?: Exercise;
  source: SourceRef;
  viz: VizSpec;
  /** optional live numeric readout, computed by the same math as the tests */
  readout?: (params: Record<string, number>, lang: Lang) => ReadoutRow[];
  /** numeric validation notes surfaced on the page */
  checks?: Loc[];
}
