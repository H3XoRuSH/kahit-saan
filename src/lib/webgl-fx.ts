export type FxEvent =
  | { type: "strike"; x: number; y: number }
  | { type: "ban"; x: number; y: number; width?: number; height?: number }
  | { type: "bet"; x: number; y: number }
  | { type: "tap"; x: number; y: number; tone: "crimson" | "teal" }
  | { type: "fiesta"; origin?: "center" | "sides" }
  | { type: "coin"; x: number; y: number };

type RGB = readonly [number, number, number];

const PALETTE = {
  mango: [1.0, 0.702, 0.0] as RGB,
  mangoDark: [0.961, 0.498, 0.09] as RGB,
  teal: [0.0, 0.412, 0.361] as RGB,
  crimson: [0.718, 0.11, 0.11] as RGB,
  crimsonBright: [0.827, 0.184, 0.184] as RGB,
  calamansi: [0.18, 0.49, 0.196] as RGB,
  espresso: [0.129, 0.102, 0.086] as RGB,
  cream: [1.0, 0.984, 0.949] as RGB,
  tin: [0.91, 0.875, 0.847] as RGB,
};

const FIESTA_COLORS: readonly RGB[] = [
  PALETTE.mango,
  PALETTE.teal,
  PALETTE.crimsonBright,
  PALETTE.calamansi,
  PALETTE.mangoDark,
];

// Shape kinds matched in fragment shader:
// 0 = ink splatter / enamel chip, 1 = fiesta banderita pennant,
// 2 = busina shockwave ring, 3 = brass peso coin / stamped disc
const SHAPE_INK = 0;
const SHAPE_PENNANT = 1;
const SHAPE_RING = 2;
const SHAPE_COIN = 3;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  size: number;
  endSize: number;
  rot: number;
  vRot: number;
  tilt: number;
  vTilt: number;
  age: number;
  life: number;
  r: number;
  g: number;
  b: number;
  alpha: number;
  shape: number;
}

const MAX_PARTICLES = 420;
const FLOATS_PER_VERTEX = 11; // x, y, u, v, r, g, b, a, shape, tilt, progress
const VERTS_PER_PARTICLE = 4;
const INDICES_PER_PARTICLE = 6;

const VERT_SRC = `
precision mediump float;

attribute vec2 aPos;
attribute vec2 aUv;
attribute vec4 aColor;
attribute vec3 aMeta; // x: shape, y: tilt, z: progress

uniform vec2 uResolution;

varying vec2 vUv;
varying vec4 vColor;
varying vec3 vMeta;

void main() {
  vec2 clip = (aPos / uResolution) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vUv = aUv;
  vColor = aColor;
  vMeta = aMeta;
}
`;

