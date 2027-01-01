"use strict";
/**
 * The dates printed in the book. They are worked out on the day of the visit,
 * in Abuja's time, so nobody has to change them by hand.
 */
class BookDates {
    static BEGAN = 2013;
    /** First month of paid work in software: May 2013. */
    static STARTED = { year: 2013, month: 5 };
    year;
    month;
    day;
    constructor(now = new Date()) {
        const part = (o) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', ...o }).format(now));
        this.year = part({ year: 'numeric' });
        this.month = part({ month: 'numeric' });
        this.day = part({ day: 'numeric' });
    }
    /** Full years in software; it goes up every May. */
    get experience() {
        const { year, month } = BookDates.STARTED;
        return this.year - year - (this.month < month ? 1 : 0);
    }
    /** Today without symbols: 31 December 2026 is 31122026. */
    get isbn() {
        const two = (n) => String(n).padStart(2, '0');
        return `${two(this.day)}${two(this.month)}${this.year}`;
    }
    /** Write the dates into every place that asks for one. */
    print(root) {
        const set = (key, text) => root.querySelectorAll(`[data-${key}]`).forEach((e) => (e.textContent = text));
        set('year', String(this.year));
        set('span', `${BookDates.BEGAN} – ${this.year}`);
        set('experience', String(this.experience));
        set('isbn', this.isbn);
        root.querySelectorAll('[data-barcode]').forEach((e) => e.replaceChildren(this.barcode()));
    }
    /** A real barcode (Interleaved 2 of 5), so a scanner reads today's date. */
    barcode() {
        const wide = ['00110', '10001', '01001', '11000', '00101', '10100', '01100', '00011', '10010', '01010'];
        let widths = '1111';
        for (let i = 0; i < this.isbn.length; i += 2) {
            const bars = wide[Number(this.isbn[i])] ?? '';
            const gaps = wide[Number(this.isbn[i + 1])] ?? '';
            for (let k = 0; k < 5; k++)
                widths += (bars[k] === '1' ? '3' : '1') + (gaps[k] === '1' ? '3' : '1');
        }
        widths += '311';
        const ns = 'http://www.w3.org/2000/svg';
        let x = 0;
        let d = '';
        [...widths].forEach((w, i) => {
            if (i % 2 === 0)
                d += `M${x} 0h${w}v30h-${w}z`;
            x += Number(w);
        });
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', `0 0 ${x} 30`);
        svg.setAttribute('preserveAspectRatio', 'none');
        svg.setAttribute('shape-rendering', 'crispEdges');
        svg.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS(ns, 'path');
        path.setAttribute('d', d);
        svg.append(path);
        return svg;
    }
}
