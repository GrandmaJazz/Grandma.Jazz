// Continuous, single-source sampling between baked studio photographs.
// Nothing is cross-faded: preserve the branded grain and rim as the tube turns.
const vertex = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = vec2((position.x + 1.0) * 0.5, (1.0 - position.y) * 0.5);
  gl_Position = vec4(position, 0.0, 1.0);
}`;
const fragment = `
precision highp float;
varying vec2 uv;
uniform sampler2D atlas;
uniform vec2 atlasSize, tile;
uniform vec2 progress, offset;
const float PI = 3.14159265;
const vec2 frame = vec2(128.0, 586.0);
vec3 sampleFrame(vec2 p) {
  return texture2D(atlas, (tile + clamp(p, vec2(0.5), frame - 0.5)) / atlasSize).rgb;
}
void main() {
  vec2 px = uv * frame;
  float now = progress.x, source = progress.y;
  float nowBody = 153.0 + 87.0 * (1.0 - now) + offset.y;
  float oldBody = 153.0 + 87.0 * (1.0 - source);
  float bodyTurn = radians(-104.0) * (smoothstep(0.0, .985, now) - smoothstep(0.0, .985, source));
  float capTurn = radians(154.0) * (smoothstep(0.0, .965, now) - smoothstep(0.0, .965, source));
  // Follow the exposed gap until near closure. In the contact zone the
  // exact pre-rendered seam takes over so neither lip crosses the other.
  float nearContact = smoothstep(.963, .998, now);
  float line = (164.0 + max(166.0, nowBody - 13.0)) * .5;
  bool body = px.y > line;
  float move = (body ? nowBody - oldBody : offset.x) * (1.0 - nearContact);
  float x = clamp((px.x - 64.0) / 60.0, -.999, .999);
  float angle = asin(x);
  float rim = 1.0 - smoothstep(body ? nowBody - 2.0 : 19.0, body ? nowBody + 19.0 : 40.0, px.y);
  float wall = (1.0 - rim) * (1.0 - smoothstep(.88, .995, abs(x))) * (1.0 - nearContact);
  float shift = (body ? bodyTurn : capTurn) * wall;
  float shifted = clamp(angle + shift, -.5 * PI, .5 * PI);
  vec2 at = vec2(px.x + 60.0 * (sin(shifted) - sin(angle)),
    px.y - move + 13.0 * (cos(shifted) - cos(angle)));
  gl_FragColor = vec4(sampleFrame(at), 1.0);
}`;

export function createBambooWarp(canvas: HTMLCanvasElement, sheets: HTMLImageElement[]) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl) return;
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const shaders: WebGLShader[] = [];
  const textures: WebGLTexture[] = [];
  function dispose() {
    if (!gl) return;
    for (const t of textures) gl.deleteTexture(t);
    for (const s of shaders) gl.deleteShader(s);
    if (buffer) gl.deleteBuffer(buffer);
    if (program) gl.deleteProgram(program);
  }
  if (!program || !buffer) { dispose(); return; }
  for (const [kind, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind);
    if (!shader) { dispose(); return; }
    shaders.push(shader);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { dispose(); return; }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { dispose(); return; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniforms = ['atlasSize','tile','progress','offset'].map(key=>gl.getUniformLocation(program,key));
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  for (const sheet of sheets) {
    const t = gl.createTexture();
    if (!t) { dispose(); return; }
    textures.push(t);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
  }
  if (gl.getError() !== gl.NO_ERROR) { dispose(); return; }
  gl.viewport(0, 0, canvas.width, canvas.height);
  return {
    dispose,
    draw: (p: number, index: number, capOffset: number, tubeOffset: number) => {
      const sheet = Math.floor(index / 16), slot = index % 16;
      gl.bindTexture(gl.TEXTURE_2D, textures[sheet]);
      gl.uniform2f(uniforms[0], sheets[sheet].naturalWidth, sheets[sheet].naturalHeight);
      gl.uniform2f(uniforms[1], slot % 4 * 128, Math.floor(slot / 4) * 586);
      gl.uniform2f(uniforms[2], p, index / 87);
      gl.uniform2f(uniforms[3], capOffset, tubeOffset);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
