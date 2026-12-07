// Prism's lens: one piece of liquid glass, drawn in WebGL on a canvas that
// is fixed behind the whole page (docs/glass-designs.md).
//
// The canvas paints three things, back to front:
//
//   1 the canvas colour, and the light the lens carries with it — a few soft
//     lobes of colour that stay close to the glass, so the page is empty
//     wherever the lens is not;
//   2 text. The opening's headline and paragraph are measured in the DOM,
//     glyph by glyph, and drawn into a texture (one voice per colour
//     channel). The real text stays in the page, transparent;
//   3 the lens: a disc that samples 1 and 2 through a magnifying, bending
//     map, once per colour channel with a slightly different strength, which
//     is what puts the spectrum on the edges of the letters. A lit rim, a
//     highlight and the light it throws on the canvas make it a solid thing.
//
// The module knows nothing about the page: main.js tells it where the lens
// should be (`target`), how present the text is (`text`), and when to draw.

const VERT = 'attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}';

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uRes;       // canvas size, device px
uniform float uTime;
uniform vec2 uOrb;       // lens centre, device px from the top left
uniform float uRad;      // lens radius, device px
uniform vec2 uVel;       // lens velocity, for the stretch
uniform float uTheme;    // 0 light canvas … 1 dark canvas
uniform sampler2D uText; // r: ink voice, g: lit voice, b: soft voice
uniform float uTextOn;   // 0 … 1
uniform float uSplit;    // how far the colours of the text stand apart, px
uniform float uZoom;     // text scale about uTextC
uniform vec2 uTextC;
uniform float uGlow;     // strength of the carried light
uniform float uLive;     // 1 while the lens may wobble, 0 for a still frame

const float TAU = 6.2831853;

vec3 pick(vec3 light, vec3 dark) { return mix(light, dark, uTheme); }

// the spectrum as a loop (rim, thrown light)
vec3 spectrum(float t) {
  t = fract(t) * 4.0;
  vec3 a = pick(vec3(0.33, 0.52, 1.0), vec3(0.52, 0.68, 1.0));
  vec3 b = pick(vec3(0.58, 0.38, 1.0), vec3(0.72, 0.60, 1.0));
  vec3 c = pick(vec3(0.96, 0.30, 0.64), vec3(1.0, 0.54, 0.78));
  vec3 d = pick(vec3(1.0, 0.62, 0.24), vec3(1.0, 0.76, 0.52));
  if (t < 1.0) return mix(a, b, smoothstep(0.0, 1.0, t));
  if (t < 2.0) return mix(b, c, smoothstep(0.0, 1.0, t - 1.0));
  if (t < 3.0) return mix(c, d, smoothstep(0.0, 1.0, t - 2.0));
  return mix(d, a, smoothstep(0.0, 1.0, t - 3.0));
}

// the spectrum as a ramp across the window (the lit line of the headline)
vec3 ramp(float u) {
  u = clamp((u - 0.2) / 0.6 + 0.07 * sin(uTime * 0.35), 0.0, 1.0) * 3.0;
  vec3 a = pick(vec3(0.31, 0.49, 1.0), vec3(0.56, 0.71, 1.0));
  vec3 b = pick(vec3(0.55, 0.36, 1.0), vec3(0.72, 0.61, 1.0));
  vec3 c = pick(vec3(0.94, 0.28, 0.62), vec3(1.0, 0.56, 0.78));
  vec3 d = pick(vec3(1.0, 0.60, 0.24), vec3(1.0, 0.77, 0.54));
  if (u < 1.0) return mix(a, b, u);
  if (u < 2.0) return mix(b, c, u - 1.0);
  return mix(c, d, u - 2.0);
}

float lobe(vec2 q, float s) { return exp(-dot(q, q) * s); }

