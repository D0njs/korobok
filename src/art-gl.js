// Мелкие помощники WebGL2: программы, пачки экземпляров, буферы кадра, плитка шума.
// list: { имя: [вершинный, пиксельный] }. Отдаём видеокарте всё сразу: она собирает программы разом, а экран не ждёт.
export function programs(gl, list) {
  const P = {}; gl.getExtension('KHR_parallel_shader_compile');   // включить до сборки: иначе вопрос о готовности сам её ждёт
  for (const k in list) {
    const p = gl.createProgram(), sh = list[k].map((src, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; });
    gl.linkProgram(p); P[k] = { p, sh, u: {} };
  }
  return P;
}
// Собрались ли программы. wait: дождаться, даже если экран замрёт.
export function linked(gl, P, wait) {
  const ext = !wait && gl.getExtension('KHR_parallel_shader_compile');
  if (ext) for (const k in P) if (!gl.getProgramParameter(P[k].p, ext.COMPLETION_STATUS_KHR)) return false;
  for (const k in P) {
    const { p, sh, u } = P[k];
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(k + ': ' + sh.map(s => gl.getShaderInfoLog(s) || '').join('') + gl.getProgramInfoLog(p));
    for (let i = (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0) - 1; i >= 0; i--) { const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
  }
  return true;
}

// Пачка прямоугольников: данные пишутся в data с места n * stride, рисуются одним вызовом.
export class Batch {
  constructor(gl, quad, vec4s, cap) {
    this.gl = gl; this.stride = vec4s * 4; this.cap = cap; this.n = 0;
    this.data = new Float32Array(cap * this.stride);
    this.vao = gl.createVertexArray(); this.buf = gl.createBuffer();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < vec4s; i++) {
      gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, vec4s * 16, i * 16); gl.vertexAttribDivisor(i + 1, 1);
    }
    gl.bindVertexArray(null);
  }
  // Место под новый экземпляр или -1, если пачка полна.
  next() { return this.n < this.cap ? this.n++ * this.stride : -1; }
  draw() {
    if (!this.n) return;
    const gl = this.gl;
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * this.stride);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
  }
}

// Лента треугольников: a0 (x, y, поперёк, мягкость), a1 (rgba)
export class Strip {
  constructor(gl, cap) {
    this.gl = gl; this.cap = cap; this.n = 0; this.data = new Float32Array(cap * 8);
    this.vao = gl.createVertexArray(); this.buf = gl.createBuffer();
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); }
    gl.bindVertexArray(null);
  }
  vert(x, y, side, soft, r, g, b, a) {
    if (this.n >= this.cap) return;
    const d = this.data; let o = this.n++ * 8;
    d[o++] = x; d[o++] = y; d[o++] = side; d[o++] = soft; d[o++] = r; d[o++] = g; d[o++] = b; d[o] = a;
  }
  // Разрыв ленты: повтор последней точки и первой точки новой ленты (вырожденные треугольники).
  cut() { if (this.n > 0 && this.n < this.cap) { const o = (this.n - 1) * 8; this.data.copyWithin(this.n++ * 8, o, o + 8); } }
  draw() {
    if (this.n < 3) return;
    const gl = this.gl;
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * 8);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.n);
  }
}

export function texture(gl, { w, h, src = null, data = null, ifmt = gl.RGBA8, type = gl.UNSIGNED_BYTE, wrap = gl.CLAMP_TO_EDGE, mip = false, premul = false }) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul);
  if (src) gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, gl.RGBA, type, src);
  else gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, gl.RGBA, type, data);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return t;
}

export function target(gl, w, h, half) {
  const t = texture(gl, { w, h, ifmt: half ? gl.RGBA16F : gl.RGBA8, type: half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE });
  const f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { t, f, w, h, ok, free() { gl.deleteTexture(t); gl.deleteFramebuffer(f); } };
}

// Плитка 256×256: R и B два плавных шума, G ровное зерно без сгустков (для распыла), A белый шум.
export function noiseTile() {
  const N = 256, M = N * N, out = new Uint8Array(M * 4);
  let s = 12345;
  const rnd = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0, (s >>> 8) / 16777216);
  const level = (v, ch) => {                     // выравнивание: каждое значение встречается одинаково часто
    let lo = 1e9, hi = -1e9; for (let i = 0; i < M; i++) { if (v[i] < lo) lo = v[i]; if (v[i] > hi) hi = v[i]; }
    const B = 4096, hist = new Uint32Array(B + 1), k = (B - 1) / (hi - lo || 1);
    for (let i = 0; i < M; i++) hist[((v[i] - lo) * k | 0) + 1]++;
    for (let i = 0; i < B; i++) hist[i + 1] += hist[i];
    for (let i = 0; i < M; i++) out[i * 4 + ch] = hist[(v[i] - lo) * k | 0] / M * 255;
  };
  const smooth = ch => {
    const v = new Float32Array(M);
    for (let o = 0; o < 5; o++) {
      const c = 4 << o, g = new Float32Array(c * c), amp = 1 / (1 << o), st = N / c;
      for (let i = 0; i < c * c; i++) g[i] = rnd();
      for (let y = 0; y < N; y++) {
        const fy = y / st, iy = fy | 0; let ty = fy - iy; ty = ty * ty * (3 - 2 * ty);
        const r0 = iy * c, r1 = ((iy + 1) % c) * c;
        for (let x = 0; x < N; x++) {
          const fx = x / st, ix = fx | 0, jx = (ix + 1) % c; let tx = fx - ix; tx = tx * tx * (3 - 2 * tx);
          v[y * N + x] += amp * ((g[r0 + ix] * (1 - tx) + g[r0 + jx] * tx) * (1 - ty) + (g[r1 + ix] * (1 - tx) + g[r1 + jx] * tx) * ty);
        }
      }
    }
    level(v, ch);
  };
  smooth(0); smooth(2);
  const w = new Float32Array(M), b = new Float32Array(M);
  for (let i = 0; i < M; i++) { w[i] = rnd(); out[i * 4 + 3] = w[i] * 255; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let q = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) q += w[((y + j) & 255) * N + ((x + i) & 255)];
    b[y * N + x] = w[y * N + x] - q / 25;
  }
  level(b, 1);
  return { data: out, size: N };
}