const FRAG_SRC = `
precision mediump float;

varying vec2 vUv;
varying vec4 vColor;
varying vec3 vMeta;

void main() {
  vec2 p = vUv;
  float shape = vMeta.x;
  float tilt = vMeta.y;
  float progress = vMeta.z;

  vec3 col = vColor.rgb;
  float mask = 0.0;

  if (shape < 0.5) {
    // Organic crimson ink droplet / enamel paint chip
    float ang = atan(p.y, p.x);
    float wobble = 0.72
      + 0.14 * sin(ang * 3.0 + tilt)
      + 0.08 * cos(ang * 5.0 - tilt * 1.6);
    float d = length(p);
    mask = 1.0 - smoothstep(wobble - 0.10, wobble + 0.04, d);
    // Subtle dried-ink darker edge on paper
    float rim = smoothstep(wobble * 0.55, wobble, d);
    col *= mix(1.0, 0.80, rim);
  } else if (shape < 1.5) {
    // Fiesta banderita pennant (triangle tapering downward)
    float fold = abs(cos(tilt));
    float topEdge = smoothstep(-0.88, -0.78, p.y);
    float halfWidth = clamp((0.88 - p.y) * 0.52, 0.0, 0.92);
    float sides = 1.0 - smoothstep(halfWidth - 0.08, halfWidth + 0.04, abs(p.x));
    float tip = 1.0 - smoothstep(0.82, 0.92, p.y);
    mask = topEdge * sides * tip;
    // Matte paper directional lighting as it tumbles in 3D
    float shade = mix(0.76, 1.08, fold);
    col = clamp(col * shade, 0.0, 1.0);
    // Tiny top string hem accent
    float hem = 1.0 - smoothstep(-0.78, -0.66, p.y);
    col = mix(col, vec3(1.0, 0.984, 0.949), hem * 0.35);
  } else if (shape < 2.5) {
    // Crisp jeepney busina shockwave ring + radial tick marks
    float d = length(p);
    float thickness = mix(0.11, 0.035, progress);
    float ringDist = abs(d - 0.84);
    float ring = 1.0 - smoothstep(thickness * 0.5, thickness, ringDist);

    float ang = atan(p.y, p.x);
    float ticks = smoothstep(0.35, 0.65, sin(ang * 12.0 + tilt));
    float innerRing = (1.0 - smoothstep(0.025, 0.065, abs(d - 0.62))) * ticks * (1.0 - progress);
    mask = clamp(ring + innerRing * 0.75, 0.0, 1.0);
  } else {
    // Stamped brass peso coin / enamel wax disc
    float d = length(p);
    float body = 1.0 - smoothstep(0.84, 0.92, d);
    float innerRing = 1.0 - smoothstep(0.03, 0.075, abs(d - 0.64));
    float sheen = smoothstep(0.25, 0.95, sin((p.x + p.y) * 2.4 + tilt));
    col = mix(col * 0.84, min(col * 1.24 + vec3(0.16, 0.12, 0.02), vec3(1.0)), sheen * 0.65);
    col = mix(col, col * 0.68, innerRing * 0.55);
    mask = body;
  }

  float alpha = mask * vColor.a;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(col * alpha, alpha);
}
`;

type FxHandler = (event: FxEvent) => boolean;
let activeHandler: FxHandler | null = null;

/**
 * Fires a tactile WebGL particle/decal burst.
 * Returns true if the active WebGL layer accepted it, false so callers can fall back if needed.
 */
export function emitFx(event: FxEvent): boolean {
  if (!activeHandler) return false;
  return activeHandler(event);
}

