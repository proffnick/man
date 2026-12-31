"use strict";
(() => {
    const byId = (id) => document.getElementById(id);
    const sound = new BookSound();
    const recall = (k) => {
        try {
            return localStorage.getItem(k);
        }
        catch {
            return null;
        }
    };
    const store = (k, v) => {
        try {
            localStorage.setItem(k, v);
        }
        catch { /* private browsing: fine without it */ }
    };
    new BookDates().print(document);
    // Contact details are put together here so that simple address harvesters miss them.
    const mail = ['proffnick1', 'gmail.com'].join('@');
    const phone = ['+234', '903', '431', '3685'];
    const fill = (sel, href, text) => {
        const dd = document.querySelector(sel);
        if (!dd)
            return;
        const a = document.createElement('a');
        a.href = href;
        a.textContent = text;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'copy';
        b.textContent = 'Copy';
        b.addEventListener('click', () => {
            navigator.clipboard.writeText(text).then(() => { b.textContent = 'Copied'; setTimeout(() => (b.textContent = 'Copy'), 1800); }, () => { b.textContent = 'Press and hold to copy'; });
        });
        dd.replaceChildren(a, b);
    };
    fill('[data-email]', `mailto:${mail}`, mail);
    fill('[data-phone]', `tel:${phone.join('')}`, phone.join(' '));
    // Entries come from activity.js. They are written in before the book is bound,
    // because a turning page is a copy of what is on it.
    const make = (tag, text = '', cls = '') => {
        const e = document.createElement(tag);
        e.textContent = text;
        if (cls)
            e.className = cls;
        return e;
    };
    const when = (d, year = true) => {
        const [y, m, day] = d.split('-').map(Number);
        const at = new Date(y ?? 2026, (m ?? 1) - 1, day ?? 1);
        return at.toLocaleDateString('en-GB', { month: year ? 'long' : 'short', ...(day ? { day: 'numeric' } : {}), ...(year ? { year: 'numeric' } : {}) });
    };
    const visit = (url) => {
        const a = make('a', `Visit ${new URL(url).hostname.replace(/^www\./, '')}`);
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener';
        return a;
    };
    const entries = [...(window.ACTIVITY ?? [])].sort((a, b) => b.date.localeCompare(a.date));
    const nowBox = document.querySelector('[data-now]');
    const log = document.querySelector('[data-log]');
    const updated = document.querySelector('[data-updated]');
    if (updated && entries[0])
        updated.textContent = `Updated ${when(entries[0].date)}.`;
    for (const e of entries.filter((x) => x.now)) {
        const box = make('article');
        box.append(make('p', e.status ? `${e.topic}. ${e.status}` : e.topic, 'role'), make('h3', e.title), make('p', e.text));
        if (e.link) {
            const p = make('p', '', 'links');
            p.append(visit(e.link));
            box.append(p);
        }
        nowBox?.append(box);
    }
    let year = '';
    for (const e of entries.filter((x) => !x.now)) {
        const y = e.date.slice(0, 4);
        if (y !== year)
            log?.append(make('li', y, 'year'));
        year = y;
        const li = make('li');
        const body = make('div');
        body.append(make('b', e.title), make('span', e.topic, 'topic'), make('p', e.text));
        if (e.link)
            body.append(visit(e.link));
        li.append(make('time', when(e.date, false)), body);
        log?.append(li);
    }
    const pages = Array.from(document.querySelectorAll('.page'));
    document.querySelectorAll('.toc a').forEach((a) => {
        a.dataset['page'] = String(pages.findIndex((p) => `#${p.id}` === a.getAttribute('href')) - 1);
    });
    const stage = byId('stage');
    const book = new Book(stage, byId('book'), sound);
    const controls = byId('controls');
    const where = byId('where');
    const prev = byId('prev');
    const next = byId('next');
    const mute = byId('mute');
    const live = byId('live');
    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.textContent = 'Slide to open';
    stage.append(hint);
    const newYear = new NewYear(stage, byId('cover'));
    book.onOpen = () => { hint.classList.add('gone'); newYear.stop(); };
    book.onSettle = (page, label) => {
        hint.classList.toggle('gone', book.isOpen);
        if (book.isOpen)
            newYear.stop();
        controls.hidden = !book.isOpen;
        where.textContent = label;
        where.setAttribute('aria-label', `${label}. Go to contents`);
        prev.disabled = !book.isOpen;
        next.disabled = book.atEnd;
        live.textContent = label;
        const hash = book.isOpen && page.id ? `#${page.id}` : ' ';
        try {
            history.replaceState(null, '', hash === ' ' ? location.pathname + location.search : hash);
        }
        catch { /* file:// in some browsers */ }
    };
    const setMute = (m) => {
        sound.muted = m;
        mute.setAttribute('aria-pressed', String(m));
        mute.setAttribute('aria-label', m ? 'Turn sound on' : 'Turn sound off');
        store('book-muted', m ? '1' : '0');
    };
    setMute(recall('book-muted') === '1');
    const act = (f) => () => { sound.wake(); f(); };
    addEventListener('pointerdown', () => sound.wake(), { capture: true });
    prev.addEventListener('click', act(() => book.prev()));
    next.addEventListener('click', act(() => book.next()));
    where.addEventListener('click', act(() => book.open('contents')));
    mute.addEventListener('click', () => { sound.wake(); setMute(!sound.muted); });
    document.addEventListener('click', (e) => {
        const a = e.target.closest('a[href^="#"]');
        if (!a)
            return;
        e.preventDefault();
        book.open(a.getAttribute('href')?.slice(1) ?? '');
    });
    addEventListener('hashchange', () => book.open(location.hash.slice(1)));
    addEventListener('keydown', (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey)
            return;
        const onControl = e.target.closest?.('a,button') !== null;
        const k = e.key;
        if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !onControl))
            book.next();
        else if (k === 'ArrowLeft' || k === 'PageUp')
            book.prev();
        else if (k === 'Home')
            book.first();
        else if (k === 'End')
            book.last();
        else if (k === 'Enter' && !onControl && !book.isOpen)
            book.next();
        else
            return;
        sound.wake();
        e.preventDefault();
    });
    let wait = 0;
    addEventListener('resize', () => {
        clearTimeout(wait);
        wait = window.setTimeout(() => book.layout(), 120);
    });
    const wanted = location.hash.slice(1);
    book.layout();
    if (wanted)
        book.open(wanted, true);
    else if (NewYear.due()) {
        hint.textContent = 'Happy New Year. Slide to open';
        setTimeout(() => { if (!book.isOpen)
            void newYear.play(); }, 500);
    }
})();
