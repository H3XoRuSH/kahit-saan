"use client";

import { useEffect, useRef } from "react";
import type { OptionCard } from "@/lib/types";

export const WHEEL_SLICE_COLORS = [
  "#FFB300", // Mango
  "#00695C", // Teal
  "#B71C1C", // Crimson
  "#2E7D32", // Calamansi
  "#F57F17", // Mango Dark
  "#004D40", // Teal Dark
] as const;

interface Props {
  candidates: OptionCard[];
  targetRotation: number;
  durationMs: number;
  onUnsupported: () => void;
}

const VERT_SRC = `
precision mediump float;
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;

varying vec2 vUv;

uniform sampler2D uWheelTex;
uniform float uAngle;      // clockwise radians
uniform float uBlur;       // 0..1 radial blur factor at high RPM
uniform float uPegCount;   // number of brass rim pegs

const float TILT = 0.21;
const float OUTER_R = 0.90;
const float FACE_R = 0.825;
const float HUB_R = 0.165;
const float HUB_INNER_R = 0.102;
const float HALF_THICK = 0.052;
const float PI = 3.14159265;
const float TAU = 6.2831853;

vec2 rotCW(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(v.x * c + v.y * s, -v.x * s + v.y * c);
}

vec3 sampleWheelFace(vec2 cwPos, float angle, float blurAmt) {
  vec2 p0 = rotCW(cwPos, angle);
  vec2 uv0 = p0 / (2.0 * FACE_R) + 0.5;
  vec3 col = texture2D(uWheelTex, uv0).rgb;

  if (blurAmt > 0.015) {
    float spread = blurAmt * 0.11;
    vec3 acc = col * 0.34;
    acc += texture2D(uWheelTex, rotCW(cwPos, angle - spread * 0.5) / (2.0 * FACE_R) + 0.5).rgb * 0.22;
    acc += texture2D(uWheelTex, rotCW(cwPos, angle + spread * 0.5) / (2.0 * FACE_R) + 0.5).rgb * 0.22;
    acc += texture2D(uWheelTex, rotCW(cwPos, angle - spread) / (2.0 * FACE_R) + 0.5).rgb * 0.11;
    acc += texture2D(uWheelTex, rotCW(cwPos, angle + spread) / (2.0 * FACE_R) + 0.5).rgb * 0.11;
    col = acc;
  }
  return col;
}

void main() {
  vec2 p = vUv * 2.0 - 1.0;

  // Tilted wheel plane: top edge recedes slightly (-z), bottom leans forward (+z)
  float sinT = sin(TILT);
  float cosT = cos(TILT);
  vec3 N = vec3(0.0, sinT, cosT);
  vec3 U = vec3(1.0, 0.0, 0.0);
  vec3 V = vec3(0.0, cosT, -sinT);

  vec3 ro = vec3(0.0, -0.025, 3.85);
  vec3 rd = normalize(vec3(p.x * 1.08, p.y * 1.08, -3.85));
  vec3 lightDir = normalize(vec3(-0.42, 0.62, 0.85));
  vec3 viewDir = normalize(-rd);

  float denom = dot(rd, N);
  float tTop = (HALF_THICK - dot(ro, N)) / denom;
  float tBot = (-HALF_THICK - dot(ro, N)) / denom;

  vec3 hitTop = ro + rd * tTop;
  vec2 localTop = vec2(dot(hitTop, U), dot(hitTop, V));
  float rTop = length(localTop);

  vec3 hitBot = ro + rd * tBot;
  vec2 localBot = vec2(dot(hitBot, U), dot(hitBot, V));
  float rBot = length(localBot);

  // Soft warm espresso ground contact shadow behind/below the wheel
  vec2 shadowCenter = vec2(0.02, -0.10);
  float rShadow = length((p - shadowCenter) * vec2(0.98, 1.06));
  float shadowAlpha = (1.0 - smoothstep(0.62, 1.02, rShadow)) * 0.22;
  vec3 shadowCol = vec3(0.129, 0.102, 0.086);

  vec4 outCol = vec4(shadowCol * shadowAlpha, shadowAlpha);

  // 3D Outer Rim Side Wall (visible along bottom arc where top misses and bottom hits)
  float sideMask = smoothstep(OUTER_R - 0.008, OUTER_R + 0.006, rTop)
                 * (1.0 - smoothstep(OUTER_R - 0.012, OUTER_R + 0.008, rBot));

  if (sideMask > 0.005) {
    // Refine approximate cylinder hit point between tTop and tBot
    float lo = tTop;
    float hi = tBot;
    for (int i = 0; i < 5; i++) {
      float mid = 0.5 * (lo + hi);
      vec3 hm = ro + rd * mid;
      float rm = length(vec2(dot(hm, U), dot(hm, V)));
      if (rm > OUTER_R) lo = mid; else hi = mid;
    }
    vec3 hitSide = ro + rd * (0.5 * (lo + hi));
    vec2 lSide = vec2(dot(hitSide, U), dot(hitSide, V));
    vec2 radDir = normalize(lSide);
    vec3 sideN = normalize(radDir.x * U + radDir.y * V);
    float diff = max(dot(sideN, lightDir), 0.0);
    float rimSpec = pow(max(dot(reflect(-lightDir, sideN), viewDir), 0.0), 16.0);

    // Painted espresso & warm brass side trim band
    float depthFrac = clamp((dot(hitSide, N) + HALF_THICK) / (2.0 * HALF_THICK), 0.0, 1.0);
    vec3 woodBase = mix(vec3(0.10, 0.08, 0.07), vec3(0.24, 0.19, 0.16), depthFrac);
    float stripe = smoothstep(0.38, 0.45, depthFrac) * (1.0 - smoothstep(0.55, 0.62, depthFrac));
    woodBase = mix(woodBase, vec3(0.84, 0.60, 0.14), stripe * 0.65);

    vec3 sideCol = woodBase * (0.58 + 0.65 * diff) + vec3(1.0, 0.94, 0.82) * rimSpec * 0.18;
    outCol = mix(outCol, vec4(sideCol, 1.0), sideMask);
  }

  // Wheel Top Surface (Outer Rim + Pressed Enamel Face + Brass Pegs + Sculpted Hub)
  float topMask = 1.0 - smoothstep(OUTER_R - 0.01, OUTER_R + 0.006, rTop);
  if (topMask > 0.005) {
    // Canvas 2D coords: +x right, +y down
    vec2 cwPos = vec2(localTop.x, -localTop.y);
    vec3 surfCol = vec3(0.14, 0.11, 0.095);
    vec3 surfN = N;
    float gloss = 0.25;

    if (rTop < FACE_R) {
      surfCol = sampleWheelFace(cwPos, uAngle, uBlur);

      // Subtle pressed-enamel dish bevel near outer edge & center hub
      float outerBevel = smoothstep(FACE_R - 0.055, FACE_R, rTop);
      float innerBevel = 1.0 - smoothstep(HUB_R, HUB_R + 0.045, rTop);
      vec2 rad2 = normalize(localTop + vec2(0.0001));
      surfN = normalize(N - (rad2.x * U + rad2.y * V) * (outerBevel * 0.28 - innerBevel * 0.22));
      gloss = 0.34;
    } else {
      // Pressed espresso rim with warm cream enamel pin-line
      float rimMid = (rTop - FACE_R) / (OUTER_R - FACE_R);
      vec3 espressoRim = mix(vec3(0.11, 0.09, 0.08), vec3(0.20, 0.16, 0.14), smoothstep(0.0, 0.5, rimMid));
      float pinLine = 1.0 - smoothstep(0.05, 0.14, abs(rimMid - 0.52));
      surfCol = mix(espressoRim, vec3(0.92, 0.87, 0.80), pinLine * 0.55);
      vec2 rad2 = normalize(localTop + vec2(0.0001));
      surfN = normalize(N + (rad2.x * U + rad2.y * V) * ((rimMid - 0.5) * 0.55));
      gloss = 0.28;
    }

    // Warm Manila directional lighting + subtle baked-enamel specular sheen
    float diff = max(dot(surfN, lightDir), 0.0);
    vec3 halfVec = normalize(lightDir + viewDir);
    float spec = pow(max(dot(surfN, halfVec), 0.0), 28.0);
    // Subtle diagonal gloss band across baked enamel face
    float sheenBand = smoothstep(0.65, 1.0, 1.0 - abs(localTop.x * 0.55 - localTop.y * 0.45 + 0.15));

    surfCol = surfCol * (0.76 + 0.34 * diff) + vec3(1.0, 0.97, 0.90) * (spec * gloss + sheenBand * 0.055);

    // Subtle groove shadow at face/rim seam
    float seam = 1.0 - smoothstep(0.0, 0.018, abs(rTop - FACE_R));
    surfCol *= mix(1.0, 0.62, seam);

    // Protruding Brass Rim Pegs rotating with the wheel
    vec2 rotPegPos = rotCW(cwPos, uAngle);
    float pegAngle = atan(rotPegPos.x, -rotPegPos.y); // 0 at 12 o'clock, clockwise
    if (pegAngle < 0.0) pegAngle += TAU;
    float pegStep = TAU / max(uPegCount, 1.0);
    float nearestIdx = floor(pegAngle / pegStep + 0.5);
    float nearestA = nearestIdx * pegStep;
    vec2 pegCenter = vec2(sin(nearestA), -cos(nearestA)) * (FACE_R - 0.032);

    // Tiny peg shadow offset away from top-left light
    float pegShadowD = length((rotPegPos - pegCenter) - vec2(0.012, 0.014));
    float pegShadow = (1.0 - smoothstep(0.016, 0.040, pegShadowD)) * 0.42;
    surfCol *= (1.0 - pegShadow);

    float pegD = length(rotPegPos - pegCenter);
    float pegR = 0.028;
    float pegMask = 1.0 - smoothstep(pegR - 0.006, pegR + 0.004, pegD);
    if (pegMask > 0.005) {
      vec2 pn2 = (rotPegPos - pegCenter) / pegR;
      float pz = sqrt(max(0.0, 1.0 - dot(pn2, pn2)));
      vec3 pegN = normalize(pn2.x * U - pn2.y * V + pz * N);
      float pDiff = max(dot(pegN, lightDir), 0.0);
      float pSpec = pow(max(dot(pegN, halfVec), 0.0), 36.0);
      vec3 brassCol = vec3(0.95, 0.72, 0.18) * (0.55 + 0.65 * pDiff) + vec3(1.0, 0.97, 0.85) * pSpec * 0.85;
      surfCol = mix(surfCol, brassCol, pegMask);
    }

    // Center Sculpted Espresso & Golden Mango Hub Cap
    float hubShadow = (1.0 - smoothstep(HUB_R, HUB_R + 0.045, length(localTop - vec2(0.016, -0.022)))) * 0.35;
    surfCol *= (1.0 - hubShadow);

    float hubMask = 1.0 - smoothstep(HUB_R - 0.008, HUB_R + 0.005, rTop);
    if (hubMask > 0.005) {
      vec2 hn2 = localTop / HUB_R;
      float hz = sqrt(max(0.0, 1.0 - dot(hn2, hn2) * 0.55));
      vec3 hubN = normalize(hn2.x * U + hn2.y * V + hz * N);
      float hDiff = max(dot(hubN, lightDir), 0.0);
      float hSpec = pow(max(dot(hubN, halfVec), 0.0), 32.0);

      float whiteRing = 1.0 - smoothstep(0.008, 0.018, abs(rTop - (HUB_R - 0.014)));
      float mangoCap = 1.0 - smoothstep(HUB_INNER_R - 0.006, HUB_INNER_R + 0.006, rTop);
      vec3 hubBase = mix(vec3(0.11, 0.09, 0.08), vec3(1.0, 0.702, 0.0), mangoCap);
      hubBase = mix(hubBase, vec3(1.0, 0.984, 0.949), whiteRing * 0.9);
      vec3 hubCol = hubBase * (0.68 + 0.45 * hDiff) + vec3(1.0, 0.97, 0.88) * hSpec * 0.45;
      surfCol = mix(surfCol, hubCol, hubMask);
    }

    outCol = mix(outCol, vec4(surfCol, 1.0), topMask);
  }

  if (outCol.a < 0.005) discard;
  gl_FragColor = outCol;
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

/** Exact cubic-bezier(0.12, 0.8, 0.25, 1) solver matching SpinWheel deceleration. */
function easeWheelOut(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const x1 = 0.12;
  const y1 = 0.8;
  const x2 = 0.25;
  const y2 = 1.0;

  let t = x;
  for (let i = 0; i < 6; i++) {
    const u = 1 - t;
    const bx = 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t;
    const dx = 3 * u * u * x1 + 6 * u * t * (x2 - x1) + 3 * t * t * (1 - x2);
    if (Math.abs(dx) < 1e-6) break;
    t = Math.min(1, Math.max(0, t - (bx - x) / dx));
  }
  const u = 1 - t;
  return 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t;
}

function drawWheelTexture(
  candidates: OptionCard[],
  fontFamily: string,
): HTMLCanvasElement {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.495;
  const numSlices = Math.max(1, candidates.length);
  const sliceRad = (Math.PI * 2) / numSlices;
  const sliceDeg = 360 / numSlices;

  ctx.clearRect(0, 0, size, size);

  candidates.forEach((candidate, i) => {
    const startRad = -Math.PI / 2 + i * sliceRad;
    const endRad = startRad + sliceRad;
    const midDeg = (i + 0.5) * sliceDeg;
    const color = WHEEL_SLICE_COLORS[i % WHEEL_SLICE_COLORS.length];

    // Wedge fill
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startRad, endRad);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    // Subtle inner enamel warm highlight ring per wedge
    ctx.save();
    ctx.clip();
    const grad = ctx.createRadialGradient(cx, cy, radius * 0.18, cx, cy, radius);
    grad.addColorStop(0, "rgba(255, 251, 242, 0.14)");
    grad.addColorStop(0.75, "rgba(255, 251, 242, 0.0)");
    grad.addColorStop(1, "rgba(33, 26, 22, 0.16)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.restore();

    // Slice divider stroke
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startRad, endRad);
    ctx.closePath();
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#211A16";
    ctx.stroke();

    // Crisp uppercase Departure Mono label
    const raw = candidate.title.trim().toUpperCase();
    const isDuo = numSlices === 2;
    const maxChars = isDuo ? 14 : numSlices <= 4 ? 13 : 11;
    const label = raw.length > maxChars ? `${raw.slice(0, maxChars - 1)}…` : raw;
    const fontPx = isDuo
      ? 62
      : numSlices <= 3
        ? label.length > 9
          ? 44
          : 50
        : numSlices <= 5
          ? label.length > 8
            ? 38
            : 42
          : label.length > 8
            ? 34
            : 38;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((midDeg * Math.PI) / 180);

    if (isDuo) {
      ctx.translate(0, -radius * 0.52);
    } else {
      ctx.translate(0, -radius * 0.56);
      ctx.rotate(midDeg < 180 ? -Math.PI / 2 : Math.PI / 2);
    }

    ctx.font = `900 ${fontPx}px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = isDuo ? 12 : 10;
    ctx.strokeStyle = "#211A16";
    ctx.strokeText(label, 0, 0);
    ctx.fillStyle = "#FFFBF2";
    ctx.fillText(label, 0, 0);
    ctx.restore();
  });

  // Vintage painted cream pinstripe inside the enamel rim
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.945, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(255, 251, 242, 0.5)";
  ctx.stroke();

  return c;
}

