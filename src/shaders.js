// Шейдеры. Место считается в точках поля: x вправо, y вниз. u_view: размер вида в тех же точках.
export const STARS = 72, TAIL = 9;
const CLIP = `uniform vec2 u_view; vec4 clip(vec2 p) { return vec4(p.x / u_view.x * 2. - 1., 1. - p.y / u_view.y * 2., 0, 1); }`;
const HASH = `float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); } float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`;

export const FULL = `layout(location=0) in vec2 a; out vec2 v; void main() { v = vec2(a.x * .5 + .5, .5 - a.y * .5); gl_Position = vec4(a, 0, 1); }`;

// Вечернее небо: четыре цвета сверху вниз, облака, звёзды. Облака подсвечивает салют прошлого кадра.
export const SKY = `${HASH}
in vec2 v; out vec4 o; uniform vec3 c0, c1, c2, c3, sun; uniform float t, night, dark, aura; uniform vec2 u_view; uniform sampler2D noise, glow;
void main() {
  float y = v.y; vec2 p = v * u_view;
  vec3 c = mix(c0, c1, smoothstep(0., .48, y)); c = mix(c, c2, smoothstep(.38, .82, y)); c = mix(c, c3, smoothstep(.74, 1., y));
  vec2 s = vec2(sun.x * u_view.x, u_view.y * sun.y); float d = length((p - s) * vec2(1., 1.25));
  c += c3 * (.42 * exp(-d / 95.) + .2 * exp(-d / 260.));
  vec3 g = texture(glow, vec2(v.x, 1. - v.y)).rgb;
  float a = texture(noise, vec2(p.x / 760. + t * .0021, p.y / 250.)).r, b = texture(noise, vec2(p.x / 300. - t * .0016, p.y / 96. + .37)).g;
  float m = smoothstep(.5, .86, a * .72 + b * .34 + .1 * sin(y * 9.)) * smoothstep(.08, .4, y) * smoothstep(1.02, .72, y);
  vec3 lit = mix(c1 * 1.25, c3 * 1.05, smoothstep(.3, .95, y));
  // Северное сияние: занавес с резким нижним краем.
  if (aura > 0.) for (int i = 0; i < 2; i++) { float k = float(i), e = .36 + k * .14 + .07 * sin(p.x / 88. + t * .11 + k * 2.) + .045 * sin(p.x / 37. - t * .17 + k) - y, ray = .4 + 1.1 * texture(noise, vec2(p.x / 150. + k * .3 + t * .008, .4 + k * .2)).g;
    c += aura * smoothstep(-.025, .02, e) * exp(-max(e, 0.) / (.09 + .08 * ray)) * ray * mix(vec3(.12, .95, .55), vec3(.55, .3, .95), clamp(e * 4.5, 0., 1.)) * (.5 - .18 * k); }
  c = mix(c, lit, m * .5) ; c *= mix(vec3(1), vec3(.42, .4, .55), dark); c += g * (.05 + .42 * m);
  vec2 q = floor(p / 11.), f = p - (q + .5 + .7 * (vec2(hash2(q), hash2(q + 7.)) - .5)) * 11.; float h = hash2(q + 3.);
  float star = step(.86, h) * exp(-dot(f, f) * (1.4 + 3. * hash(h * 91.))) * (.65 + .35 * sin(t * (1. + 3. * h) + h * 40.));
  c += star * smoothstep(.62, .05, y) * (.35 + night) * (1. - m) * vec3(1., .95, .85);
  o = vec4(c, 1);
}`;

// Город: картинка с тремя смыслами. rgb: рисунок; окна лежат отдельной картинкой: r свет, g очередь включения.
export const CITY = { vs: `layout(location=0) in vec2 a; uniform vec4 box; ${CLIP} out vec2 v; void main() { vec2 q = a * .5 + .5; v = q; gl_Position = clip(box.xy + q * box.zw); }`,
  fs: `in vec2 v; out vec4 o; uniform sampler2D pic, win; uniform float on, t, dark; uniform vec3 warm;
  void main() { vec4 c = texture(pic, v), w = texture(win, v); float k = w.a < .02 ? 0. : smoothstep(0., .04, on - w.g / w.a * .96), fl = .85 + .15 * sin(t * 2. + w.g / max(w.a, .01) * 60.);
    o = c; o.rgb *= 1. - .45 * dark; o.rgb = mix(o.rgb, warm * 1.7 * fl, w.a * k * c.a); }` };

