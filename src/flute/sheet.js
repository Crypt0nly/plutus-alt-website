// Flute's glass: one sheet of fluted (reeded) glass with one warm light
// behind it, drawn in WebGL on a canvas that is fixed behind the whole page
// (docs/glass-designs.md).
//
// The canvas paints three things, back to front:
//
//   1 the paper, and the light: a sun with a soft halo, and a cooler light
//     low on the other side. Its colours run from dawn to dusk (`day`);
//   2 text. The opening's headline is measured in the DOM, glyph by glyph,
//     and drawn into a texture. The real text stays in the page, transparent;
//   3 the sheet. It hangs from the right edge of the window and reaches as
//     far left as `edge`. Every flute is a small cylinder lens: it gathers a
//     view wider than itself, so the light behind breaks into bars and a
//     word into slices. A lit shoulder, a dark groove and a polished cut
//     edge make it a solid thing. Where the pointer rests the flutes relax
//     into plain glass, so the page can be read through it.
//
// Like Prism's lens this is meant to be calm: the sheet slides and the light
// drifts the way a critically damped spring moves, without ever overshooting.
// The module knows nothing about the page: main.js tells it where the edge
// and the sun should be (`target`), and when to draw.

const VERT = 'attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}';

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uRes;       // canvas size, device px
uniform float uPx;       // device px per CSS px
uniform float uTime;
uniform float uTheme;    // 0 light paper … 1 dark paper
uniform float uDay;      // 0 dawn … 1 dusk
uniform vec2 uSun;       // the light's centre, device px from the top left
uniform float uSunR;     // its size, device px
uniform float uEdge;     // the sheet's left edge, device px
uniform float uPitch;    // the width of one flute, device px
uniform float uBend;     // 0 plain glass … 1 fluted
uniform vec3 uClear;     // x, y, radius of the place the pointer has cleared
uniform sampler2D uText; // r: ink voice, g: soft voice
uniform float uTextOn;   // 0 … 1
uniform float uTextY;    // how far the text has scrolled since it was drawn

// How many flutes' worth of what is behind it one flute shows. The light is
// far behind the glass: a flute gathers a wide view of it into one bar. The
// headline lies right against the glass, where a flute works as a magnifier:
// it shows a little less than its own width, a little larger, so a letter
// is ruled into slices but never doubled, and stays readable.
const float FAR = 2.7;
const float NEAR = 0.74;

vec3 pick(vec3 light, vec3 dark) { return mix(light, dark, uTheme); }
float pickf(float light, float dark) { return mix(light, dark, uTheme); }

// 1 — the paper and the light behind the glass
vec3 field(vec2 p) {
  vec3 base = pick(vec3(0.953, 0.941, 0.914), vec3(0.047, 0.043, 0.039));
  vec3 cFar = mix(pick(vec3(0.96, 0.70, 0.74), vec3(0.42, 0.13, 0.30)), pick(vec3(0.80, 0.66, 0.92), vec3(0.26, 0.14, 0.46)), uDay);
  vec3 cHalo = mix(pick(vec3(1.0, 0.56, 0.36), vec3(0.86, 0.27, 0.16)), pick(vec3(0.98, 0.50, 0.52), vec3(0.78, 0.20, 0.36)), uDay);
  vec3 cCore = mix(pick(vec3(1.0, 0.86, 0.56), vec3(1.0, 0.66, 0.30)), pick(vec3(1.0, 0.78, 0.60), vec3(1.0, 0.56, 0.38)), uDay);
  vec3 cCool = mix(pick(vec3(0.74, 0.78, 0.94), vec3(0.10, 0.16, 0.42)), pick(vec3(0.68, 0.72, 0.94), vec3(0.08, 0.14, 0.40)), uDay);
  vec2 q = (p - uSun) / uSunR;
  float d2 = dot(q, q);
  vec3 c = base;
  c = mix(c, cFar, exp(-d2 * 0.75) * pickf(0.46, 0.5));
  c = mix(c, cHalo, exp(-d2 * 2.1) * pickf(0.66, 0.62));
  c = mix(c, cCore, exp(-d2 * 6.5) * pickf(0.85, 0.8));
  // the cooler light, low on the other side: the paper is never one colour
  vec2 q2 = (p - vec2(uRes.x - uSun.x, uRes.y * 1.08)) / (uSunR * 1.5);
  c = mix(c, cCool, exp(-dot(q2, q2) * 0.9) * pickf(0.24, 0.36));
  return c;
}

// 2 — the text over it: how much ink lies at p (r: ink voice, g: soft voice)
vec2 inkAt(vec2 p) {
  if (uTextOn < 0.004) return vec2(0.0);
  vec2 uv = vec2(p.x, p.y - uTextY) / uRes;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec2(0.0);
  return texture2D(uText, uv).rg * uTextOn;
}