// 1 — the canvas and the light around the lens
vec3 field(vec2 p) {
  vec3 base = pick(vec3(0.957, 0.957, 0.965), vec3(0.024, 0.024, 0.031));
  vec2 q = (p - uOrb) / (uRad * 2.0 + 0.07 * min(uRes.x, uRes.y));
  float t = uTime * 0.14;
  float a1 = lobe(q - vec2(0.55 * cos(t), 0.42 * sin(t * 1.2)), 1.6);
  float a2 = lobe(q - vec2(-0.5 * cos(t * 0.8), -0.46 * sin(t)), 1.8);
  float a3 = lobe(q - vec2(0.3 * sin(t * 0.6), 0.62 * cos(t * 0.9)), 2.1);
  float a4 = lobe(q - vec2(-0.62 * sin(t * 1.1), 0.2 * cos(t * 0.7)), 2.3);
  float k = pick(vec3(0.5), vec3(0.3)).x * uGlow;
  vec3 c = base;
  c = mix(c, pick(vec3(0.45, 0.62, 1.0), vec3(0.22, 0.36, 0.98)), a1 * k);
  c = mix(c, pick(vec3(1.0, 0.52, 0.8), vec3(0.86, 0.14, 0.6)), a2 * k);
  c = mix(c, pick(vec3(1.0, 0.74, 0.42), vec3(1.0, 0.5, 0.14)), a3 * k * 0.9);
  c = mix(c, pick(vec3(0.45, 0.9, 0.8), vec3(0.06, 0.7, 0.66)), a4 * k * 0.7);
  return c;
}