// Картинки из атласа. Сетка гнётся в вершинах, поэтому рыбка виляет, журавль машет, медуза дышит.
export const SPRITE = { vs: `layout(location=0) in vec2 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c; layout(location=3) in vec4 e; ${CLIP} out vec2 v; out vec2 v_f; out vec2 v_p;
  void main() {
    vec2 q = a; float mode = c.w, ph = e.x;                       // b: x y размер поворот; c: клетка(x y) отражение вид; e: фаза свет накал кадр
    if (mode == 1.) q.y += .13 * sin(q.x * 3.2 + ph) * (.45 - .55 * q.x);
    else if (mode == 2.) q.y -= (abs(q.x) * .62 * sin(ph) + .1 * sin(ph)) * smoothstep(0., .25, abs(q.x));
    else if (mode == 3.) { float d = smoothstep(-.1, 1., q.y); q.x *= 1. + .1 * sin(ph) * (1. - d); q.x += .12 * sin(q.y * 4. - ph) * d; }
    else q.x += .05 * sin(ph) * (q.y * .5 + .5);
    q.x *= c.z; float s = sin(b.w), k = cos(b.w);
    vec2 cell = c.xy; v = (cell + (a * .5 + .5) * .992 + .004) / 8.; v_f = e.yz; v_p = a;
    gl_Position = clip(b.xy + mat2(k, s, -s, k) * q * b.z);
  }`,
  fs: `in vec2 v; in vec2 v_f; in vec2 v_p; out vec4 o; uniform sampler2D pic;
  void main() { vec4 c = texture(pic, v); float r = length(v_p), l = dot(c.rgb, vec3(.35, .45, .2)); c.rgb *= v_f.x * (.9 + .62 * l * l);
    c.rgb += c.a * v_f.y * c.rgb * vec3(.75, .5, .3) * (.35 + exp(-r * r * 3.)); o = c; }` };

// Мягкие пятна: свет (w = 0), искра с ядром (1), дым (2). Прибавление и обычное наложение уживаются в одной пачке.
export const SOFT = { vs: `layout(location=0) in vec2 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c; layout(location=3) in vec2 e; ${CLIP} out vec2 v; out vec4 v_c; out float v_k; out float v_s;
  void main() { float s = sin(b.w), k = cos(b.w); v = a; v_c = c; v_k = e.x; v_s = e.y; vec2 q = a * b.z * vec2(e.x == 1. ? 1. + e.y : 1., 1.); gl_Position = clip(b.xy + mat2(k, s, -s, k) * q); }`,
  fs: `in vec2 v; in vec4 v_c; in float v_k; in float v_s; out vec4 o; uniform sampler2D noise;
  void main() { float r = dot(v, v); if (r > 1.) discard;
    if (v_k == 2.) { float n = texture(noise, v * .16 + v_s).r; float a = v_c.a * smoothstep(1., .1, r) * smoothstep(.25, .75, n + .28 - r * .35); o = vec4(v_c.rgb * a, a * .55); }
    else { float g = v_k == 1. ? exp(-r * 5.) + 1.4 * exp(-r * 34.) : exp(-r * 4.2) - .015; o = vec4(max(g, 0.) * v_c.rgb * v_c.a, 0); } }` };

// Нити созвездий между фонариками, которые достанут друг друга.
export const LINE = { vs: `layout(location=0) in vec2 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c; ${CLIP} out vec2 v; out vec4 v_c; out float v_l;
  void main() { vec2 d = b.zw - b.xy; float l = length(d); vec2 n = vec2(-d.y, d.x) / max(l, .01); float u = a.x * .5 + .5; v = vec2(u, a.y); v_c = c; v_l = l; gl_Position = clip(b.xy + d * u + n * a.y * 2.4); }`,
  fs: `in vec2 v; in vec4 v_c; in float v_l; out vec4 o; uniform float t; void main() { float a = exp(-v.y * v.y * 7.) * smoothstep(0., .16, v.x) * smoothstep(1., .84, v.x); a *= .7 + .3 * sin(v.x * v_l * .12 - t * 3.); o = vec4(v_c.rgb * a * v_c.a, 0); }` };