vec3 write(vec3 bg, vec2 m) {
  vec3 ink = pick(vec3(0.09, 0.078, 0.06), vec3(0.957, 0.937, 0.90));
  vec3 c = mix(bg, ink, m.r);
  return mix(c, mix(bg, ink, 0.6), m.g);
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec3 col;
  float into = p.x - uEdge; // how far into the sheet this pixel is

  if (into >= 0.0) {
    // 3 — one flute: where this pixel sits across it, −0.5 … 0.5
    float u = into / uPitch;
    float f = fract(u) - 0.5;
    float centre = uEdge + (floor(u) + 0.5) * uPitch;
    // the place the pointer has cleared
    float open = uClear.z > 1.0 ? 1.0 - smoothstep(uClear.z * 0.4, uClear.z, distance(p, uClear.xy)) : 0.0;
    float bend = uBend * (1.0 - open);
    // the flute gathers a view wider than itself; each colour bends a little
    // differently, which leaves a hair of colour on the bars of light
    float far = mix(p.x, centre + f * uPitch * FAR, bend);
    float near = mix(p.x, centre + f * uPitch * NEAR, bend);
    float split = f * uPitch * 0.22 * bend;
    col = vec3(field(vec2(far + split, p.y)).r, field(vec2(far, p.y)).g, field(vec2(far - split, p.y)).b);
    col = write(col, inkAt(vec2(near, p.y)));
    // the glass itself: a breath lighter than open air
    col = mix(col, pick(vec3(1.0), vec3(0.78, 0.74, 0.70)), pickf(0.07, 0.035));
    // light falls from the left: the near shoulder of a flute is lit, with a
    // soft line of shine on it, and the groove between two flutes is dark
    col *= 1.0 - bend * 0.11 * f;
    col += bend * pickf(0.085, 0.05) * smoothstep(0.11, 0.0, abs(f + 0.29));
    col *= 1.0 - bend * pickf(0.085, 0.22) * smoothstep(0.33, 0.5, abs(f));
    // the cut edge: a polished line, and the thickness of the glass behind it
    float line = 1.0 - smoothstep(0.0, 1.6 * uPx, into);
    float thick = smoothstep(1.6 * uPx, 3.0 * uPx, into) * (1.0 - smoothstep(3.0 * uPx, 11.0 * uPx, into));
    col *= 1.0 - thick * pickf(0.07, 0.16);
    col = mix(col, vec3(1.0), line * pickf(0.9, 0.55));
  } else {
    col = write(field(p), inkAt(p));
    // the sheet stands a little off the paper: a soft shadow beside its edge
    col *= 1.0 - pickf(0.085, 0.3) * exp(into / (22.0 * uPx));
  }

  // a grain too fine to see, so the soft light never bands
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 150.0;
  gl_FragColor = vec4(col, 1.0);
}`;

// How long a move takes, in seconds: about a third of the way there after
// one such time, and at rest after three.
const SLIDE = 0.75; // the sheet's edge
const DRIFT = 1.3; // the light
const WIPE = 0.4; // the cleared place following the pointer

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(log || 'shader did not compile');
  }
  return shader;
}

// Returns the sheet, or null where WebGL is not available (the page then
// keeps its still glass and its real headline).
export function createSheet(canvas) {
  let gl = null;
  try {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  } catch {
    gl = null;
  }
  if (!gl) return null;

  let program;
  try {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'program did not link');
  } catch (error) {
    console.warn('Flute sheet: WebGL shader unavailable.', error);
    return null;
  }
  gl.useProgram(program);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const U = {};
  for (const name of ['uRes', 'uPx', 'uTime', 'uTheme', 'uDay', 'uSun', 'uSunR', 'uEdge', 'uPitch', 'uBend', 'uClear', 'uText', 'uTextOn', 'uTextY']) {
    U[name] = gl.getUniformLocation(program, name);
  }

  // the text texture starts as one black pixel: no text
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0]));
  gl.uniform1i(U.uText, 0);

  const paper = document.createElement('canvas');
  const pen = paper.getContext('2d');

  const sheet = {
    // where things should be, in CSS px of the window; main.js writes these.
    // `edge` is the sheet's left edge; cx, cy, cr the place the pointer clears
    target: { edge: 0, sunX: 0, sunY: 0, sunR: 1, cx: 0, cy: 0, cr: 0 },
    pos: { edge: 0, sunX: 0, sunY: 0, sunR: 1, cx: 0, cy: 0, cr: 0 },
    vel: { edge: 0, sunX: 0, sunY: 0, sunR: 0, cx: 0, cy: 0, cr: 0 },
    day: 0, // 0 dawn … 1 dusk
    bend: 1, // 0 plain glass … 1 fluted
    pitch: 26, // one flute, CSS px
    text: { on: 0, y: 0 },
    hasText: false,
    lost: false,
  };

  let width = 0;
  let height = 0;
  let ratio = 1;
  let theme = 0;
  let themeTo = 0;
  let started = false;
  let source = null; // { stage, elements, top }

  // Sharp on any screen, but never more pixels than a phone can shade.
  let scale = 1;
  const pixelRatio = () => Math.min(window.devicePixelRatio || 1, window.innerWidth <= 820 ? 1.5 : 2) * scale;
  // ?glass=full keeps every pixel however slow the frame (for screenshots)
  const adapt = new URLSearchParams(location.search).get('glass') !== 'full';

  sheet.resize = () => {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const next = pixelRatio();
    if (w === width && h === height && next === ratio) return false;
    width = w;
    height = h;
    ratio = next;
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    gl.viewport(0, 0, canvas.width, canvas.height);
    sheet.drawText();
    return true;
  };

  // The stage holds still while the canvas shows its text, so every glyph is
  // drawn where the stage puts it when it is stuck at `top` — wherever the
  // page happens to be scrolled to right now. Once the stage lets go, main.js
  // moves the drawn text with it (`text.y`).
  sheet.bindText = (stage, elements, top) => {
    source = { stage, elements, top };
    sheet.drawText();
  };

  sheet.drawText = () => {
    if (!source || sheet.lost) return;
    const { stage, elements, top } = source;
    paper.width = canvas.width;
    paper.height = canvas.height;
    pen.globalCompositeOperation = 'source-over';
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, paper.width, paper.height);
    // each voice only adds to its own channel
    pen.globalCompositeOperation = 'lighter';
    pen.textBaseline = 'alphabetic';
    const dy = top() - stage.getBoundingClientRect().top;
    const range = document.createRange();
    let drawn = 0;
    for (const element of elements) {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        const style = getComputedStyle(parent);
        const size = parseFloat(style.fontSize) * ratio;
        pen.font = `${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`;
        pen.fillStyle = parent.closest('[data-voice]')?.dataset.voice === 'soft' ? '#0f0' : '#f00';
        const metrics = pen.measureText('Hg');
        const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
        const value = node.nodeValue;
        for (let i = 0; i < value.length; i += 1) {
          if (value[i].trim() === '') continue;
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const rect = range.getBoundingClientRect();
          if (!rect.width) continue;
          pen.fillText(value[i], rect.left * ratio, (rect.top + dy) * ratio + ascent);
          drawn += 1;
        }
      }
    }
    sheet.hasText = drawn > 0;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, paper);
  };

  sheet.setTheme = (dark, now = false) => {
    themeTo = dark ? 1 : 0;
    if (now) theme = themeTo;
  };

  // put everything on its target without the way there
  sheet.snap = () => {
    for (const key of Object.keys(sheet.pos)) {
      sheet.pos[key] = sheet.target[key];
      sheet.vel[key] = 0;
    }
  };

  // A critically damped follower: it gathers speed gently, arrives gently and
  // never overshoots. `time` is roughly how long it trails a moving target.
  const glide = (key, time, dt) => {
    const omega = 2 / time;
    const x = omega * dt;
    const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const away = sheet.pos[key] - sheet.target[key];
    const push = (sheet.vel[key] + omega * away) * dt;
    sheet.vel[key] = (sheet.vel[key] - omega * push) * decay;
    sheet.pos[key] = sheet.target[key] + (away + push) * decay;
  };

  // One frame. `dt` in seconds; `still` draws everything where it is told to
  // be, without the glide there (reduced motion).
  let slow = 0;
  sheet.draw = (time, dt, still = false) => {
    if (sheet.lost) return;
    if (still) sheet.snap();
    else if (dt > 0) {
      const step = Math.min(dt, 0.05);
      glide('edge', SLIDE, step);
      for (const key of ['sunX', 'sunY', 'sunR']) glide(key, DRIFT, step);
      for (const key of ['cx', 'cy', 'cr']) glide(key, WIPE, step);
    }
    theme += (themeTo - theme) * (still ? 1 : 1 - 0.9 ** Math.min(dt * 60, 3));

    const { pos } = sheet;
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uPx, ratio);
    gl.uniform1f(U.uTime, time);
    gl.uniform1f(U.uTheme, theme);
    gl.uniform1f(U.uDay, sheet.day);
    gl.uniform2f(U.uSun, pos.sunX * ratio, pos.sunY * ratio);
    gl.uniform1f(U.uSunR, Math.max(1, pos.sunR * ratio));
    gl.uniform1f(U.uEdge, pos.edge * ratio);
    gl.uniform1f(U.uPitch, Math.max(4, sheet.pitch * ratio));
    gl.uniform1f(U.uBend, sheet.bend);
    gl.uniform3f(U.uClear, pos.cx * ratio, pos.cy * ratio, pos.cr * ratio);
    gl.uniform1f(U.uTextOn, sheet.hasText ? sheet.text.on : 0);
    gl.uniform1f(U.uTextY, sheet.text.y * ratio);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (!started) {
      started = true;
      document.documentElement.classList.add('fl-gl-on');
    }

    // A machine that cannot keep up gets fewer pixels, not a slower page.
    if (adapt && !still && dt > 0) {
      slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 2);
      if (slow > 50 && scale > 0.5) {
        scale *= 0.75;
        slow = 0;
        sheet.resize();
      }
    }
  };

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    sheet.lost = true;
    document.documentElement.classList.remove('fl-gl-on', 'fl-gl-text');
  });

  sheet.size = () => ({ width, height });
  sheet.resize();
  return sheet;
}
