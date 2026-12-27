// Короткая обвязка WebGL2: программа, текстура, холст-цель, пачка одинаковых фигур.
export function start(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  gl.half = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  gl.disable(gl.DEPTH_TEST); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  return gl;
}

export function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\nprecision highp float;\nprecision highp sampler2D;\n' + src); gl.compileShader(s); gl.attachShader(p, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => i + 4 + ' ' + l).join('\n'));
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; }
  // Одна функция на все uniform: число, вектор или номер текстуры.
  return (vals = {}) => {
    gl.useProgram(p); let unit = 0;
    for (const k in vals) {
      if (!u[k]) continue;
      const [loc, type] = u[k], v = vals[k];
      if (type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(loc, unit++); }
      else if (type === gl.FLOAT) gl.uniform1f(loc, v);
      else if (type === gl.FLOAT_VEC2) gl.uniform2fv(loc, v);
      else if (type === gl.FLOAT_VEC3) gl.uniform3fv(loc, v);
      else gl.uniform4fv(loc, v);
    }
  };
}

// Картинка с холста 2D или готовые числа.
export function texture(gl, src, { mip = false, repeat = false, w, h, format } = {}) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  if (format) gl.texImage2D(gl.TEXTURE_2D, 0, gl[format[0]], w, h, 0, gl[format[1]], gl[format[2]], src);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  const near = format && format[2] === 'FLOAT';
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR);
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  return t;
}

export function target(gl, w, h) {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  const tex = texture(gl, null, { w, h, format: gl.half ? ['RGBA16F', 'RGBA', 'HALF_FLOAT'] : ['RGBA8', 'RGBA', 'UNSIGNED_BYTE'] }), fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fb, w, h, free() { gl.deleteTexture(tex); gl.deleteFramebuffer(fb); } };
}
export function into(gl, t, w, h) { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, 0, t ? t.w : w, t ? t.h : h); }

// Много одинаковых фигур за один вызов. mesh: вершины фигуры (по 2 числа), size: числа на одну фигуру, every: сколько копий делят одни числа.
export function batch(gl, mesh, attrs, max, every = 1, strip = true) {
  const vao = gl.createVertexArray(), size = attrs.reduce((a, b) => a + b, 0), data = new Float32Array(max * size), buf = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  attrs.reduce((off, n, i) => { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, size * 4, off * 4); gl.vertexAttribDivisor(i + 1, every); return off + n; }, 0);
  gl.bindVertexArray(null);
  let n = 0;
  return {
    add(...v) { if (n < max) { data.set(v, n * size); n++; } },
    draw() {
      if (!n) return;
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * size);
      gl.drawArraysInstanced(strip ? gl.TRIANGLE_STRIP : gl.TRIANGLES, 0, mesh.length / 2, n * every); gl.bindVertexArray(null); n = 0;
    },
    get n() { return n; },
  };
}
