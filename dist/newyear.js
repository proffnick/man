"use strict";
class NewYear {
    stage;
    cover;
    static KEY = 'book-new-year-2027-seen';
    static OPENS = Date.UTC(2026, 11, 30, 23); // 31 December 2026, 00:00 in Abuja
    static ENDS = Date.UTC(2027, 0, 31, 23); // 1 February 2027, 00:00 in Abuja
    static G = 2300;
    static EYE = 900;
    drops = [];
    rest = 9.6;
    stopAt = Infinity;
    running = false;
    /** Seconds the reader has really been watching. */
    clock = 0;
    face = () => false;
    constructor(stage, cover) {
        this.stage = stage;
        this.cover = cover;
    }
    static due(now = Date.now()) {
        if (now < NewYear.OPENS || now >= NewYear.ENDS)
            return false;
        if (new URLSearchParams(location.search).has('newyear'))
            return true;
        try {
            return localStorage.getItem(NewYear.KEY) === null;
        }
        catch {
            return true;
        }
    }
    /** Returns true if the drops are going to fall. */
    async play() {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches)
            return false;
        const canvas = document.createElement('canvas');
        canvas.className = 'new-year';
        canvas.setAttribute('aria-hidden', 'true');
        const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
        if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float'))
            return false;
        await document.fonts?.load('800 100px Literata', '2027').catch(() => undefined);
        while (document.hidden)
            await new Promise((go) => document.addEventListener('visibilitychange', go, { once: true }));
        if (this.stopAt < Infinity)
            return false;
        this.stage.append(canvas);
        const w = this.stage.clientWidth;
        const h = this.stage.clientHeight;
        this.plan(w, h);
        this.run(gl, canvas, w, h);
        return true;
    }
    /** The reader has opened the book: dry quickly and get out of the way. */
    stop() {
        if (this.stopAt === Infinity)
            this.stopAt = this.clock;
    }
    // ---- what falls where -----------------------------------------------------
    plan(w, h) {
        const box = this.cover.getBoundingClientRect();
        const side = box.left;
        const spots = [];
        if (side > 190) {
            // Room beside the book: 20 on its left, 27 on its right.
            const size = Math.min(side * 0.74, h * 0.42);
            spots.push(...this.letters('20', side / 2, h * 0.47, size), ...this.letters('27', w - side / 2, h * 0.47, size));
        }
        else {
            // On a phone the year lies across the suit, clear of the face.
            spots.push(...this.letters('2027', box.left + box.width / 2, box.top + box.height * 0.6, box.width * 0.86));
        }
        const any = (a, b) => a + Math.random() * (b - a);
        const scale = Math.min(1.25, Math.max(0.72, Math.sqrt(w * h) / 1000));
        // Clear water first, here and there, away from the face.
        this.face = (x, y) => Math.abs(x - box.left - box.width / 2) < box.width * 0.27 && y > box.top + box.height * 0.13 && y < box.top + box.height * 0.5;
        const loose = Math.round(8 + (w * h) / 110000);
        for (let i = 0; i < loose; i++) {
            let x = 0;
            let y = 0;
            do {
                x = any(0.03, 0.97) * w;
                y = any(0.05, 0.93) * h;
            } while (this.face(x, y));
            const r = any(9, 19) * scale;
            const hit = i < 3 ? 0.55 + i * 0.3 : any(0.9, 6.2);
            this.fall(x, y, hit, r, 0);
            this.crown(x, y, hit, r, 0, Math.round(any(14, 24)));
        }
        // Then gold. Each heavy drop throws up the pieces that land nearest to it.
        const heavy = [];
        const count = side > 190 ? 12 : 8;
        for (let i = 0; i < count; i++) {
            const s = spots[Math.floor(((i + Math.random()) / count) * spots.length)];
            if (!s)
                continue;
            heavy.push({ x: s.x, y: s.y, hit: 1.7 + (i % 6) * 0.36 + any(0, 0.16), r: any(17, 25) * scale });
        }
        for (const d of heavy) {
            this.fall(d.x, d.y, d.hit, d.r, 1);
            this.crown(d.x, d.y, d.hit, d.r * 0.8, 1, 16);
        }
        for (const s of spots) {
            let best = heavy[0];
            let far = Infinity;
            for (const d of heavy) {
                const q = Math.hypot(d.x - s.x, d.y - s.y) * any(0.8, 1.5);
                if (q < far) {
                    far = q;
                    best = d;
                }
            }
            if (!best)
                continue;
            const air = any(0.42, 0.62) + Math.min(0.5, far / 700);
            this.drops.push({
                x0: best.x, y0: best.y, z0: 0, t0: best.hit,
                vx: (s.x - best.x) / air, vy: (s.y - best.y) / air, vz: (NewYear.G * air) / 2,
                land: best.hit + air, dry: 7.2 + (s.x / w) * 0.7 + any(0, 0.25), r: s.r, gold: 2,
            });
        }
    }
    fall(x, y, hit, r, gold) {
        const z0 = 640;
        const time = Math.sqrt((2 * z0) / NewYear.G);
        this.drops.push({ x0: x, y0: y, z0, t0: hit - time, vx: 0, vy: 0, vz: 0, land: hit, dry: hit + (gold ? 0.25 : 1.6 + Math.random() * 2.6), r, gold });
    }
    /** The ring of liquid that stands up round a hit, then breaks into beads. */
    crown(x, y, hit, r, gold, n) {
        const turn = Math.random() * 6.28;
        for (let i = 0; i < n; i++) {
            const a = turn + (i / n) * 6.283 + (Math.random() - 0.5) * 0.3;
            const jet = i % 3 === 0 ? 1.55 : 1;
            const speed = r * (4.6 + Math.random() * 2.2) * jet;
            const vz = (300 + Math.random() * 190) * jet;
            const air = (2 * vz) / NewYear.G;
            if (this.face(x + Math.cos(a) * (r * 0.55 + speed * air), y + Math.sin(a) * (r * 0.55 + speed * air)))
                continue;
            const size = r * (jet > 1 ? 0.3 : 0.2) * (0.75 + Math.random() * 0.6);
            this.drops.push({
                x0: x + Math.cos(a) * r * 0.55, y0: y + Math.sin(a) * r * 0.55, z0: 0, t0: hit,
                vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, vz,
                land: hit + air, dry: hit + air + 0.5 + Math.random() * 2.6, r: Math.max(1.7, size), gold,
            });
        }
    }
    /** Points that fill the shape of some figures, set to a given width. */
    letters(text, cx, cy, width) {
        const c = document.createElement('canvas');
        const g = c.getContext('2d', { willReadFrequently: true });
        if (!g)
            return [];
        const font = (px) => `800 ${px}px Literata, Georgia, serif`;
        g.font = font(100);
        const px = (width / g.measureText(text).width) * 100;
        c.width = Math.ceil(width + 8);
        c.height = Math.ceil(px * 1.2);
        g.font = font(px);
        g.textAlign = 'center';
        g.textBaseline = 'alphabetic';
        g.fillText(text, c.width / 2, px * 0.95);
        const data = g.getImageData(0, 0, c.width, c.height).data;
        const gap = Math.max(1.9, px / 46);
        const out = [];
        let row = 0;
        for (let y = gap / 2; y < c.height; y += gap * 0.87, row++) {
            for (let x = row % 2 ? gap / 2 : 0; x < c.width; x += gap) {
                if ((data[(Math.floor(y) * c.width + Math.floor(x)) * 4 + 3] ?? 0) < 110)
                    continue;
                out.push({
                    x: cx - c.width / 2 + x + (Math.random() - 0.5) * gap * 0.2,
                    y: cy - px * 0.6 + y + (Math.random() - 0.5) * gap * 0.2,
                    r: gap * 0.92,
                });
            }
        }
        return out;
    }
    // ---- drawing --------------------------------------------------------------
    run(gl, canvas, w, h) {
        const dpr = Math.min(devicePixelRatio || 1, w < 700 ? 2 : 1.5);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        // Two passes over the same dots: first how much liquid is there, then how high it stands.
        const dots = this.program(gl, `#version 300 es
      layout(location=0) in vec4 a; uniform vec2 size; uniform float dpr; uniform bool tall; out float gold; out float high;
      void main(){ gold=min(a.w,1.); float k=a.w>1.5?5.2:1.7; high=a.w>1.5?a.z*.42:a.z*1.25;
        gl_Position=vec4(a.x/size.x*2.-1.,1.-a.y/size.y*2.,0,1); gl_PointSize=a.z*dpr*2.*(tall?k:1.85); }`, `#version 300 es
      precision highp float; in float gold; in float high; uniform bool tall; out vec4 o;
      void main(){ vec2 p=gl_PointCoord*2.-1.; float d=1.-dot(p,p); if(d<=0.) discard; d*=d; o=tall?vec4(0,0,d*high,0):vec4(d,d*gold,0,0); }`);
        const light = this.program(gl, `#version 300 es
      void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0,1); }`, `#version 300 es
      precision highp float; uniform sampler2D f; uniform vec2 px; uniform float dpr; out vec4 o;
      float H(vec2 u){ return texture(f,u).r; }
      float B(vec2 u){ return texture(f,u).b; }
      float Z(vec2 u){ float t=clamp((H(u)-.42)/1.15,0.,1.); return sqrt(t*(2.-t)); }
      void main(){
        vec2 u=gl_FragCoord.xy*px; vec2 m=texture(f,u).rg;
        float in_=smoothstep(.44,.56,m.r);
        // light comes from the upper left, as it does on the book
        float sh=smoothstep(.25,.75,H(u+vec2(-1.6,2.2)*dpr*px))*.6+smoothstep(5.,18.,B(u+vec2(-5.,7.5)*dpr*px))*.55;
        vec4 col=vec4(vec3(.03,.07,.16),1.)*sh*.34*(1.-in_);
        if(in_>0.){
          float e=1.6*dpr;
          vec2 g=vec2(Z(u+vec2(e,0)*px)-Z(u-vec2(e,0)*px),Z(u+vec2(0,e)*px)-Z(u-vec2(0,e)*px))/(2.*e);
          vec2 q=vec2(B(u+vec2(e,0)*px)-B(u-vec2(e,0)*px),B(u+vec2(0,e)*px)-B(u-vec2(0,e)*px))/(2.*e)*dpr;
          vec3 n=normalize(vec3(-q*1.15-g*1.6*dpr,1.));
          vec3 L=normalize(vec3(-.5,.66,.62)); vec3 half_=normalize(L+vec3(0,0,1));
          float dif=dot(n,L), spec=pow(max(dot(n,half_),0.),70.), soft=pow(max(dot(n,half_),0.),14.), rim=1.-n.z;
          float gold=clamp(m.g/max(m.r,.001),0.,1.);
          // water: clear in the middle, dark at the edge, bright where light leaves it
          float glow=pow(max(-dif+.62,0.),2.)*(1.-n.z*.5);
          float wa=clamp(.1+rim*.85,0.,.72);
          vec3 wc=mix(vec3(.16,.27,.45),vec3(.93,.97,1.),clamp(glow*1.5,0.,1.));
          vec4 water=vec4(wc*wa,wa)+vec4(1.)*clamp(spec*1.1+soft*.12,0.,1.);
          // gold: the same foil as the lettering, but wet
          float k=clamp(dif*.72+.3+n.y*.12,0.,1.);
          vec3 gc=mix(vec3(.36,.2,.04),vec3(.79,.55,.18),smoothstep(0.,.52,k));
          gc=mix(gc,vec3(.99,.88,.58),smoothstep(.52,.95,k)); gc+=vec3(1.,.93,.75)*(spec*.95+soft*.1);
          gc+=vec3(.5,.28,.05)*pow(max(dot(n,normalize(vec3(.6,-.6,.35))),0.),4.)*.55;
          vec4 au=vec4(min(gc,1.),1.);
          vec4 c=min(mix(water,au,smoothstep(.25,.75,gold)),1.);
          col=col+c*in_*(1.-col.a*.0);
        }
        o=min(col,1.);
      }`);
        if (!dots || !light) {
            canvas.remove();
            return;
        }
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, canvas.width, canvas.height, 0, gl.RGBA, gl.HALF_FLOAT, null);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
            gl.texParameteri(gl.TEXTURE_2D, k, v);
        const field = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, field);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
            canvas.remove();
            return;
        }
        const data = new Float32Array(this.drops.length * 4);
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
        const empty = gl.createVertexArray();
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.clearColor(0, 0, 0, 0);
        this.running = true;
        let last = performance.now();
        let seen = false;
        const end = () => {
            canvas.remove();
            gl.getExtension('WEBGL_lose_context')?.loseContext();
            removeEventListener('resize', end);
            this.running = false;
        };
        addEventListener('resize', end);
        const frame = (now) => {
            if (!this.running)
                return;
            // A hidden page draws nothing, so time stands still until the reader is back.
            this.clock += Math.min(0.1, Math.max(0, (now - last) / 1000));
            last = now;
            const t = this.clock;
            if (!seen && t > 4.5) {
                seen = true;
                try {
                    localStorage.setItem(NewYear.KEY, '1');
                }
                catch { /* private browsing: it may play again */ }
            }
            if (t > this.rest || t > this.stopAt + 0.5)
                return end();
            canvas.style.opacity = t > this.stopAt ? String(Math.max(0, 1 - (t - this.stopAt) / 0.45)) : '1';
            const n = this.pose(t, data, w / 2, h / 2);
            gl.bindFramebuffer(gl.FRAMEBUFFER, field);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.enable(gl.BLEND);
            gl.useProgram(dots);
            gl.uniform2f(gl.getUniformLocation(dots, 'size'), w, h);
            gl.uniform1f(gl.getUniformLocation(dots, 'dpr'), dpr);
            gl.bindVertexArray(vao);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, n * 4));
            for (const tall of [0, 1]) {
                gl.uniform1i(gl.getUniformLocation(dots, 'tall'), tall);
                gl.drawArrays(gl.POINTS, 0, n);
            }
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.disable(gl.BLEND);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.useProgram(light);
            gl.uniform2f(gl.getUniformLocation(light, 'px'), 1 / canvas.width, 1 / canvas.height);
            gl.uniform1f(gl.getUniformLocation(light, 'dpr'), dpr);
            gl.bindVertexArray(empty);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    }
    /** Where every drop is at time t: across, down, size, how golden. */
    pose(t, out, cx, cy) {
        let n = 0;
        for (const d of this.drops) {
            if (t < d.t0)
                continue;
            let x = d.x0;
            let y = d.y0;
            let r = d.r;
            if (t < d.land) {
                const s = t - d.t0;
                const z = Math.max(0, d.z0 + d.vz * s - (NewYear.G * s * s) / 2);
                const near = 1 / (1 - Math.min(0.8, z / NewYear.EYE));
                x = cx + (x + d.vx * s - cx) * near;
                y = cy + (y + d.vy * s - cy) * near;
                r *= near * (d.z0 ? Math.min(1, s / 0.12) : 1);
            }
            else {
                const s = t - d.land;
                const f = d.land - d.t0;
                x += d.vx * f;
                y += d.vy * f;
                // It flattens as it lands, springs back, and settles.
                r *= 1 + (d.z0 ? 0.85 : 0.3) * Math.exp(-6.5 * s) * Math.cos(21 * s);
                if (t > d.dry)
                    r *= Math.max(0, 1 - ((t - d.dry) / (d.z0 && d.gold ? 0.5 : d.gold > 1 ? 1.4 : 1.05)) ** 2);
            }
            if (r < 0.25)
                continue;
            out[n * 4] = x;
            out[n * 4 + 1] = y;
            out[n * 4 + 2] = r;
            out[n * 4 + 3] = d.gold;
            n++;
        }
        return n;
    }
    program(gl, vert, frag) {
        const p = gl.createProgram();
        for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
            const s = gl.createShader(type);
            if (!p || !s)
                return null;
            gl.shaderSource(s, src);
            gl.compileShader(s);
            gl.attachShader(p, s);
        }
        if (!p)
            return null;
        gl.linkProgram(p);
        return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
    }
}