// 2 — the text over it
vec3 scene(vec2 p) {
  vec3 bg = field(p);
  if (uTextOn < 0.004) return bg;
  vec2 uv = ((p - uTextC) / uZoom + uTextC) / uRes;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return bg;
  vec3 m = texture2D(uText, uv).rgb * uTextOn;
  vec3 ink = pick(vec3(0.039, 0.039, 0.051), vec3(0.957, 0.957, 0.965));
  vec3 c = mix(bg, ink, m.r);
  c = mix(c, ramp(p.x / uRes.x), m.g);
  c = mix(c, mix(bg, ink, 0.64), m.b);
  return c;
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 d = p - uOrb;

  // the lens is liquid: it stretches along its motion and its edge breathes
  float speed = length(uVel);
  vec2 dir = speed > 0.001 ? uVel / speed : vec2(1.0, 0.0);
  float k = min(speed * 0.0042, 0.26) * uLive;
  vec2 dl = vec2(dot(d, dir), dot(d, vec2(-dir.y, dir.x)));
  dl = vec2(dl.x / (1.0 + k), dl.y * (1.0 + 0.5 * k));
  float ang = atan(dl.y, dl.x);
  float wob = 1.0 + uLive * (0.016 * sin(3.0 * ang + uTime * 0.9) + 0.011 * sin(5.0 * ang - uTime * 1.25) + 0.008 * sin(2.0 * ang + uTime * 0.6));
  float R = uRad * wob;
  float r = length(dl) / R;
  float px = 1.5 / R; // one and a half pixels, in lens units

  vec3 col;
  vec3 inside = vec3(0.0);
  float cover = 0.0;

  if (r < 1.0 && uRad > 1.0) {
    cover = 1.0 - smoothstep(1.0 - px, 1.0, r);
    float r2 = r * r;
    float z = sqrt(1.0 - r2);
    // 3 — magnified in the middle, bent hard toward the rim; each colour
    // takes a slightly different path, more so toward the rim
    float s = 1.0 - (0.24 + 0.2 * r2 * r);
    float disp = 0.012 + pick(vec3(0.058), vec3(0.07)).x * r2;
    inside = vec3(scene(uOrb + d * (s + disp)).r, scene(uOrb + d * s).g, scene(uOrb + d * (s - disp)).b);

    // light falls from the upper left, whichever way the lens is moving
    vec2 e = d / max(length(d), 0.0001);
    vec3 N = normalize(vec3(e * r, z * 0.9 + 0.25));
    vec3 L = normalize(vec3(-0.5, -0.72, 0.5));
    float nl = dot(N, L);
    float rim = r2 * r2 * r;
    // a breath of milk, so the glass reads on an empty canvas
    inside = mix(inside, vec3(1.0), pick(vec3(0.055), vec3(0.035)).x);
    // the thick edge: lit toward the light, shaded away from it
    inside += rim * max(nl, 0.0) * pick(vec3(0.5), vec3(0.4)).x;
    inside *= 1.0 - rim * max(-nl, 0.0) * pick(vec3(0.26), vec3(0.5)).x;
    // the window in the glass: a crescent just inside the rim, a point of
    // light beside it, and a faint answer on the far side
    float toward = max(dot(e, normalize(vec2(-0.6, -0.8))), 0.0);
    float band = smoothstep(0.7, 0.82, r) * (1.0 - smoothstep(0.86, 0.95, r));
    inside += band * pow(toward, 7.0) * pick(vec3(0.75), vec3(0.5)).x;
    inside += pow(max(dot(N, normalize(vec3(-0.42, -0.56, 0.72))), 0.0), 220.0) * pick(vec3(0.9), vec3(0.8)).x;
    float away = max(dot(e, normalize(vec2(0.62, 0.78))), 0.0);
    inside += smoothstep(0.8, 0.9, r) * (1.0 - smoothstep(0.9, 0.97, r)) * pow(away, 10.0) * pick(vec3(0.3), vec3(0.2)).x;
    // the spectrum along the rim
    float ring = smoothstep(0.86, 0.965, r) * (1.0 - smoothstep(0.965, 1.0, r));
    inside = mix(inside, spectrum(ang / TAU + uTime * 0.04), ring * pick(vec3(0.5), vec3(0.6)).x);
  }

  if (cover < 1.0) {
    col = uSplit > 0.5
      ? vec3(scene(p - vec2(uSplit, 0.0)).r, scene(p).g, scene(p + vec2(uSplit, 0.0)).b)
      : scene(p);
    if (uRad > 1.0) {
      // what the lens does to the canvas around it: a soft shadow beneath,
      // and the light it gathers, thrown down and to the right
      vec2 sd = (d - vec2(0.05, 0.14) * uRad) / uRad;
      float shade = smoothstep(1.5, 0.92, length(sd));
      col *= 1.0 - shade * shade * pick(vec3(0.09), vec3(0.22)).x;
      vec2 cd = (d - vec2(0.44, 0.94) * uRad) / uRad;
      cd *= vec2(0.9, 1.7);
      float thrown = exp(-dot(cd, cd) * 2.2);
      col = mix(col, spectrum(0.12 + cd.x * 0.3 + uTime * 0.03), thrown * pick(vec3(0.2), vec3(0.3)).x);
    }
    col = mix(col, inside, cover);
  } else {
    col = inside;
  }

  // a grain too fine to see, so the soft light never bands
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 150.0;
  gl_FragColor = vec4(col, 1.0);
}`;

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

// Returns the lens, or null where WebGL is not available (the page then
// keeps its still light and its real headline).
export function createLens(canvas) {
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
    console.warn('Prism lens: WebGL shader unavailable.', error);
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
  for (const name of ['uRes', 'uTime', 'uOrb', 'uRad', 'uVel', 'uTheme', 'uText', 'uTextOn', 'uSplit', 'uZoom', 'uTextC', 'uGlow', 'uLive']) {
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

  const sheet = document.createElement('canvas');
  const pen = sheet.getContext('2d');

  const lens = {
    // where the lens should be, in CSS px of the window; main.js writes it
    target: { x: 0, y: 0, r: 0 },
    pos: { x: 0, y: 0, r: 0 },
    vel: { x: 0, y: 0 },
    // how the text is shown; main.js writes it
    text: { on: 0, split: 0, zoom: 1 },
    glow: 1,
    live: true,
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
  let textCentre = { x: 0, y: 0 };

  // Sharp on any screen, but never more pixels than a phone can shade.
  const pixelRatio = () => Math.min(window.devicePixelRatio || 1, window.innerWidth <= 820 ? 1.5 : 2) * scale;
  let scale = 1;
  // ?lens=full keeps every pixel however slow the frame (for screenshots)
  const adapt = new URLSearchParams(location.search).get('lens') !== 'full';

  lens.resize = () => {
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
    lens.drawText();
    return true;
  };

  // The stage holds still while the canvas shows its text, so every glyph is
  // drawn where the stage puts it when it is stuck at `top` — wherever the
  // page happens to be scrolled to right now.
  lens.bindText = (stage, elements, top) => {
    source = { stage, elements, top };
    lens.drawText();
  };

  lens.drawText = () => {
    if (!source || lens.lost) return;
    const { stage, elements, top } = source;
    sheet.width = canvas.width;
    sheet.height = canvas.height;
    pen.globalCompositeOperation = 'source-over';
    pen.fillStyle = '#000';
    pen.fillRect(0, 0, sheet.width, sheet.height);
    // each voice only adds to its own channel
    pen.globalCompositeOperation = 'lighter';
    pen.textBaseline = 'alphabetic';
    const home = stage.getBoundingClientRect();
    const dy = top() - home.top;
    const range = document.createRange();
    const box = { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity };
    let drawn = 0;
    for (const element of elements) {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        const style = getComputedStyle(parent);
        const size = parseFloat(style.fontSize) * ratio;
        pen.font = `${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`;
        const voice = parent.closest('[data-voice]')?.dataset.voice;
        pen.fillStyle = voice === 'light' ? '#0f0' : voice === 'soft' ? '#00f' : '#f00';
        const metrics = pen.measureText('Hg');
        const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
        const value = node.nodeValue;
        for (let i = 0; i < value.length; i += 1) {
          const char = value[i];
          if (char.trim() === '') continue;
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const rect = range.getBoundingClientRect();
          if (!rect.width) continue;
          pen.fillText(char, rect.left * ratio, (rect.top + dy) * ratio + ascent);
          box.l = Math.min(box.l, rect.left);
          box.r = Math.max(box.r, rect.right);
          box.t = Math.min(box.t, rect.top + dy);
          box.b = Math.max(box.b, rect.bottom + dy);
          drawn += 1;
        }
      }
    }
    lens.hasText = drawn > 0;
    if (lens.hasText) textCentre = { x: (box.l + box.r) / 2, y: (box.t + box.b) / 2 };
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, sheet);
  };

  lens.setTheme = (dark, now = false) => {
    themeTo = dark ? 1 : 0;
    if (now) theme = themeTo;
  };

  // put the lens on its target without the flight there
  lens.snap = () => {
    lens.pos.x = lens.target.x;
    lens.pos.y = lens.target.y;
    lens.pos.r = lens.target.r;
    lens.vel.x = 0;
    lens.vel.y = 0;
  };

  // One frame. `dt` in seconds; `still` draws the lens where it is told to
  // be, without spring or wobble (reduced motion).
  let slow = 0;
  lens.draw = (time, dt, still = false) => {
    if (lens.lost) return;
    const n = Math.min(dt * 60, 3); // frames at 60 Hz
    if (still) lens.snap();
    else {
      // a soft spring: the lens trails its target and overshoots a little
      lens.vel.x = (lens.vel.x + (lens.target.x - lens.pos.x) * 0.052 * n) * 0.84 ** n;
      lens.vel.y = (lens.vel.y + (lens.target.y - lens.pos.y) * 0.052 * n) * 0.84 ** n;
      lens.pos.x += lens.vel.x * n;
      lens.pos.y += lens.vel.y * n;
      lens.pos.r += (lens.target.r - lens.pos.r) * (1 - 0.9 ** n);
    }
    theme += (themeTo - theme) * (still ? 1 : 1 - 0.9 ** n);

    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, time);
    gl.uniform2f(U.uOrb, lens.pos.x * ratio, lens.pos.y * ratio);
    gl.uniform1f(U.uRad, lens.pos.r * ratio);
    gl.uniform2f(U.uVel, lens.vel.x * ratio, lens.vel.y * ratio);
    gl.uniform1f(U.uTheme, theme);
    gl.uniform1f(U.uTextOn, lens.hasText ? lens.text.on : 0);
    gl.uniform1f(U.uSplit, lens.text.split * ratio);
    gl.uniform1f(U.uZoom, lens.text.zoom);
    gl.uniform2f(U.uTextC, textCentre.x * ratio, textCentre.y * ratio);
    gl.uniform1f(U.uGlow, lens.glow);
    gl.uniform1f(U.uLive, still || !lens.live ? 0 : 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (!started) {
      started = true;
      document.documentElement.classList.add('pz-gl-on');
    }

    // A machine that cannot keep up gets fewer pixels, not a slower page.
    if (adapt && !still && dt > 0) {
      slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 2);
      if (slow > 50 && scale > 0.5) {
        scale *= 0.75;
        slow = 0;
        lens.resize();
      }
    }
  };

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    lens.lost = true;
    document.documentElement.classList.remove('pz-gl-on', 'pz-gl-text');
  });

  lens.size = () => ({ width, height });
  lens.resize();
  return lens;
}
