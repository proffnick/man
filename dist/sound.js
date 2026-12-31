"use strict";
/**
 * Every sound is computed in the browser, so there are no audio files to load.
 * Paper is filtered noise with small random crackles; the cover adds the dry
 * ticks of a stiff spine and a low knock when the board lands.
 */
class BookSound {
    muted = false;
    ctx = null;
    out = null;
    noise = null;
    /** Browsers only allow sound after a tap or key press, so this runs from one. */
    wake() {
        if (!this.ctx) {
            if (typeof AudioContext === 'undefined')
                return;
            this.attach(new AudioContext());
        }
        if (this.ctx instanceof AudioContext && this.ctx.state === 'suspended')
            void this.ctx.resume();
    }
    /** Separate from wake() so the sounds can also be rendered offline and checked. */
    attach(ctx) {
        this.ctx = ctx;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        this.out = ctx.createGain();
        this.out.gain.value = 3;
        // The whole book is kept quiet: raise or lower this one number to taste.
        const level = ctx.createGain();
        level.gain.value = 0.2;
        const soft = ctx.createBiquadFilter();
        soft.type = 'lowpass';
        soft.frequency.value = 4200;
        this.out.connect(comp).connect(soft).connect(level).connect(ctx.destination);
        const len = ctx.sampleRate * 2;
        this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = this.noise.getChannelData(0);
        for (let i = 0; i < len; i++)
            d[i] = Math.random() * 2 - 1;
    }
    /** The page lifting and sweeping through the air. */
    lift(strength = 1) {
        const s = 0.85 + Math.random() * 0.3;
        this.sweep(0, 0.42 * s, [700, 2900 * s, 1500], 0.8, 0.2 * strength);
        this.sweep(0.03, 0.3 * s, [4200, 7600, 5000], 0.7, 0.055 * strength);
        this.crackle(0.02, 0.36, 12, 2600, 7200, 0.075 * strength);
    }
    /** The page settling on the pile. */
    settle(strength = 1) {
        this.sweep(0, 0.16, [1900, 900, 420], 0.6, 0.17 * strength);
        this.knock(0.02, 150, 90, 0.12, 0.16 * strength);
        this.crackle(0.0, 0.1, 6, 1800, 4200, 0.05 * strength);
    }
    /** The board swinging open: cloth, then the spine giving a little. */
    coverLift() {
        this.sweep(0, 0.75, [240, 620, 380], 0.7, 0.3);
        this.sweep(0.05, 0.6, [1400, 2200, 1200], 0.6, 0.06);
        this.crackle(0.06, 0.5, 6, 380, 1300, 0.16);
    }
    coverLand() {
        this.knock(0, 118, 52, 0.22, 0.34);
        this.sweep(0, 0.2, [900, 420, 180], 0.5, 0.24);
        this.crackle(0.05, 0.12, 4, 700, 1800, 0.08);
    }
    live() {
        if (this.muted || !this.ctx || !this.out || !this.noise)
            return null;
        return { c: this.ctx, o: this.out, n: this.noise };
    }
    sweep(at, dur, f, q, vol) {
        const a = this.live();
        if (!a)
            return;
        const t = a.c.currentTime + at;
        const src = a.c.createBufferSource();
        src.buffer = a.n;
        src.loop = true;
        const band = a.c.createBiquadFilter();
        band.type = 'bandpass';
        band.Q.value = q;
        band.frequency.setValueAtTime(f[0], t);
        band.frequency.exponentialRampToValueAtTime(f[1], t + dur * 0.45);
        band.frequency.exponentialRampToValueAtTime(f[2], t + dur);
        const g = a.c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(band).connect(g).connect(a.o);
        src.start(t, Math.random() * 1.2);
        src.stop(t + dur + 0.02);
    }
    crackle(at, span, count, lo, hi, vol) {
        const a = this.live();
        if (!a)
            return;
        for (let i = 0; i < count; i++) {
            const t = a.c.currentTime + at + Math.random() * span;
            const d = 0.004 + Math.random() * 0.014;
            const src = a.c.createBufferSource();
            src.buffer = a.n;
            const band = a.c.createBiquadFilter();
            band.type = 'bandpass';
            band.Q.value = 1.6;
            band.frequency.value = lo + Math.random() * (hi - lo);
            const g = a.c.createGain();
            g.gain.setValueAtTime(vol * (0.3 + Math.random() * 0.7), t);
            g.gain.exponentialRampToValueAtTime(0.0001, t + d);
            src.connect(band).connect(g).connect(a.o);
            src.start(t, Math.random() * 1.8);
            src.stop(t + d + 0.01);
        }
    }
    knock(at, from, to, dur, vol) {
        const a = this.live();
        if (!a)
            return;
        const t = a.c.currentTime + at;
        const o = a.c.createOscillator();
        o.frequency.setValueAtTime(from, t);
        o.frequency.exponentialRampToValueAtTime(to, t + dur);
        const g = a.c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(a.o);
        o.start(t);
        o.stop(t + dur + 0.02);
    }
}
