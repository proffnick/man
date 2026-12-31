"use strict";
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
class Book {
    stage;
    el;
    sound;
    onSettle = () => undefined;
    onOpen = () => undefined;
    /** Position: sheets turned when two pages show, or page number when one does. */
    pos = 0;
    single = false;
    pw = 0;
    ph = 0;
    turn = null;
    queue = -1;
    /** The page asked for by name, so the right-hand one can be "current" too. */
    aim = -1;
    frame = 0;
    pages;
    flat = this.div('flat');
    blockL = this.div('block left');
    blockR = this.div('block right');
    castL = this.div('cast l');
    castR = this.div('cast r');
    near = this.div('shade near');
    far = this.div('shade far');
    calm = matchMedia('(prefers-reduced-motion: reduce)');
    constructor(stage, el, sound) {
        this.stage = stage;
        this.el = el;
        this.sound = sound;
        this.pages = Array.from(el.querySelectorAll('.page'));
        this.flat.append(this.far, this.near, this.blockL, this.blockR, ...this.pages, this.castL, this.castR);
        el.append(this.flat);
        this.pages.forEach((p, i) => {
            if (p.classList.contains('board') || p.id === 'title')
                return;
            const n = document.createElement('span');
            n.className = 'folio';
            n.textContent = String(i - 1);
            p.append(n);
        });
        this.layout();
        this.listen();
        // A page that scrolls (small screens only) fades at the foot until its end is reached.
        el.querySelectorAll('.body').forEach((b) => b.addEventListener('scroll', () => this.fade(b), { passive: true }));
        document.fonts?.ready.then(() => this.fades());
    }
    // ---- where we are ---------------------------------------------------------
    /** Pages shown one at a time on small screens: no linings, no back cover. */
    get run() {
        const last = this.pages.length - 1;
        return this.pages.map((_, i) => i).filter((i) => i !== 1 && i < last - 1);
    }
    get end() {
        return this.single ? this.run.length - 1 : this.pages.length / 2;
    }
    /** The page a reader would say they are on. */
    get current() {
        if (this.single)
            return this.run[this.pos] ?? 0;
        if (this.aim > 0 && this.posOf(this.aim) === this.pos)
            return this.aim;
        if (this.pos === 0)
            return 0;
        return this.pos === 1 ? 2 : this.pos * 2 - 1;
    }
    posOf(page) {
        if (this.single) {
            if (page >= this.pages.length - 2)
                return this.end;
            return Math.max(0, this.run.indexOf(page === 1 ? 2 : page));
        }
        return Math.ceil(page / 2);
    }
    get isOpen() {
        return this.pos > 0;
    }
    get atEnd() {
        return this.pos >= this.end;
    }
    /** What lies on the left and right when `pos` sheets have been turned. */
    spread(pos) {
        if (this.single)
            return [undefined, this.pages[this.run[pos] ?? -1]];
        return [this.pages[pos * 2 - 1], this.pages[pos * 2]];
    }
    // ---- moving ---------------------------------------------------------------
    next() {
        this.aim = -1;
        this.goTo(Math.min(this.end, (this.queue >= 0 ? this.queue : this.pos) + 1));
    }
    prev() {
        this.aim = -1;
        this.goTo(Math.max(0, (this.queue >= 0 ? this.queue : this.pos) - 1));
    }
    first() {
        this.goTo(0);
    }
    last() {
        this.goTo(this.end);
    }
    open(id, instant = false) {
        const i = this.pages.findIndex((p) => p.id === id);
        if (i < 0)
            return false;
        this.aim = i;
        if (instant) {
            this.pos = this.posOf(i);
            this.rest();
        }
        else
            this.goTo(this.posOf(i));
        return true;
    }
    goTo(pos) {
        this.queue = pos;
        if (!this.turn)
            this.step();
    }
    /** One turn toward the queued place. Boards are always turned on their own. */
    step() {
        const goal = this.queue;
        if (goal < 0 || goal === this.pos) {
            this.queue = -1;
            return;
        }
        const end = this.end;
        let to = goal;
        if (this.pos === 0)
            to = 1;
        else if (!this.single && this.pos === end)
            to = end - 1;
        else if (goal === 0 && this.pos > 1)
            to = 1;
        else if (!this.single && goal === end && this.pos < end - 1)
            to = end - 1;
        if (this.calm.matches) {
            this.pos = to;
            this.sound.settle(0.7);
            this.rest();
            this.step();
            return;
        }
        const turn = this.begin(to);
        if (turn.hard)
            this.sound.coverLift();
        else
            this.sound.lift();
        const quick = Math.abs(goal - this.pos) > 1 && !turn.hard;
        this.play(turn, turn.forward ? 1 : 0, turn.hard ? 1150 : quick ? 520 : 760);
    }
    // ---- building the turning sheet -------------------------------------------
    begin(to) {
        const from = this.pos;
        const forward = to > from;
        const a = Math.min(from, to);
        const b = Math.max(from, to);
        const front = this.spread(a)[1];
        const back = this.single ? undefined : this.spread(b)[0];
        const hard = front?.classList.contains('board') === true;
        const n = hard ? 1 : this.pw > 380 ? 10 : 8;
        const lip = hard ? this.lip : 0;
        const width = this.pw + lip;
        const w = width / n;
        this.show([this.spread(a)[0], this.spread(b)[1]]);
        const leaf = this.div(hard ? 'leaf hard' : 'leaf');
        const strips = [];
        const shades = [];
        let parent = leaf;
        for (let k = 0; k < n; k++) {
            const strip = this.div('strip');
            strip.style.width = `${w}px`;
            strip.style.left = k === 0 ? '0' : `${w}px`;
            // A hair of overlap hides the joins between strips.
            const over = k < n - 1 ? 0.7 : 0;
            const f = this.face(front, 'f', w + over, -k * w);
            const r = this.face(back, 'b', w + over, -(width - (k + 1) * w) + over);
            r.style.left = '0';
            strip.append(f, r);
            strips.push(strip);
            shades.push([f.lastElementChild, r.lastElementChild]);
            parent.append(strip);
            parent = strip;
        }
        this.el.append(leaf);
        for (const [src, cls] of [[front, '.f'], [back, '.b']]) {
            const top = src?.querySelector('.body')?.scrollTop ?? 0;
            if (top)
                leaf.querySelectorAll(`${cls} .body`).forEach((x) => (x.scrollTop = top));
        }
        this.turn = { from, to, forward, hard, leaf, strips, shades, t: forward ? 0 : 1 };
        this.pose(this.turn.t);
        return this.turn;
    }
    face(page, side, width, x) {
        const f = this.div(`face ${side}`);
        f.style.width = `${width}px`;
        f.setAttribute('aria-hidden', 'true');
        if (page) {
            const copy = page.cloneNode(true);
            copy.inert = true;
            copy.removeAttribute('id');
            copy.querySelectorAll('[id]').forEach((e) => {
                // Cover gradients are found by id, and the copy is identical, so they may stay.
                if (!(e instanceof SVGElement))
                    e.removeAttribute('id');
            });
            copy.style.left = `${x}px`;
            f.append(copy);
        }
        f.append(document.createElement('i'));
        return f;
    }
    /** Put the sheet at `t`: 0 lies on the right, 1 lies on the left. */
    pose(t) {
        const turn = this.turn;
        if (!turn)
            return;
        turn.t = t;
        const n = turn.strips.length;
        const curl = turn.hard ? 0 : 0.34;
        const bend = (u) => clamp(t * (1 + curl) - curl * (1 - u), 0, 1);
        const tint = (u, most) => `rgba(16,30,58,${(most * Math.sin(bend(u) * Math.PI)).toFixed(3)})`;
        let before = 0;
        turn.strips.forEach((s, k) => {
            const angle = -180 * bend((k + 0.5) / n);
            s.style.transform = `rotateY(${(angle - before).toFixed(3)}deg)`;
            before = angle;
            const pair = turn.shades[k];
            if (!pair)
                return;
            // Shade runs smoothly from one strip into the next.
            const [a, b] = [k / n, (k + 1) / n];
            pair[0].style.background = `linear-gradient(90deg,${tint(a, 0.26)},${tint(b, 0.26)})`;
            pair[1].style.background = `linear-gradient(270deg,${tint(a, 0.17)},${tint(b, 0.17)})`;
        });
        const rise = Math.sin(t * Math.PI);
        const bareRight = !this.single && Math.max(turn.from, turn.to) === this.end;
        this.castR.style.opacity = bareRight ? '0' : (0.85 * rise * (1 - t * 0.55)).toFixed(3);
        // No page lies on the left before the cover is down, so nothing catches a shadow there.
        const bareLeft = Math.min(turn.from, turn.to) === 0;
        this.castL.style.opacity = bareLeft ? '0' : (0.85 * rise * (0.45 + t * 0.55)).toFixed(3);
        // On a small screen the page leaves the view, so it fades as it goes over.
        turn.leaf.style.opacity = this.single ? String(clamp((1 - t) / 0.22, 0, 1)) : '1';
        const lo = Math.min(turn.from, turn.to);
        const hi = Math.max(turn.from, turn.to);
        this.body(lo + t * (hi - lo), lo, hi);
    }
    play(turn, goal, ms) {
        const start = turn.t;
        const span = Math.abs(goal - start);
        const time = Math.max(180, ms * Math.sqrt(span));
        const t0 = performance.now();
        let landed = false;
        const tick = (now) => {
            const x = clamp((now - t0) / time, 0, 1);
            const e = start < 0.02 || start > 0.98 ? (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2) : 1 - (1 - x) ** 2;
            this.pose(start + (goal - start) * e);
            if (!landed && x > 0.84) {
                landed = true;
                if (turn.hard)
                    this.sound.coverLand();
                else
                    this.sound.settle();
            }
            if (x < 1) {
                this.frame = requestAnimationFrame(tick);
                return;
            }
            this.pos = goal === (turn.forward ? 1 : 0) ? turn.to : turn.from;
            turn.leaf.remove();
            this.turn = null;
            this.rest();
            this.step();
        };
        cancelAnimationFrame(this.frame);
        this.frame = requestAnimationFrame(tick);
    }
    // ---- lying still ----------------------------------------------------------
    rest() {
        this.show(this.spread(this.pos));
        this.castL.style.opacity = this.castR.style.opacity = '0';
        this.body(this.pos);
        const page = this.pages[this.current];
        if (!page)
            return;
        const n = this.current - 1;
        const label = this.pos === 0 ? 'Front cover' : this.current === this.pages.length - 1 ? 'Back cover' : (page.dataset['title'] ?? '');
        this.onSettle(page, n > 1 && !page.classList.contains('board') ? `${label}, page ${n}` : label);
    }
    /** Show these pages, plus the boards they lie on, and hide the rest. */
    show(list) {
        const on = new Set(list.filter((p) => p !== undefined));
        this.pages.forEach((p) => p.classList.toggle('shown', on.has(p)));
        this.pages.forEach((p) => (p.inert = !on.has(p)));
    }
    /** The book itself: the thickness of each pile, the boards, the shadow. */
    body(at, lo = at, hi = at) {
        const boards = this.pages.length - 2;
        const lining = this.pages[1];
        const base = this.pages[boards];
        if (!lining || !base)
            return;
        const end = this.end;
        const thick = this.single ? 7 : 9;
        const right = clamp(end - at, 0, end) / end;
        const nR = this.single ? Math.max(3, Math.round(thick * right)) : hi >= end - 1 ? 0 : Math.max(1, Math.round(thick * right));
        const nL = this.single || lo <= 1 ? 0 : Math.max(1, Math.round((thick * at) / end));
        const hasR = this.single || at < end;
        const hasL = !this.single && at >= 1;
        this.pile(this.blockR, nR, 1);
        this.pile(this.blockL, nL, -1);
        base.classList.toggle('shown', hasR);
        lining.classList.toggle('shown', hasL);
        base.style.transform = nR ? `translate(${nR}px,${nR}px)` : '';
        lining.style.transform = nL ? `translate(${-nL}px,${nL}px)` : '';
        // Closed, the book sits in the middle of the desk; open, the spine does.
        let shift = 0;
        if (!this.single)
            shift = (this.pw / 2) * (clamp(at - (end - 1), 0, 1) - clamp(1 - at, 0, 1));
        this.el.style.setProperty('--shift', `${shift.toFixed(1)}px`);
        const l = hasL ? 0 : this.single ? 0 : this.pw;
        const r = this.single ? this.pw : hasR ? this.pw * 2 : this.pw;
        for (const [s, dx, dy, grow] of [[this.near, 7, 10, 2], [this.far, 16, 30, -8]]) {
            s.style.left = `${l + dx - grow}px`;
            s.style.width = `${Math.max(0, r - l + grow * 2)}px`;
            s.style.top = `${dy}px`;
            s.style.height = `${this.ph}px`;
        }
    }
    pile(block, n, dir) {
        block.classList.toggle('on', n > 0);
        if (block.dataset['n'] === String(n))
            return;
        block.dataset['n'] = String(n);
        const tones = ['#D9DCDF', '#F4F4F0', '#C6CBD2', '#ECECE8'];
        block.style.boxShadow = Array.from({ length: n }, (_, i) => `${(i + 1) * dir}px ${i + 1}px 0 ${tones[i % 4]}`).join(',');
    }
    // ---- size -----------------------------------------------------------------
    get lip() {
        return this.single ? 3 : 4;
    }
    layout() {
        const page = this.current;
        const first = this.pw === 0;
        const vw = this.stage.clientWidth;
        const vh = this.stage.clientHeight;
        const low = vh < 520;
        if (this.turn) {
            cancelAnimationFrame(this.frame);
            this.turn.leaf.remove();
            this.turn = null;
            this.queue = -1;
        }
        this.single = vw < 820 || vw / vh < 1.12 || low;
        const foot = low ? 58 : 68;
        const head = low ? 12 : clamp(vh * 0.024, 10, 30);
        let ph = vh - foot - head;
        let pw;
        if (this.single) {
            pw = Math.min(vw - (vw < 500 ? 20 : 60), 720);
            if (low)
                pw = Math.min(pw, ph * 1.12);
            else {
                ph = Math.min(ph, pw * 2.08);
                pw = Math.min(pw, ph * 0.76);
            }
        }
        else {
            ph = Math.min(ph, 1060);
            pw = Math.min(800, (vw - 56) / 2, ph * 0.86);
            ph = Math.min(ph, pw * 1.36);
        }
        this.pw = Math.floor(pw / 10) * 10;
        this.ph = Math.round(ph);
        const fs = low ? 14 : clamp(15.2 * Math.sqrt((this.pw * this.ph) / (560 * 757)), this.single ? 14.5 : 12.5, 21);
        const s = this.el.style;
        s.setProperty('--pw', `${this.pw}px`);
        s.setProperty('--ph', `${this.ph}px`);
        s.setProperty('--bw', `${this.single ? this.pw : this.pw * 2}px`);
        s.setProperty('--spine', `${this.single ? 0 : this.pw}px`);
        s.setProperty('--lip', `${this.lip}px`);
        const root = document.documentElement.style;
        root.setProperty('--fs', `${fs.toFixed(2)}px`);
        root.setProperty('--top', `${Math.round(head + Math.max(0, vh - foot - head - this.ph) * 0.42)}px`);
        root.setProperty('--ph', `${this.ph}px`);
        this.el.classList.toggle('single', this.single);
        this.pages.forEach((p, i) => {
            const left = !this.single && i % 2 === 1;
            p.classList.toggle('left', left);
            p.classList.toggle('right', !left);
        });
        this.pos = first ? 0 : this.posOf(page);
        this.el.classList.add('ready');
        this.rest();
        this.fades();
    }
    fade(b) {
        b.classList.toggle('more', b.scrollHeight - b.clientHeight - b.scrollTop > 6);
    }
    fades() {
        this.el.querySelectorAll('.flat .body').forEach((b) => this.fade(b));
    }
    // ---- hands ----------------------------------------------------------------
    listen() {
        let id = -1;
        let x0 = 0;
        let y0 = 0;
        let xl = 0;
        let tl = 0;
        let speed = 0;
        let dragging = false;
        let swallow = false;
        this.el.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 || this.turn || e.target.closest('.selectable'))
                return;
            id = e.pointerId;
            x0 = xl = e.clientX;
            y0 = e.clientY;
            tl = e.timeStamp;
            speed = 0;
            dragging = swallow = false;
        });
        addEventListener('pointermove', (e) => {
            if (e.pointerId !== id)
                return;
            const dx = e.clientX - x0;
            if (!dragging) {
                if (Math.abs(e.clientY - y0) > 14 && Math.abs(e.clientY - y0) > Math.abs(dx)) {
                    id = -1;
                    return;
                }
                if (Math.abs(dx) < 9)
                    return;
                const to = this.pos + (dx < 0 ? 1 : -1);
                if (to < 0 || to > this.end || this.calm.matches) {
                    if (this.calm.matches && to >= 0 && to <= this.end)
                        this.goTo(to);
                    swallow = true;
                    id = -1;
                    return;
                }
                dragging = swallow = true;
                this.aim = -1;
                this.sound.wake();
                const turn = this.begin(to);
                if (turn.hard)
                    this.sound.coverLift();
                else
                    this.sound.lift(0.8);
                this.el.classList.add('held');
                this.onOpen();
            }
            const turn = this.turn;
            if (!turn)
                return;
            const reach = this.pw * (this.single ? 0.95 : 1.55);
            const moved = clamp(((turn.forward ? -1 : 1) * dx) / reach, 0, 1);
            this.pose(turn.forward ? moved : 1 - moved);
            const dt = e.timeStamp - tl;
            if (dt > 0)
                speed = 0.6 * speed + (0.4 * (e.clientX - xl)) / dt;
            xl = e.clientX;
            tl = e.timeStamp;
        });
        const drop = (e) => {
            if (e.pointerId !== id)
                return;
            id = -1;
            if (!dragging || !this.turn)
                return;
            dragging = false;
            this.el.classList.remove('held');
            const turn = this.turn;
            const sign = turn.forward ? -1 : 1;
            const done = turn.forward ? turn.t : 1 - turn.t;
            const go = e.type !== 'pointercancel' && (sign * speed > 0.3 || (done > 0.3 && sign * speed > -0.25));
            this.play(turn, go === turn.forward ? 1 : 0, turn.hard ? 900 : 620);
        };
        addEventListener('pointerup', drop);
        addEventListener('pointercancel', drop);
        this.el.addEventListener('dragstart', (e) => e.preventDefault());
        // A plain click: links work, the outer part of a page turns it.
        this.el.addEventListener('click', (e) => {
            if (swallow) {
                swallow = false;
                e.preventDefault();
                e.stopPropagation();
                return;
            }
            if (e.target.closest('a,button,.selectable'))
                return;
            const box = this.stage.getBoundingClientRect();
            const x = e.clientX - box.left;
            const mid = box.width / 2;
            const edge = this.pw * 0.2;
            if (this.pos === 0)
                this.next();
            else if (!this.single && this.pos === this.end)
                this.prev();
            else if (this.single ? x > mid + this.pw / 2 - edge : x > mid + this.pw - edge)
                this.next();
            else if (this.single ? x < mid - this.pw / 2 + edge : x < mid - this.pw + edge)
                this.prev();
        }, true);
    }
    div(cls) {
        const d = document.createElement('div');
        d.className = cls;
        return d;
    }
}
