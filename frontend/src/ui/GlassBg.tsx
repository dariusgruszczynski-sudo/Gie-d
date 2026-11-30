import { useEffect, useRef } from "react";

/* Żywe tło: shader WebGL (domain-warped FBM noise, efekt „ciekłego metalu").
   Czysto dekoracyjne — stały canvas za całą aplikacją (z-index:-1), bez wpływu na
   logikę czy kontrolki. Fallback: brak WebGL -> ciemna baza body. Respektuje
   prefers-reduced-motion (jedna klatka) i pauzuje poza widokiem. */

const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}";
const FS = [
  "precision highp float;",
  "uniform vec2 u_res;uniform float u_time;uniform vec2 u_mouse;uniform vec3 u_c0,u_c1,u_c2,u_c3;",
  "vec2 hash(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.0+2.0*fract(sin(p)*43758.5453);}",
  "float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.0-2.0*f);",
  "return mix(mix(dot(hash(i+vec2(0.0,0.0)),f-vec2(0.0,0.0)),dot(hash(i+vec2(1.0,0.0)),f-vec2(1.0,0.0)),u.x),",
  "mix(dot(hash(i+vec2(0.0,1.0)),f-vec2(0.0,1.0)),dot(hash(i+vec2(1.0,1.0)),f-vec2(1.0,1.0)),u.x),u.y);}",
  "float fbm(vec2 p){float s=0.0,a=0.5;for(int i=0;i<5;i++){s+=a*noise(p);p*=2.0;a*=0.5;}return s*0.5+0.5;}",
  "void main(){vec2 uv=gl_FragCoord.xy/u_res;float asp=u_res.x/u_res.y;",
  "vec2 p=vec2(uv.x*asp,uv.y)*2.4+(u_mouse-0.5)*0.6;float t=u_time*0.05;",
  "vec2 q=vec2(fbm(p+vec2(0.0,t)),fbm(p+vec2(5.2,1.3)));",
  "vec2 r=vec2(fbm(p+3.0*q+vec2(1.7,9.2)+t),fbm(p+3.0*q+vec2(8.3,2.8)-t));",
  "float f=fbm(p+3.5*r);vec3 col=u_c0;",
  "col=mix(col,u_c1,clamp(f*1.3,0.0,1.0));",
  "col=mix(col,u_c2,clamp(length(r)*0.7,0.0,1.0));",
  "col=mix(col,u_c3,clamp(q.x*q.y*2.2,0.0,1.0));",
  "float v=smoothstep(1.25,0.25,length(uv-0.5));col*=mix(0.8,1.1,v);",
  "gl_FragColor=vec4(col,1.0);}",
].join("\n");

export default function GlassBg() {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gl: WebGLRenderingContext | null = null;
    try {
      gl = (cv.getContext("webgl") || cv.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    } catch {
      gl = null;
    }
    if (!gl) return; // brak WebGL -> zostaje ciemna baza body
    const g = gl;

    const compile = (type: number, src: string) => {
      const s = g.createShader(type)!;
      g.shaderSource(s, src);
      g.compileShader(s);
      return s;
    };
    const prog = g.createProgram()!;
    g.attachShader(prog, compile(g.VERTEX_SHADER, VS));
    g.attachShader(prog, compile(g.FRAGMENT_SHADER, FS));
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) return;
    g.useProgram(prog);

    const buf = g.createBuffer()!;
    g.bindBuffer(g.ARRAY_BUFFER, buf);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(prog, "p");
    g.enableVertexAttribArray(loc);
    g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);

    const U = {
      res: g.getUniformLocation(prog, "u_res"),
      time: g.getUniformLocation(prog, "u_time"),
      mouse: g.getUniformLocation(prog, "u_mouse"),
      c0: g.getUniformLocation(prog, "u_c0"),
      c1: g.getUniformLocation(prog, "u_c1"),
      c2: g.getUniformLocation(prog, "u_c2"),
      c3: g.getUniformLocation(prog, "u_c3"),
    };
    // Paleta pod motyw: ciemny = atramentowa baza + neon; jasny = biel + pastele.
    const pal = (): number[][] =>
      document.documentElement.dataset.theme === "light"
        ? [[0.9, 0.92, 0.98], [0.4, 0.52, 1.0], [0.22, 0.78, 1.0], [1.0, 0.55, 0.78]]
        : [[0.035, 0.035, 0.071], [0.227, 0.169, 1.0], [0.0, 0.824, 1.0], [1.0, 0.176, 0.545]];
    let cols = pal();
    const DPR = Math.min(1.75, window.devicePixelRatio || 1);
    const mouse = [0.5, 0.5];
    const t0 = Date.now();
    let raf = 0;

    const resize = () => {
      cv.width = Math.max(1, Math.floor(cv.clientWidth * DPR));
      cv.height = Math.max(1, Math.floor(cv.clientHeight * DPR));
      g.viewport(0, 0, cv.width, cv.height);
    };
    const frame = () => {
      g.uniform2f(U.res, cv.width, cv.height);
      g.uniform1f(U.time, (Date.now() - t0) / 1000);
      g.uniform2f(U.mouse, mouse[0], mouse[1]);
      g.uniform3fv(U.c0, cols[0]);
      g.uniform3fv(U.c1, cols[1]);
      g.uniform3fv(U.c2, cols[2]);
      g.uniform3fv(U.c3, cols[3]);
      g.drawArrays(g.TRIANGLES, 0, 3);
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    resize();
    frame();

    const onResize = () => resize();
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      if (r.width) {
        mouse[0] = (e.clientX - r.left) / r.width;
        mouse[1] = 1 - (e.clientY - r.top) / r.height;
      }
    };
    const onVis = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else if (!reduce) frame();
    };
    const onTheme = () => {
      cols = pal();
      if (reduce) frame(); // bez pętli — przerysuj raz po zmianie motywu
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("gd-theme", onTheme);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("gd-theme", onTheme);
      g.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return <canvas ref={ref} className="glass-bg" aria-hidden="true" />;
}