// Салют. Один взрыв: ${STARS} звёзд, у каждой лента-след. Полёт считается формулой от возраста, поэтому на телефон ничего не пересылается.
// b: x y радиус возраст; c: зерно вид сколько-висит строка-контура; d, e: два цвета.
export const BOOM = { vs: `${HASH} layout(location=0) in vec2 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c; layout(location=3) in vec3 d; layout(location=4) in vec3 e; ${CLIP}
  uniform sampler2D shape; uniform float px; out vec3 v_c; out vec2 v_s;
  vec2 way(float t, vec3 q, float sp, float kind, float R) {
    float k = kind == 2. ? 2.4 : 5.2, g = kind == 2. ? 13. : 15.;
    return q.xy * R * sp * (1. - exp(-k * t)) * (1. + .16 * q.z) + vec2(0, g * t * t * (kind == 2. ? 1. + t * .4 : 1.));
  }
  void main() {
    float i = float(gl_InstanceID % ${STARS}), seed = c.x, kind = c.y, R = b.z, age = b.w, hold = c.z, h = hash(i + seed * 7.3), h2 = hash(i * 1.7 + seed * 3.1);
    float z = 1. - 2. * (i + .5) / ${STARS}., an = i * 2.399963 + seed * 6.283, r = sqrt(1. - z * z); vec3 q = vec3(r * cos(an), r * sin(an), z);
    float sp = .9 + .2 * h; vec3 col = d;
    if (kind == 1.) { vec2 s = texelFetch(shape, ivec2(int(i), int(c.w)), 0).xy; if (i < ${STARS - 14}.) { q = vec3(s, 0); sp = 1. + .03 * h; } else { sp = .45 * h; col = e; } }
    else if (kind == 3.) { sp = mod(i, 6.) < 1. ? 1.1 : .5 * h; }
    else if (mod(i, 4.) < 1.) { sp *= .48; col = e; }
    float end = hold * (.8 + .5 * h2), life = smoothstep(0., .03, age) * (1. - smoothstep(end * .7, end + .22, age));
    bool head = a.x > 90.; float dt = kind == 2. ? .06 : .028, j = head ? 0. : a.x, t = max(0., age - j * dt), t2 = max(0., age - (j + 1.) * dt - .002);
    vec2 p = way(t, q, sp, kind, R); vec3 hot = mix(vec3(1.5, 1.35, 1.1), col * 1.25, smoothstep(.0, .13, age));
    float tw = age > end * .4 ? .35 + 1.1 * step(.45, hash(floor(age * 24.) + i * 3.7 + seed)) : 1.;
    if (head) {
      vec2 k = vec2(mod(a.x, 2.) * 2. - 1., a.y); float w = life > 0. ? (1.5 + 1.3 * h2) * (1. + R / 150.) * (1. - .35 * smoothstep(end * .3, end, age)) + px : 0.;
      v_c = mix(hot, vec3(1.35, 1.2, .95), .3) * life * tw * 1.15; v_s = k; gl_Position = clip(b.xy + p + k * w);
    } else {
      vec2 p2 = way(t2, q, sp, kind, R), dir = p - p2; float l = length(dir); dir = l > .001 ? dir / l : normalize(q.xy + .001);
      float u = j / ${TAIL - 1}., w = life > 0. ? mix(1.15, .3, u) * (1. + R / 160.) + px * .5 : 0.;
      v_c = mix(hot, col * .8, smoothstep(0., .35, u)) * life * pow(1. - u, 1.25) * .62; v_s = vec2(0, a.y); gl_Position = clip(b.xy + p + vec2(-dir.y, dir.x) * a.y * w);
    }
  }`,
  fs: `in vec3 v_c; in vec2 v_s; out vec4 o; void main() { o = vec4(v_c * exp(-dot(v_s, v_s) * 3.2), 0); }` };

// Свечение: сначала яркое, потом лесенка уменьшений и увеличений.
export const BRIGHT = `in vec2 v; out vec4 o; uniform sampler2D pic; uniform vec2 px; void main() { vec2 u = vec2(v.x, 1. - v.y); vec3 c = vec3(0);
  for (int i = 0; i < 4; i++) { vec3 s = texture(pic, u + px * (vec2(i & 1, i >> 1) * 2. - 1.)).rgb; c += s * smoothstep(1.02, 1.7, max(s.r, max(s.g, s.b))); } o = vec4(min(c * .25, vec3(6)), 1); }`;
export const DOWN = `in vec2 v; out vec4 o; uniform sampler2D pic; uniform vec2 px; void main() { vec2 u = vec2(v.x, 1. - v.y); vec3 c = texture(pic, u).rgb * 4.;
  c += texture(pic, u + px).rgb + texture(pic, u - px).rgb + texture(pic, u + vec2(px.x, -px.y)).rgb + texture(pic, u - vec2(px.x, -px.y)).rgb; o = vec4(c / 8., 1); }`;
export const UP = `in vec2 v; out vec4 o; uniform sampler2D pic, add; uniform vec2 px; uniform float k; void main() { vec2 u = vec2(v.x, 1. - v.y); vec3 c = vec3(0);
  c += texture(pic, u + vec2(-px.x * 2., 0)).rgb + texture(pic, u + vec2(px.x * 2., 0)).rgb + texture(pic, u + vec2(0, -px.y * 2.)).rgb + texture(pic, u + vec2(0, px.y * 2.)).rgb;
  c += 2. * (texture(pic, u + px).rgb + texture(pic, u - px).rgb + texture(pic, u + vec2(px.x, -px.y)).rgb + texture(pic, u - vec2(px.x, -px.y)).rgb); o = vec4(c / 12. * k + texture(add, u).rgb, 1); }`;