export function registerFxHandler(handler: FxHandler | null): void {
  activeHandler = handler;
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export class WebGLFxEngine {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private vbo: WebGLBuffer | null = null;
  private ibo: WebGLBuffer | null = null;
  private uResolution: WebGLUniformLocation | null = null;
  private aPos = -1;
  private aUv = -1;
  private aColor = -1;
  private aMeta = -1;

  private vertices = new Float32Array(MAX_PARTICLES * VERTS_PER_PARTICLE * FLOATS_PER_VERTEX);
  private particles: Particle[] = [];
  private rafId: number | null = null;
  private lastTs = 0;
  private width = 0;
  private height = 0;
  private dpr = 1;
  private ready = false;
  private destroyed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.canvas.addEventListener("webglcontextlost", this.handleContextLost);
    this.canvas.addEventListener("webglcontextrestored", this.handleContextRestored);
    this.init();
  }

  public isReady(): boolean {
    return this.ready && !this.destroyed;
  }

  private init(): void {
    const attrs: WebGLContextAttributes = {
      alpha: true,
      antialias: true,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
    };

    const gl =
      (this.canvas.getContext("webgl2", attrs) as WebGLRenderingContext | null) ||
      (this.canvas.getContext("webgl", attrs) as WebGLRenderingContext | null);

    if (!gl || gl.isContextLost()) {
      this.ready = false;
      this.canvas.style.visibility = "hidden";
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      this.ready = false;
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      this.ready = false;
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      this.ready = false;
      return;
    }

    const vbo = gl.createBuffer();
    const ibo = gl.createBuffer();
    if (!vbo || !ibo) {
      if (vbo) gl.deleteBuffer(vbo);
      if (ibo) gl.deleteBuffer(ibo);
      gl.deleteProgram(program);
      this.ready = false;
      return;
    }

    const indices = new Uint16Array(MAX_PARTICLES * INDICES_PER_PARTICLE);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const vi = i * 4;
      const ii = i * 6;
      indices[ii] = vi;
      indices[ii + 1] = vi + 1;
      indices[ii + 2] = vi + 2;
      indices[ii + 3] = vi;
      indices[ii + 4] = vi + 2;
      indices[ii + 5] = vi + 3;
    }

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.vertices.byteLength, gl.DYNAMIC_DRAW);

    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    this.gl = gl;
    this.program = program;
    this.vbo = vbo;
    this.ibo = ibo;
    this.uResolution = gl.getUniformLocation(program, "uResolution");
    this.aPos = gl.getAttribLocation(program, "aPos");
    this.aUv = gl.getAttribLocation(program, "aUv");
    this.aColor = gl.getAttribLocation(program, "aColor");
    this.aMeta = gl.getAttribLocation(program, "aMeta");
    this.ready = true;
    this.canvas.style.visibility = "visible";
    this.resize();
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  public resize(): void {
    if (!this.gl || !this.ready) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Cap DPR at 1.5x for smooth fill-rate on budget Android & in-app webviews
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (w === this.width && h === this.height && dpr === this.dpr) return;

    this.width = w;
    this.height = h;
    this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  private push(p: Particle): void {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  public emit(event: FxEvent): boolean {
    if (!this.isReady()) return false;
    this.resize();

    switch (event.type) {
      case "strike": {
        this.push({
          x: event.x,
          y: event.y,
          vx: 0,
          vy: 0,
          gravity: 0,
          drag: 1,
          size: 16,
          endSize: 64,
          rot: rand(0, Math.PI * 2),
          vRot: 0,
          tilt: rand(0, 6.28),
          vTilt: 2,
          age: 0,
          life: 0.34,
          r: PALETTE.crimsonBright[0],
          g: PALETTE.crimsonBright[1],
          b: PALETTE.crimsonBright[2],
          alpha: 0.72,
          shape: SHAPE_RING,
        });
        for (let i = 0; i < 12; i++) {
          const ang = rand(0, Math.PI * 2);
          const spd = rand(80, 250);
          const c = i % 3 === 0 ? PALETTE.crimson : PALETTE.crimsonBright;
          this.push({
            x: event.x + rand(-8, 8),
            y: event.y + rand(-8, 8),
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - rand(20, 70),
            gravity: 540,
            drag: 0.94,
            size: rand(7, 14),
            endSize: rand(2, 5),
            rot: rand(0, Math.PI * 2),
            vRot: rand(-8, 8),
            tilt: rand(0, 6.28),
            vTilt: rand(-5, 5),
            age: 0,
            life: rand(0.32, 0.56),
            r: c[0],
            g: c[1],
            b: c[2],
            alpha: 0.95,
            shape: SHAPE_INK,
          });
        }
        break;
      }

      case "ban": {
        const hw = (event.width ?? 140) * 0.38;
        const hh = (event.height ?? 120) * 0.34;
        // Double impact ring
        for (let r = 0; r < 2; r++) {
          this.push({
            x: event.x,
            y: event.y,
            vx: 0,
            vy: 0,
            gravity: 0,
            drag: 1,
            size: r === 0 ? 28 : 18,
            endSize: r === 0 ? 150 : 108,
            rot: rand(0, Math.PI * 2),
            vRot: r === 0 ? 1.5 : -2.2,
            tilt: rand(0, 6.28),
            vTilt: 3,
            age: 0,
            life: r === 0 ? 0.44 : 0.36,
            r: r === 0 ? PALETTE.crimson[0] : PALETTE.espresso[0],
            g: r === 0 ? PALETTE.crimson[1] : PALETTE.espresso[1],
            b: r === 0 ? PALETTE.crimson[2] : PALETTE.espresso[2],
            alpha: r === 0 ? 0.85 : 0.45,
            shape: SHAPE_RING,
          });
        }
        // Wet crimson ink droplets + chipped tin/cream enamel flakes
        for (let i = 0; i < 34; i++) {
          const isChip = i >= 22;
          const ang = rand(0, Math.PI * 2);
          const spd = isChip ? rand(120, 310) : rand(95, 340);
          const c = isChip
            ? i % 2 === 0
              ? PALETTE.tin
              : PALETTE.cream
            : i % 4 === 0
              ? PALETTE.espresso
              : i % 2 === 0
                ? PALETTE.crimson
                : PALETTE.crimsonBright;
          this.push({
            x: event.x + rand(-hw, hw),
            y: event.y + rand(-hh, hh),
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - rand(40, 140),
            gravity: isChip ? 760 : 580,
            drag: 0.94,
            size: isChip ? rand(8, 15) : rand(9, 20),
            endSize: isChip ? rand(4, 9) : rand(3, 8),
            rot: rand(0, Math.PI * 2),
            vRot: rand(-10, 10),
            tilt: rand(0, 6.28),
            vTilt: rand(-9, 9),
            age: 0,
            life: rand(0.45, 0.85),
            r: c[0],
            g: c[1],
            b: c[2],
            alpha: 0.96,
            shape: isChip ? SHAPE_PENNANT : SHAPE_INK,
          });
        }
        break;
      }

      case "bet": {
        this.push({
          x: event.x,
          y: event.y,
          vx: 0,
          vy: 0,
          gravity: 0,
          drag: 1,
          size: 18,
          endSize: 82,
          rot: 0,
          vRot: 1.2,
          tilt: 0,
          vTilt: 3,
          age: 0,
          life: 0.42,
          r: PALETTE.calamansi[0],
          g: PALETTE.calamansi[1],
          b: PALETTE.calamansi[2],
          alpha: 0.78,
          shape: SHAPE_RING,
        });
        for (let i = 0; i < 16; i++) {
          const ang = rand(-Math.PI, Math.PI);
          const spd = rand(70, 210);
          const isCoin = i % 3 === 0;
          const c = isCoin ? PALETTE.mango : PALETTE.calamansi;
          this.push({
            x: event.x + rand(-10, 10),
            y: event.y + rand(-10, 10),
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - rand(55, 130),
            gravity: 420,
            drag: 0.95,
            size: isCoin ? rand(10, 15) : rand(7, 13),
            endSize: rand(3, 6),
            rot: rand(0, Math.PI * 2),
            vRot: rand(-7, 7),
            tilt: rand(0, 6.28),
            vTilt: rand(-11, 11),
            age: 0,
            life: rand(0.42, 0.72),
            r: c[0],
            g: c[1],
            b: c[2],
            alpha: 0.95,
            shape: isCoin ? SHAPE_COIN : SHAPE_PENNANT,
          });
        }
        break;
      }

      case "tap": {
        const mainColor = event.tone === "teal" ? PALETTE.teal : PALETTE.crimsonBright;
        const accentColor = PALETTE.mango;
        this.push({
          x: event.x,
          y: event.y,
          vx: 0,
          vy: 0,
          gravity: 0,
          drag: 1,
          size: 22,
          endSize: 138,
          rot: rand(0, Math.PI * 2),
          vRot: rand(-2, 2),
          tilt: rand(0, 6.28),
          vTilt: 4,
          age: 0,
          life: 0.34,
          r: PALETTE.cream[0],
          g: PALETTE.cream[1],
          b: PALETTE.cream[2],
          alpha: 0.85,
          shape: SHAPE_RING,
        });
        for (let i = 0; i < 11; i++) {
          const ang = rand(0, Math.PI * 2);
          const spd = rand(120, 320);
          const c = i % 3 === 0 ? accentColor : i % 3 === 1 ? PALETTE.cream : mainColor;
          this.push({
            x: event.x,
            y: event.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - rand(20, 90),
            gravity: 500,
            drag: 0.92,
            size: rand(7, 13),
            endSize: rand(2, 5),
            rot: rand(0, Math.PI * 2),
            vRot: rand(-10, 10),
            tilt: rand(0, 6.28),
            vTilt: rand(-12, 12),
            age: 0,
            life: rand(0.24, 0.44),
            r: c[0],
            g: c[1],
            b: c[2],
            alpha: 0.95,
            shape: i % 2 === 0 ? SHAPE_PENNANT : SHAPE_INK,
          });
        }
        break;
      }

      case "fiesta": {
        const w = this.width || window.innerWidth;
        const h = this.height || window.innerHeight;
        if (event.origin === "sides") {
          // Twin side fiesta cannons (Receipt reveal)
          for (const side of [0, 1]) {
            const ox = side === 0 ? 12 : w - 12;
            const oy = h * 0.76;
            const baseAng = side === 0 ? -Math.PI * 0.34 : -Math.PI * 0.66;
            for (let i = 0; i < 42; i++) {
              const ang = baseAng + rand(-0.42, 0.42);
              const spd = rand(380, 760);
              const isCoin = i % 7 === 0;
              const c = isCoin
                ? PALETTE.mango
                : FIESTA_COLORS[i % FIESTA_COLORS.length];
              this.push({
                x: ox,
                y: oy,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                gravity: 680,
                drag: 0.982,
                size: isCoin ? rand(12, 17) : rand(14, 24),
                endSize: isCoin ? rand(9, 13) : rand(12, 19),
                rot: rand(0, Math.PI * 2),
                vRot: rand(-6, 6),
                tilt: rand(0, 6.28),
                vTilt: rand(-10, 10),
                age: 0,
                life: rand(1.3, 2.3),
                r: c[0],
                g: c[1],
                b: c[2],
                alpha: 1,
                shape: isCoin ? SHAPE_COIN : SHAPE_PENNANT,
              });
            }
          }
        } else {
          // Center fiesta pop (SpinWheel reveal)
          const ox = w * 0.5;
          const oy = h * 0.48;
          for (let i = 0; i < 64; i++) {
            const ang = rand(-Math.PI, Math.PI);
            const spd = rand(180, 560);
            const isCoin = i % 5 === 0;
            const c = isCoin
              ? PALETTE.mango
              : FIESTA_COLORS[i % FIESTA_COLORS.length];
            this.push({
              x: ox + rand(-18, 18),
              y: oy + rand(-18, 18),
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - rand(110, 260),
              gravity: 640,
              drag: 0.978,
              size: isCoin ? rand(12, 18) : rand(14, 24),
              endSize: isCoin ? rand(10, 14) : rand(11, 18),
              rot: rand(0, Math.PI * 2),
              vRot: rand(-7, 7),
              tilt: rand(0, 6.28),
              vTilt: rand(-11, 11),
              age: 0,
              life: rand(1.1, 2.0),
              r: c[0],
              g: c[1],
              b: c[2],
              alpha: 1,
              shape: isCoin ? SHAPE_COIN : SHAPE_PENNANT,
            });
          }
        }
        break;
      }

      case "coin": {
        for (let i = 0; i < 18; i++) {
          const ang = -Math.PI * 0.5 + rand(-0.68, 0.68);
          const spd = rand(200, 420);
          const isCoin = i % 4 !== 0;
          const c = isCoin ? PALETTE.mango : PALETTE.calamansi;
          this.push({
            x: event.x + rand(-12, 12),
            y: event.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            gravity: 780,
            drag: 0.985,
            size: isCoin ? rand(13, 19) : rand(10, 14),
            endSize: isCoin ? rand(11, 15) : rand(6, 10),
            rot: rand(0, Math.PI * 2),
            vRot: rand(-8, 8),
            tilt: rand(0, 6.28),
            vTilt: rand(-14, 14),
            age: 0,
            life: rand(0.7, 1.2),
            r: c[0],
            g: c[1],
            b: c[2],
            alpha: 1,
            shape: isCoin ? SHAPE_COIN : SHAPE_PENNANT,
          });
        }
        break;
      }
    }

    this.ensureLoop();
    return true;
  }

  private ensureLoop(): void {
    if (this.rafId !== null || this.destroyed) return;
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  private frame = (ts: number): void => {
    this.rafId = null;
    if (this.destroyed || !this.gl || !this.ready) return;

    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    // Step particles
    let write = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) continue;

      const damp = Math.pow(p.drag, dt * 60);
      p.vx *= damp;
      p.vy = p.vy * damp + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
      p.tilt += p.vTilt * dt;

      this.particles[write++] = p;
    }
    this.particles.length = write;

    this.render();

    // Render-on-demand: halt loop completely when idle
    if (this.particles.length > 0) {
      this.rafId = requestAnimationFrame(this.frame);
    }
  };

  private render(): void {
    const gl = this.gl;
    if (!gl || !this.program || !this.vbo || !this.ibo) return;

    gl.clear(gl.COLOR_BUFFER_BIT);
    const count = this.particles.length;
    if (count === 0) return;

    let offset = 0;
    const dpr = this.dpr;

    for (let i = 0; i < count; i++) {
      const p = this.particles[i];
      const progress = p.age / p.life;
      // Smooth ease-out size & fade in final 35% of lifetime
      const easeOut = 1 - Math.pow(1 - progress, 2);
      const radius = (p.size + (p.endSize - p.size) * easeOut) * dpr;
      const fade = progress > 0.65 ? Math.max(0, 1 - (progress - 0.65) / 0.35) : 1;
      const alpha = p.alpha * fade;

      const cosR = Math.cos(p.rot);
      const sinR = Math.sin(p.rot);
      // 3D tumble foreshortening on pennants and coins
      const scaleY =
        p.shape === SHAPE_PENNANT || p.shape === SHAPE_COIN
          ? 0.32 + 0.68 * Math.abs(Math.cos(p.tilt))
          : 1;

      const cx = p.x * dpr;
      const cy = p.y * dpr;

      for (let corner = 0; corner < 4; corner++) {
        const u = corner === 0 || corner === 3 ? -1 : 1;
        const v = corner === 0 || corner === 1 ? -1 : 1;
        const lx = u * radius;
        const ly = v * radius * scaleY;
        const wx = cx + lx * cosR - ly * sinR;
        const wy = cy + lx * sinR + ly * cosR;

        this.vertices[offset++] = wx;
        this.vertices[offset++] = wy;
        this.vertices[offset++] = u;
        this.vertices[offset++] = v;
        this.vertices[offset++] = p.r;
        this.vertices[offset++] = p.g;
        this.vertices[offset++] = p.b;
        this.vertices[offset++] = alpha;
        this.vertices[offset++] = p.shape;
        this.vertices[offset++] = p.tilt;
        this.vertices[offset++] = progress;
      }
    }

    gl.useProgram(this.program);
    gl.uniform2f(this.uResolution, this.canvas.width, this.canvas.height);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferSubData(
      gl.ARRAY_BUFFER,
      0,
      this.vertices.subarray(0, count * VERTS_PER_PARTICLE * FLOATS_PER_VERTEX),
    );

    const stride = FLOATS_PER_VERTEX * 4;
    gl.enableVertexAttribArray(this.aPos);
    gl.vertexAttribPointer(this.aPos, 2, gl.FLOAT, false, stride, 0);

    gl.enableVertexAttribArray(this.aUv);
    gl.vertexAttribPointer(this.aUv, 2, gl.FLOAT, false, stride, 2 * 4);

    gl.enableVertexAttribArray(this.aColor);
    gl.vertexAttribPointer(this.aColor, 4, gl.FLOAT, false, stride, 4 * 4);

    gl.enableVertexAttribArray(this.aMeta);
    gl.vertexAttribPointer(this.aMeta, 3, gl.FLOAT, false, stride, 8 * 4);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    gl.drawElements(gl.TRIANGLES, count * INDICES_PER_PARTICLE, gl.UNSIGNED_SHORT, 0);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.ready = false;
    this.particles.length = 0;
    this.canvas.style.visibility = "hidden";
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  };

  private handleContextRestored = (): void => {
    if (this.destroyed) return;
    this.init();
  };

  public destroy(): void {
    this.destroyed = true;
    this.ready = false;
    this.particles.length = 0;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvas.removeEventListener("webglcontextlost", this.handleContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this.handleContextRestored);

    if (this.gl && !this.gl.isContextLost()) {
      this.gl.clear(this.gl.COLOR_BUFFER_BIT);
      if (this.vbo) this.gl.deleteBuffer(this.vbo);
      if (this.ibo) this.gl.deleteBuffer(this.ibo);
      if (this.program) this.gl.deleteProgram(this.program);
    }
    this.gl = null;
  }
}