export default function SpinWheelCanvas({
  candidates,
  targetRotation,
  durationMs,
  onUnsupported,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);
  const onUnsupportedRef = useRef(onUnsupported);

  useEffect(() => {
    onUnsupportedRef.current = onUnsupported;
  }, [onUnsupported]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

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
      (canvas.getContext("webgl2", attrs) as WebGLRenderingContext | null) ||
      (canvas.getContext("webgl", attrs) as WebGLRenderingContext | null);

    if (!gl || gl.isContextLost()) {
      onUnsupportedRef.current();
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      onUnsupportedRef.current();
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      onUnsupportedRef.current();
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      onUnsupportedRef.current();
      return;
    }

    const quad = gl.createBuffer();
    const tex = gl.createTexture();
    if (!quad || !tex) {
      if (quad) gl.deleteBuffer(quad);
      if (tex) gl.deleteTexture(tex);
      gl.deleteProgram(program);
      onUnsupportedRef.current();
      return;
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const aPos = gl.getAttribLocation(program, "aPos");
    const uWheelTex = gl.getUniformLocation(program, "uWheelTex");
    const uAngle = gl.getUniformLocation(program, "uAngle");
    const uBlur = gl.getUniformLocation(program, "uBlur");
    const uPegCount = gl.getUniformLocation(program, "uPegCount");

    // 3 pegs per slice when <=3 slices (at 0, 1/3, 2/3) or 1 per boundary when >=4,
    // so the pointer always settles cleanly centered between two framing brass pegs.
    const numSlices = Math.max(1, candidates.length);
    const pegCount = numSlices <= 3 ? numSlices * 3 : numSlices;
    const pegStepDeg = 360 / pegCount;

    const uploadTexture = () => {
      if (disposed) return;
      const computedFont =
        getComputedStyle(document.body).fontFamily || "ui-monospace, monospace";
      const atlas = drawWheelTexture(candidates, computedFont);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
    };

    let disposed = false;
    let lastAngleDeg = 0;
    let lastBlur = 0;
    let rafId = 0;

    const renderFrame = (angleDeg: number, blurFactor: number) => {
      if (disposed || gl.isContextLost()) return;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(uWheelTex, 0);
      gl.uniform1f(uAngle, (angleDeg * Math.PI) / 180);
      gl.uniform1f(uBlur, blurFactor);
      gl.uniform1f(uPegCount, pegCount);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const syncSize = () => {
      if (disposed || gl.isContextLost()) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (!rafId) renderFrame(lastAngleDeg, lastBlur);
    };

    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    uploadTexture();
    syncSize();

    // Re-upload and repaint once custom Departure Mono finishes loading
    document.fonts?.ready.then(() => {
      if (disposed) return;
      uploadTexture();
      if (!rafId) renderFrame(lastAngleDeg, lastBlur);
    });

    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncSize) : null;
    ro?.observe(canvas);
    window.addEventListener("resize", syncSize, { passive: true });

    const startTime = performance.now();
    let prevTime = startTime;
    let prevAngleDeg = 0;
    let lastPegIdx = 0;
    let pointerDeg = 0;
    let pointerVel = 0;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      cancelAnimationFrame(rafId);
      rafId = 0;
      onUnsupportedRef.current();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);

    const draw = (now: number) => {
      rafId = 0;
      if (disposed) return;

      const elapsed = Math.max(0, now - startTime);
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      const t = Math.min(1, elapsed / Math.max(1, durationMs));
      const eased = easeWheelOut(t);
      const angleDeg = eased * targetRotation;
      const degPerSec = (angleDeg - prevAngleDeg) / dt;
      prevAngleDeg = angleDeg;

      // Trigger physical peg-clack deflection on top crimson pointer
      const currentPegIdx = Math.floor(angleDeg / pegStepDeg);
      if (currentPegIdx > lastPegIdx) {
        const kick = Math.min(34, 13 + degPerSec * 0.032);
        pointerDeg = Math.max(pointerDeg, kick);
        pointerVel = Math.min(pointerVel, -40);
        lastPegIdx = currentPegIdx;
      }

      // Spring-damper return for pointer needle
      const stiffness = 280;
      const damping = 16;
      const accel = -stiffness * pointerDeg - damping * pointerVel;
      pointerVel += accel * dt;
      pointerDeg += pointerVel * dt;

      if (pointerRef.current) {
        pointerRef.current.style.transform = `rotate(${-pointerDeg.toFixed(2)}deg)`;
      }

      const blurFactor = Math.min(1, Math.max(0, (degPerSec - 240) / 950));
      lastAngleDeg = angleDeg;
      lastBlur = blurFactor;

      renderFrame(angleDeg, blurFactor);

      const pointerSettled = Math.abs(pointerDeg) < 0.15 && Math.abs(pointerVel) < 0.5;
      if (t < 1 || !pointerSettled) {
        rafId = requestAnimationFrame(draw);
      } else if (pointerRef.current) {
        pointerRef.current.style.transform = "rotate(0deg)";
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      rafId = 0;
      ro?.disconnect();
      window.removeEventListener("resize", syncSize);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      if (!gl.isContextLost()) {
        gl.deleteTexture(tex);
        gl.deleteBuffer(quad);
        gl.deleteProgram(program);
      }
    };
  }, [candidates, targetRotation, durationMs]);

  return (
    <div className="relative flex items-center justify-center pt-5">
      {/* Spring-deflected Crimson Flapper Needle */}
      <div
        ref={pointerRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0.5 z-20 flex origin-top flex-col items-center will-change-transform"
      >
        {/* unslop-anything-ignore status-dot */}
        <div className="h-3 w-3 rounded-full border-2 border-espresso bg-mango shadow-xs" />
        <div className="-mt-1 h-0 w-0 border-x-[14px] border-x-transparent border-t-[26px] border-t-crimson drop-shadow-md" />
      </div>

      {/* 3D WebGL Perya Wheel */}
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Spinning 3D wheel with ${candidates.map((c) => c.title).join(", ")}`}
        className="h-[304px] w-[304px] max-h-[82vw] max-w-[82vw] md:h-[436px] md:w-[436px] md:max-h-[72dvh] md:max-w-[72dvh]"
      />
    </div>
  );
}