// Последний кадр: небо как есть, ниже берега вода с отражением.
export const FINAL = `${HASH} in vec2 v; out vec4 o; uniform sampler2D scene, bloom, noise; uniform vec2 u_view; uniform float shore, t, k, dim; uniform vec3 deep, tint;
  vec3 look(vec2 p) { vec2 u = vec2(p.x / u_view.x, 1. - clamp(p.y / shore, 0., 1.)); return texture(scene, u).rgb + texture(bloom, u).rgb * k; }
  void main() {
    vec2 p = v * u_view; vec3 c;
    if (p.y < shore) c = look(p);
    else {
      float d = (p.y - shore) / (u_view.y - shore), z = 1. / (d + .07);
      vec2 q = vec2((p.x - u_view.x * .5) * z * .0021, z * .62);
      float a = texture(noise, q + vec2(t * .012, t * .05)).r - .5, b = texture(noise, q * 2.3 + vec2(-t * .02, t * .07)).g - .5, w = a + b * .7;
      float far = (p.y - shore) * (shore / (u_view.y - shore)) * .94;
      vec2 r = vec2(p.x + w * (5. + 66. * d), shore - 1. - far - w * (8. + 90. * d));
      vec3 m = look(r) * .5 + look(r + vec2(0, 9. + 20. * d)) * .3 + look(r - vec2(0, 9. + 20. * d)) * .2;
      float gl = smoothstep(.13, .3, w) * (.25 + d);
      c = m * mix(vec3(.86, .84, .92), tint, sqrt(d)) + deep * (.12 + .5 * d) + m * gl * .55;
      c *= 1. - .18 * exp(-abs(p.y - shore) * .5);
    }
    c *= dim; vec2 e = v - .5; c *= 1. - .32 * dot(e, e);
    float m = max(c.r, max(c.g, c.b)); if (m > .8) { float n = .8 + .2 * (1. - exp((.8 - m) * 1.6)); c = mix(c * n / m, vec3(n), .75 * smoothstep(1.2, 5., m)); }
    o = vec4(c + (hash2(p + fract(t)) - .5) / 160., 1);
  }`;

// Огонёк спички: язык пламени из шума.
export const FLAME = { vs: `layout(location=0) in vec2 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c; ${CLIP} out vec2 v; out vec4 v_c; void main() { float s = sin(b.w), k = cos(b.w); v = a; v_c = c; gl_Position = clip(b.xy + mat2(k, s, -s, k) * vec2(a.x * .62, a.y - .72) * b.z); }`,
  fs: `in vec2 v; in vec4 v_c; out vec4 o; uniform sampler2D noise; uniform float t;
  void main() { float y = .5 - v.y * .5, n = texture(noise, vec2(v.x * .12 + v_c.x, y * .22 - t * .42)).r - .5, n2 = texture(noise, vec2(v.x * .3, y * .5 - t * .8 + v_c.x)).g - .5;
    float x = v.x + (n * 1.5 + n2 * .5) * y * y, w = .62 * sqrt(max(0., y + .02)) * pow(max(0., 1. - y), .62) * 1.5; float d = 1. - abs(x) / max(w, .001); d *= smoothstep(0., .08, y);
    vec3 c = mix(vec3(1.25, .3, .05), vec3(1.6, .85, .2), smoothstep(.05, .45, d)); c = mix(c, vec3(1.9, 1.7, 1.2), smoothstep(.4, .9, d) * smoothstep(1., .25, y)); c = mix(c, vec3(.25, .45, 1.5), smoothstep(.2, .0, y) * .7);
    o = vec4(c * smoothstep(0., .3, d) * v_c.a, 0); }` };

// Предметы на мостках: кусок картинки, повёрнутый вокруг своей точки.
export const PROP = { vs: `layout(location=0) in vec2 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c; layout(location=3) in vec4 e; ${CLIP} out vec2 v; out float v_a;
  void main() { vec2 q = a * .5 + .5; float s = sin(c.x), k = cos(c.x); v = e.xy + q * e.zw; v_a = c.w; gl_Position = clip(b.xy + mat2(k, s, -s, k) * ((q - c.yz) * b.zw)); }`,
  fs: `in vec2 v; in float v_a; out vec4 o; uniform sampler2D pic; void main() { o = texture(pic, v) * v_a; }` };
