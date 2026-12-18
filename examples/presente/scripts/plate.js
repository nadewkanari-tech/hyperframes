// Painted plates with depth: one WebGL canvas draws the shot(s) live at film time t.
// Each plate is a painting plus its depth map; the camera zooms, pans and slides sideways,
// and near things slide further than far things, so the painting moves like a set.
// Fog drifts through the far depths, the lantern breathes, lightning and knocks hit the exposure and the frame.
(function () {
  const VS = "attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}";
  const FS = `precision highp float;varying vec2 v;
uniform sampler2D uImg,uDep,uAlt;uniform float uMix,uZoom,uFocus,uExp,uFog,uT,uWarm,uAlpha,uSat,uTexA;
uniform vec2 uPan,uPar,uScale,uShake;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
void main(){
 vec2 base=vec2(.5)+(vec2(v.x,1.-v.y)-.5)*uScale/uZoom+uPan+uShake;
 float d=texture2D(uDep,base).r;
 vec2 p=base+(d-uFocus)*uPar; d=texture2D(uDep,p).r; p=base+(d-uFocus)*uPar;
 p=clamp(p,vec2(.002),vec2(.998));
 vec4 c4=texture2D(uImg,p);vec3 c=mix(c4.rgb,texture2D(uAlt,p).rgb,uMix);
 vec2 q=vec2(v.x,1.-v.y);
 float f=fbm(q*vec2(2.2,3.6)+vec2(uT*.035,uT*.008))*fbm(q*vec2(1.1,1.7)-vec2(uT*.018,-uT*.004));
 float fa=uFog*smoothstep(.05,.55,f)*(1.-d*.75);
 c=mix(c,vec3(.56,.6,.63),clamp(fa,0.,1.));
 float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,uSat);
 c*=uExp;c=mix(c,c*vec3(1.1,.97,.82),uWarm);
 gl_FragColor=vec4(c,uAlpha*mix(1.,c4.a,uTexA));}`;

  window.makePlates = function (canvas, imgs, opts = {}) {
    const gl = canvas.getContext("webgl", {
      preserveDrawingBuffer: true,
      premultipliedAlpha: false,
      alpha: !!opts.alpha,
    });
    const sh = (t, s) => {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      return o;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    gl.useProgram(pr);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const al = gl.getAttribLocation(pr, "a");
    gl.enableVertexAttribArray(al);
    gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    [
      "uImg",
      "uDep",
      "uAlt",
      "uMix",
      "uZoom",
      "uFocus",
      "uExp",
      "uFog",
      "uT",
      "uWarm",
      "uAlpha",
      "uSat",
      "uPan",
      "uPar",
      "uScale",
      "uShake",
      "uTexA",
    ].forEach((k) => (U[k] = gl.getUniformLocation(pr, k)));
    gl.uniform1i(U.uImg, 0);
    gl.uniform1i(U.uDep, 1);
    gl.uniform1i(U.uAlt, 2);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const tex = {};
    const get = (id) => {
      if (tex[id]) return tex[id];
      const im = imgs[id];
      if (!im || !im.complete || !im.naturalWidth) return null;
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) =>
        gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE),
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return (tex[id] = t);
    };
    const sa = canvas.width / canvas.height;
    return {
      clear() {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, opts.alpha ? 0 : 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
      },
      // s: {img, alt, mix, zoom, pan:[x,y], par:[x,y], focus, exp, fog, warm, sat, alpha, shake:[x,y], t}
      draw(s) {
        const ti = get(s.img),
          td = get(s.dep || s.img + "_d"),
          ta = get(s.alt || s.img);
        if (!ti || !td || !ta) return false;
        const im = imgs[s.img],
          ia = im.naturalWidth / im.naturalHeight;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, ti);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, td);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, ta);
        gl.uniform2f(U.uScale, sa < ia ? sa / ia : 1, sa < ia ? 1 : ia / sa);
        gl.uniform1f(U.uMix, s.mix || 0);
        gl.uniform1f(U.uZoom, s.zoom);
        gl.uniform1f(U.uFocus, s.focus ?? 0.5);
        gl.uniform1f(U.uExp, s.exp ?? 1);
        gl.uniform1f(U.uFog, s.fog || 0);
        gl.uniform1f(U.uT, s.t);
        gl.uniform1f(U.uWarm, s.warm || 0);
        gl.uniform1f(U.uAlpha, s.alpha ?? 1);
        gl.uniform1f(U.uTexA, opts.alpha ? 1 : 0);
        gl.uniform1f(U.uSat, s.sat ?? 0.85);
        gl.uniform2f(U.uPan, s.pan[0], s.pan[1]);
        gl.uniform2f(U.uPar, s.par[0], s.par[1]);
        gl.uniform2f(U.uShake, (s.shake || [0, 0])[0], (s.shake || [0, 0])[1]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return true;
      },
    };
  };
})();
