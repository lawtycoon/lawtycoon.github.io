// Brush, ink and wet paper: a small WebGL2 simulation. Water creeps through the fibres,
// carries pigment with it, and leaves the pigment behind as it dries.
const Ink = (() => {
  const VS = `#version 300 es
  in vec2 q; out vec2 uv; void main(){ uv=q*.5+.5; gl_Position=vec4(q,0,1); }`;
  const STEP = `#version 300 es
  precision highp float; precision highp sampler2D; in vec2 uv; uniform sampler2D W,D,P; uniform vec2 px; uniform float evap;
  layout(location=0) out vec4 oW; layout(location=1) out vec4 oD;
  float perm(vec2 u){ float g=texture(P,u/px/1024.).g; return clamp(.12+1.5*(g-.25),.05,1.); }
  void main(){
    vec4 c=texture(W,uv); float pc=perm(uv); vec4 s=c; float dry=0.;
    vec2 d[4]; d[0]=vec2(1,0); d[1]=vec2(-1,0); d[2]=vec2(0,1); d[3]=vec2(0,-1);
    vec3 cc=c.a>1e-4?c.rgb/c.a:vec3(0);
    for(int i=0;i<4;i++){
      vec2 u=uv+d[i]*px; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) continue;
      vec4 n=texture(W,u); float k=.5*(pc+perm(u));
      vec3 cn=n.a>1e-4?n.rgb/n.a:vec3(0);
      float na=min(n.a,1.),ca=min(c.a,1.); float f=.10*k*(na*na-ca*ca);
      s.a+=f; s.rgb+=f>0.?f*cn:f*cc;
      s.rgb+=.05*min(na,ca)*(cn-cc);
      if(n.a<.012) dry+=.25;
    }
    s=max(s,vec4(0));
    float e=evap*(1.+5.*dry); s.a=max(0.,s.a-e*step(1e-5,s.a));
    float r=.0016+.05*(1.-smoothstep(.01,.20,s.a)); if(s.a<.004) r=1.;
    vec3 dep=s.rgb*r; oW=vec4(s.rgb-dep,s.a); vec4 o=texture(D,uv); oD=vec4(o.rgb+dep,1);
  }`;
  const DABV = `#version 300 es
  in vec2 q; in vec4 a; in vec4 b; uniform highp vec2 size; out vec2 l; out vec2 pos; flat out vec4 vb; flat out float R;
  void main(){ R=a.z; vec2 p=a.xy+q*(a.z*1.25+2.); pos=p; l=p-a.xy; vb=b; gl_Position=vec4(p/size*2.-1.,0,1); }`;
  const DABF = `#version 300 es
  precision highp float; precision highp sampler2D; in vec2 l; in vec2 pos; flat in vec4 vb; flat in float R; uniform vec3 col; uniform float water,firm,um; uniform vec2 size; uniform sampler2D P,M; out vec4 o;
  float h(float n){ return fract(sin(n*127.1)*43758.5453); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float a=h(i.x+i.y*57.),b=h(i.x+1.+i.y*57.),c=h(i.x+i.y*57.+57.),d=h(i.x+i.y*57.+58.); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
  void main(){
    vec2 dir=vb.xy; float dry=vb.z, s=vb.w;
    float al=dot(l,dir), pe=dot(l,vec2(-dir.y,dir.x));
    vec2 k=vec2(.8192,.5736); vec2 r=vec2(dot(l,k),dot(l,vec2(-k.y,k.x))); r.x/=mix(1.,.80,firm); r.y/=mix(1.,1.12,firm);
    vec3 pap=texture(P,pos/1024.).rgb;
    float wob=(n2(vec2(pe/R*3.+9.,(s+al)/R*.7))-.5)*.09+(pap.b-.5)*1.2/R+(n2(vec2(pe/R*9.+4.,2.5))-.35)*(.16+.55*dry)*smoothstep(.25,.95,abs(al)/R); // the ends show the hairs
    float d=length(r)/R+wob; float edge=1.-smoothstep(1.-1.6/R,1.+.6/R,d); if(um>.5) { float slip=n2(vec2(pe/R*7.+3.,(s+al)/R*.45)); edge*=smoothstep(.20,.62,texture(M,pos/size).r+(slip-.45)*.42+(pap.b-.5)*.4)*smoothstep(.08,.24,texture(M,pos/size).r); } if(edge<=0.) discard;
    float br=n2(vec2(pe/R*11.+31.,(s+al)/R*.16)); float br2=n2(vec2(pe/R*26.+7.,(s+al)/R*.3));
    float m=.56*br+.30*br2+.31*pap.b;
    float keep=smoothstep(dry-.07,dry+.07,m+.1*(1.-abs(pe)/R)); if(keep<.03) discard;
    float tone=mix(1.,.72+.5*br,.35+.5*dry);
    o=vec4(col*edge*keep*tone,1.)*vec4(1,1,1,0)+vec4(0,0,0,water*edge*keep*(1.-.55*dry));
  }`;
  const SHOW = `#version 300 es
  precision highp float; precision highp sampler2D; in vec2 uv; uniform sampler2D W,D,P; uniform vec2 size; uniform vec3 tone; uniform float bare; out vec4 o;
  void main(){
    vec2 u=vec2(uv.x,1.-uv.y); vec2 p=u*size; vec3 pap=texture(P,p/1024.).rgb;
    float e=min(min(p.x,size.x-p.x),min(p.y,size.y-p.y)); float al=smoothstep(.2,1.8,e-(pap.g-.3)*4.);
    vec3 paper=tone*(1.+(pap.r-.5)*.15);
    vec4 w=texture(W,u); vec3 a=w.rgb*1.05+texture(D,u).rgb;
    a*=1.+(pap.b-.5)*.22; a=3.3*(1.-exp(-a/3.3));
    vec3 c=paper*exp(-a)*(1.-.05*smoothstep(0.,.5,w.a)*(1.-bare)); o=vec4(c*al,al);
  }`;
  // the pigment on the sheet, wet and dry together, as plain bytes and back
  const PACK = `#version 300 es
  precision highp float; precision highp sampler2D; in vec2 uv; uniform sampler2D W,D; out vec4 o;
  void main(){ o=vec4(sqrt(clamp((texture(W,uv).rgb+texture(D,uv).rgb)/6.,0.,1.)),1.); }`;
  const UNPACK = `#version 300 es
  precision highp float; precision highp sampler2D; in vec2 uv; uniform sampler2D D; layout(location=0) out vec4 oW; layout(location=1) out vec4 oD;
  void main(){ vec3 c=texture(D,uv).rgb; oW=vec4(0); oD=vec4(c*c*6.,1.); }`;
  // Touches are gathered on a sheet of their own and laid over the wet layer in one plain pass. Some phone chips
  // tear a surface that is blended into, copied and drawn in pairs by turns, so each surface here has one use only.
  const LAY = `#version 300 es
  precision highp float; precision highp sampler2D; in vec2 uv; uniform sampler2D W,D,T; uniform float k; layout(location=0) out vec4 oW; layout(location=1) out vec4 oD;
  void main(){ oW=texture(W,uv); if(k>.5) oW=max(oW,texture(T,uv)); oD=texture(D,uv); }`;
  function make(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
    gl.getExtension('OES_texture_float_linear');
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    const step = prog(VS, STEP), dab = prog(DABV, DABF), show = prog(VS, SHOW), packer = prog(VS, PACK), unpacker = prog(VS, UNPACK), layer = prog(VS, LAY);
    const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const vq = gl.createVertexArray(); gl.bindVertexArray(vq); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const vd = gl.createVertexArray(); gl.bindVertexArray(vd); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib);
    ['a', 'b'].forEach((n, i) => { const L = gl.getAttribLocation(dab.p, n); gl.enableVertexAttribArray(L); gl.vertexAttribPointer(L, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(L, 1); });
    const paper = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, paper); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]));
    let w = 0, h = 0, A, B, hist = [], pool = [], box = null, live = 0, tone = [.965, .945, .895], dabs = [], mask = null, T = null;
    const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    const fbo = (...t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0)); gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; };
    const surf = () => { const W = tex(), D = tex(); return { W, D, f: fbo(W, D) }; };
    const kill = s => { if (!s) return; gl.deleteTexture(s.W); gl.deleteTexture(s.D); gl.deleteFramebuffer(s.f); };
    const wipe = s => { gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
    const bind = (u, t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); };
    const over = (a, b, k) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, w, h); gl.useProgram(layer.p); gl.bindVertexArray(vq); bind(layer.u.W, a.W, 0); bind(layer.u.D, a.D, 1); bind(layer.u.T, k ? T.t : paper, 2); gl.uniform1f(layer.u.k, k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    const copy = (a, b) => { gl.disable(gl.SCISSOR_TEST); over(a, b, 0); };
    const area = () => { const f = v => Math.floor(v / 64) * 64, x0 = Math.max(0, f(box[0])), y0 = Math.max(0, f(box[1])), x1 = Math.min(w, f(box[2]) + 64), y1 = Math.min(h, f(box[3]) + 64); gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)); }; // whole tiles only
    const E = {
      get w() { return w; }, get h() { return h; }, get wet() { return live > 0; }, get canUndo() { return hist.length > 0; },
      setPaper(img) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, paper); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); E.render(); },
      // easy lettering: ink only takes where this picture is white
      setMask(c) { if (!c) { if (mask) gl.deleteTexture(mask); mask = null; return; } mask ||= gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mask); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); },
      size(asp, t) {
        if (t) tone = t; let nw = Math.sqrt(720000 * asp), nh = nw / asp; const m = Math.max(nw, nh); if (m > 1400) { nw *= 1400 / m; nh *= 1400 / m; } nw = Math.round(nw); nh = Math.round(nh);
        if (nw !== w || nh !== h) { [A, B, ...hist, ...pool].forEach(kill); hist = []; pool = []; w = nw; h = nh; A = surf(); B = surf(); if (T) { gl.deleteTexture(T.t); gl.deleteFramebuffer(T.f); } const t = tex(); T = { t, f: fbo(t) }; canvas.width = Math.round(w * 1.4); canvas.height = Math.round(h * 1.4); }
        E.clear();
      },
      clear() { pool.push(...hist); hist = []; wipe(A); wipe(B); box = null; live = 0; dabs = []; E.render(); },
      snap() { const s = pool.pop() || (hist.length >= 6 ? hist.shift() : surf()); copy(A, s); hist.push(s); },
      undo() { const s = hist.pop(); if (!s) return; copy(s, A); copy(s, B); pool.push(s); live = 500; box = [0, 0, w, h]; E.render(); },
      pack() { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); const f = fbo(t), px = new Uint8Array(w * h * 4); gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, w, h); gl.useProgram(packer.p); gl.bindVertexArray(vq); bind(packer.u.W, A.W, 0); bind(packer.u.D, A.D, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.deleteFramebuffer(f); gl.deleteTexture(t); return px; },
      unpack(px, W, H) { if (W !== w || H !== h || px.length !== w * h * 4) return false; const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.viewport(0, 0, w, h); gl.useProgram(unpacker.p); gl.bindVertexArray(vq); bind(unpacker.u.D, t, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.deleteTexture(t); copy(A, B); E.render(); return true; },
      // one touch of the brush: position, radius, heading, dryness 0..1, distance travelled
      dab(x, y, r, dx, dy, dry, s) { dabs.push(x, y, Math.max(r, .7), dx, dy, dry, s); },
      flush(col, water, firm) {
        if (!dabs.length) return; const n = dabs.length / 7, f = new Float32Array(n * 8); if (!box) box = [w, h, 0, 0];
        for (let i = 0; i < n; i++) { const o = i * 7, p = i * 8; f[p] = dabs[o]; f[p + 1] = dabs[o + 1]; f[p + 2] = dabs[o + 2]; f[p + 4] = dabs[o + 3]; f[p + 5] = dabs[o + 4]; f[p + 6] = dabs[o + 5]; f[p + 7] = dabs[o + 6]; const m = dabs[o + 2] + 90; box[0] = Math.min(box[0], f[p] - m); box[1] = Math.min(box[1], f[p + 1] - m); box[2] = Math.max(box[2], f[p] + m); box[3] = Math.max(box[3], f[p + 1] + m); }
        dabs = []; gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(dab.p); bind(dab.u.P, paper, 0); bind(dab.u.M, mask || paper, 1); gl.uniform1f(dab.u.um, mask ? 1 : 0);
        gl.uniform2f(dab.u.size, w, h); gl.uniform3fv(dab.u.col, col); gl.uniform1f(dab.u.water, water); gl.uniform1f(dab.u.firm, firm);
        gl.bindVertexArray(vd); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, f, gl.DYNAMIC_DRAW);
        gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD);
        area(); over(A, B, 1); [A, B] = [B, A]; gl.disable(gl.SCISSOR_TEST);
        live = 2600;
      },
      step(n) {
        if (live <= 0) return false; gl.viewport(0, 0, w, h); gl.useProgram(step.p); gl.bindVertexArray(vq); bind(step.u.P, paper, 2); gl.uniform2f(step.u.px, 1 / w, 1 / h); gl.uniform1f(step.u.evap, .00030);
        area();
        for (let i = 0; i < n; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); bind(step.u.W, A.W, 0); bind(step.u.D, A.D, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); [A, B] = [B, A]; }
        gl.disable(gl.SCISSOR_TEST); live -= n; if (live <= 0) { copy(A, B); box = null; } return true;
      },
      render() {
        if (!w) return; gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(show.p); gl.bindVertexArray(vq);
        bind(show.u.W, A.W, 0); bind(show.u.D, A.D, 1); bind(show.u.P, paper, 2); gl.uniform2f(show.u.size, w, h); gl.uniform3fv(show.u.tone, tone); gl.uniform1f(show.u.bare, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    };
    return E;
  }
  const absorb = (rgb, k) => rgb.map(c => -Math.log(c) * k);
  return { make, absorb };
})();
