/* ══════════════════════════════════════════
   IBZ/AI — MAIN JS
   Lenis + GSAP + custom interactions
   ══════════════════════════════════════════ */

'use strict';

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const HAS_HOVER = window.matchMedia('(hover: hover)').matches;

// ─── NAVBAR SCROLL ───────────────────────
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

// ─── HERO WORD ROTATOR ───────────────────
// Vertical slide swap of the accent word. Auto-fits the accent line so the
// widest word always sits on one line, then animates the rotator width per word.
(function initRotator() {
    const rotator = document.getElementById('rotator');
    if (!rotator) return;
    const accent = rotator.closest('.hero-line--accent');
    const prefix = accent ? accent.querySelector('.line-prefix') : null;
    const title = document.querySelector('.hero-title');
    const words = Array.from(rotator.querySelectorAll('.rotator-word'));
    if (!words.length || !accent || !title) return;

    const phrases = words.map(w => w.textContent.trim());

    const measurer = document.createElement('span');
    measurer.setAttribute('aria-hidden', 'true');
    measurer.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;white-space:nowrap;pointer-events:none;font-weight:700;';
    document.body.appendChild(measurer);

    function setRotatorWidth() {
        const active = rotator.querySelector('.rotator-word.is-active') || words[0];
        rotator.style.width = active.offsetWidth + 'px';
    }

    function fitAccent() {
        const accentWidth = accent.clientWidth;
        if (!accentWidth) return;

        // Widest word at reference 100px (Inter 700, matching CSS letter-spacing)
        let widest = 0;
        measurer.style.fontFamily = 'Inter, sans-serif';
        measurer.style.fontStyle = 'normal';
        measurer.style.letterSpacing = '-0.05em';
        measurer.style.fontSize = '100px';
        for (const p of phrases) {
            measurer.textContent = p;
            if (measurer.offsetWidth > widest) widest = measurer.offsetWidth;
        }
        // Prefix "con" at 0.82em → 82px when accent = 100px
        let prefixW = 0;
        if (prefix) {
            measurer.style.fontFamily = '"Instrument Serif", serif';
            measurer.style.fontStyle = 'italic';
            measurer.style.letterSpacing = '-0.02em';
            measurer.style.fontSize = '82px';
            measurer.textContent = prefix.textContent.trim();
            prefixW = measurer.offsetWidth;
        }
        const totalAt100 = prefixW + 25 + widest; // gap 0.25em
        const usable = accentWidth - 6;
        let fontPx = (usable * 100) / totalAt100;
        const titlePx = parseFloat(getComputedStyle(title).fontSize);
        if (fontPx > titlePx) fontPx = titlePx;
        if (fontPx < 18) fontPx = 18;
        accent.style.fontSize = fontPx + 'px';
        setRotatorWidth();
    }

    let idx = 0;
    function rotate() {
        const current = words[idx];
        idx = (idx + 1) % words.length;
        const next = words[idx];
        current.classList.remove('is-active');
        current.classList.add('is-exit');
        next.classList.remove('is-exit');
        next.classList.add('is-active');
        rotator.style.width = next.offsetWidth + 'px';
        setTimeout(() => current.classList.remove('is-exit'), 650);
    }

    function start() {
        fitAccent();
        if (REDUCED) return; // leave the first word static
        setInterval(rotate, 2600);
    }

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => requestAnimationFrame(start));
    } else {
        requestAnimationFrame(start);
    }
    window.addEventListener('resize', () => requestAnimationFrame(fitAccent), { passive: true });
})();

// ─── PARTICLE CANVAS ─────────────────────
(function initParticles() {
    if (REDUCED) return;
    const canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W, H, particles = [];
    const COUNT = 24;
    const LINK_DIST = 95;

    function resize() {
        W = canvas.width = canvas.offsetWidth;
        H = canvas.height = canvas.offsetHeight;
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    function rand(a, b) { return Math.random() * (b - a) + a; }

    class Particle {
        constructor() { this.reset(); }
        reset() {
            this.x = rand(0, W); this.y = rand(0, H);
            this.r = rand(1, 2.2); this.opacity = rand(0.2, 0.55);
            this.vx = rand(-0.3, 0.3); this.vy = rand(-0.5, -0.1);
        }
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(91,91,240,${this.opacity})`;
            ctx.fill();
        }
        update() {
            this.x += this.vx; this.y += this.vy;
            if (this.y < -4 || this.x < -4 || this.x > W + 4) this.reset();
        }
    }
    for (let i = 0; i < COUNT; i++) particles.push(new Particle());

    let running = true;
    const hero = document.getElementById('hero');
    if (hero) {
        const io = new IntersectionObserver(([entry]) => {
            running = entry.isIntersecting;
            if (running) loop();
        }, { threshold: 0 });
        io.observe(hero);
    }

    function loop() {
        if (!running) return;
        ctx.clearRect(0, 0, W, H);
        particles.forEach(p => { p.update(); p.draw(); });
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < LINK_DIST) {
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.strokeStyle = `rgba(91,91,240,${0.18 * (1 - dist / LINK_DIST)})`;
                    ctx.lineWidth = 0.5;
                    ctx.stroke();
                }
            }
        }
        requestAnimationFrame(loop);
    }
    loop();
})();

// ─── LIVE TICKERS (hero widget + dashboard section) ────────
(function initWidgetTicker() {
    const tickers = document.querySelectorAll('[data-ticker]');
    if (!tickers.length) return;

    const formatNumber = (n, isMoney) => {
        const s = Math.floor(n).toLocaleString('es-ES');
        return isMoney ? '€' + s : s;
    };

    tickers.forEach(el => {
        let value = parseInt(el.dataset.tickerStart, 10) || 0;
        const step = parseInt(el.dataset.tickerStep, 10) || 1;
        const isMoney = el.dataset.tickerPrefix === '€';
        let visible = false;

        const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: 0 });
        io.observe(el);

        el.textContent = formatNumber(value, isMoney);

        setInterval(() => {
            if (!visible) return;
            const delta = Math.random() < 0.3 ? 0 : Math.floor(Math.random() * step) + 1;
            value += delta;
            if (delta > 0) {
                el.textContent = formatNumber(value, isMoney);
                el.style.color = 'var(--lime)';
                setTimeout(() => { el.style.color = ''; }, 400);
            }
        }, 1800 + Math.random() * 2200);
    });
})();

// ─── INTERACTIVE SAVINGS CALCULATOR ─────
(function initCalculator() {
    const toggles = Array.from(document.querySelectorAll('.db-toggle'));
    if (!toggles.length) return;

    const moneyEl = document.getElementById('calc-money');
    const hoursEl = document.getElementById('calc-hours');
    const yearEl = document.getElementById('calc-year');
    const fteEl = document.getElementById('calc-fte');
    const ctaYearEl = document.getElementById('calc-cta-year');
    const breakdown = document.getElementById('calc-breakdown');

    const fmtInt = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' });
    const fmtDec = n => n.toFixed(1).replace('.', ',');

    // Animate a number element from its last value to a new target
    function animateNum(el, to, render) {
        if (!el) return;
        const from = (typeof el._cur === 'number') ? el._cur : to;
        el._cur = to;
        if (REDUCED) { el.textContent = render(to); return; }
        const dur = 550;
        const start = performance.now();
        function frame(now) {
            const t = Math.min((now - start) / dur, 1);
            const e = 1 - Math.pow(1 - t, 3);
            el.textContent = render(from + (to - from) * e);
            if (t < 1) requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    function renderBreakdown(active) {
        if (!breakdown) return;
        if (!active.length) {
            breakdown.innerHTML = '<div class="db-bd-empty">Activa una automatización para ver el desglose</div>';
            return;
        }
        const max = Math.max(...active.map(a => a.money));
        breakdown.innerHTML = active.map(a => `
            <div class="db-bd-row">
                <span class="db-bd-name">${a.icon} ${a.name}</span>
                <span class="db-bd-bar"><span class="db-bd-fill" data-w="${(a.money / max * 100).toFixed(1)}"></span></span>
                <span class="db-bd-val">€${fmtInt(a.money)}</span>
            </div>`).join('');
        requestAnimationFrame(() => {
            breakdown.querySelectorAll('.db-bd-fill').forEach(f => { f.style.width = f.dataset.w + '%'; });
        });
    }

    function recompute() {
        let money = 0, hours = 0;
        const active = [];
        toggles.forEach(t => {
            if (t.classList.contains('is-on')) {
                const m = +t.dataset.money, h = +t.dataset.hours;
                money += m; hours += h;
                active.push({
                    money: m,
                    name: t.querySelector('.db-toggle-name').textContent,
                    icon: t.querySelector('.db-toggle-icon').textContent,
                });
            }
        });
        animateNum(moneyEl, money, fmtInt);
        animateNum(hoursEl, hours, fmtInt);
        animateNum(yearEl, money * 12, v => '€' + fmtInt(v));
        animateNum(ctaYearEl, money * 12, v => '€' + fmtInt(v));
        animateNum(fteEl, hours / 160, fmtDec); // 160h ≈ 1 empleado/mes
        renderBreakdown(active);
    }

    toggles.forEach(t => {
        t.addEventListener('click', () => {
            const on = t.classList.toggle('is-on');
            t.setAttribute('aria-pressed', on ? 'true' : 'false');
            recompute();
        });
    });

    // Seed displayed numbers as the starting point so the first interaction eases smoothly
    if (moneyEl) moneyEl._cur = 4000;
    if (hoursEl) hoursEl._cur = 130;
    if (yearEl) yearEl._cur = 48000;
    if (ctaYearEl) ctaYearEl._cur = 48000;
    if (fteEl) fteEl._cur = 130 / 160;
    recompute();
})();

// ─── AGENT FLOW (spotlight que recorre los pasos) ─────
(function initAgentFlow() {
    const flow = document.getElementById('agent-flow');
    if (!flow) return;
    const steps = Array.from(flow.querySelectorAll('.agent-step'));
    const links = Array.from(flow.querySelectorAll('.agent-link'));
    if (!steps.length) return;

    if (REDUCED) {
        steps.forEach(s => s.classList.add('is-active'));
        links.forEach(l => l.classList.add('is-lit'));
        return;
    }

    let i = 0;
    function setActive(idx) {
        steps.forEach((s, n) => s.classList.toggle('is-active', n === idx));
        links.forEach((l, n) => l.classList.toggle('is-lit', n < idx));
    }
    function tick() {
        setActive(i);
        i = (i + 1) % steps.length;
    }

    let timer = null;
    const io = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && !timer) {
            tick();
            timer = setInterval(tick, 1500);
        } else if (!entry.isIntersecting && timer) {
            clearInterval(timer);
            timer = null;
        }
    }, { threshold: 0.25 });
    io.observe(flow);
})();

// ─── COUNTER ANIMATION ───────────────────
(function initCounters() {
    const counters = document.querySelectorAll('.stat-number');
    const observed = new Set();

    const io = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting || observed.has(entry.target)) return;
            observed.add(entry.target);
            const el = entry.target;
            const target = parseInt(el.dataset.target, 10);
            if (REDUCED) { el.textContent = target; return; }
            const duration = 2200;
            const start = performance.now();
            function frame(now) {
                const t = Math.min((now - start) / duration, 1);
                const ease = 1 - Math.pow(1 - t, 4);
                el.textContent = Math.round(ease * target);
                if (t < 1) requestAnimationFrame(frame);
            }
            requestAnimationFrame(frame);
        });
    }, { threshold: 0.4 });
    counters.forEach(el => io.observe(el));
})();

// ─── FAQ ACCORDION ───────────────────────
(function initFAQ() {
    document.querySelectorAll('.faq-question').forEach(btn => {
        btn.addEventListener('click', () => {
            const isOpen = btn.getAttribute('aria-expanded') === 'true';
            document.querySelectorAll('.faq-question').forEach(b => {
                b.setAttribute('aria-expanded', 'false');
                const ans = b.nextElementSibling;
                if (ans) ans.classList.remove('open');
            });
            if (!isOpen) {
                btn.setAttribute('aria-expanded', 'true');
                const answer = btn.nextElementSibling;
                if (answer) answer.classList.add('open');
            }
        });
    });
})();

// ─── CONTACT FORM ────────────────────────
(function initForm() {
    const form = document.getElementById('contact-form');
    const submit = document.getElementById('form-submit');
    const btnTxt = document.getElementById('btn-text');
    const btnLdr = document.getElementById('btn-loading');
    const success = document.getElementById('form-success');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        let valid = true;
        let firstInvalid = null;
        form.querySelectorAll('[required]').forEach(input => {
            if (!input.value.trim()) {
                input.style.borderColor = 'var(--error)';
                if (!firstInvalid) firstInvalid = input;
                valid = false;
                input.addEventListener('input', () => {
                    input.style.borderColor = '';
                }, { once: true });
            }
        });
        if (!valid) { if (firstInvalid) firstInvalid.focus(); return; }

        submit.disabled = true;
        btnTxt.style.display = 'none';
        btnLdr.style.display = 'inline';

        await new Promise(r => setTimeout(r, 1500));

        form.style.display = 'none';
        success.style.display = 'block';
    });
})();

/* ══════════════════════════════════════════
   LENIS SMOOTH SCROLL + GSAP
   ══════════════════════════════════════════ */

let lenis = null;

(function initLenis() {
    if (REDUCED || typeof Lenis === 'undefined') return;
    lenis = new Lenis({
        duration: 1.1,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.5,
    });

    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add((time) => { lenis.raf(time * 1000); });
        gsap.ticker.lagSmoothing(0);
    } else {
        function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
        requestAnimationFrame(raf);
    }
})();

// Anchor scroll via Lenis
document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (e) => {
        const id = a.getAttribute('href').slice(1);
        if (!id) return;
        const target = document.getElementById(id);
        if (!target) return;
        e.preventDefault();
        if (lenis) {
            lenis.scrollTo(target, { offset: -80, duration: 1.4 });
        } else {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

/* ══════════════════════════════════════════
   GSAP ANIMATIONS
   ══════════════════════════════════════════ */

(function initGSAP() {
    if (REDUCED || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    gsap.registerPlugin(ScrollTrigger);
    document.documentElement.classList.add('gsap-ready');

    /* ─── Split text into words ─── */
    function splitWords(el) {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const textNodes = [];
        let node;
        while ((node = walker.nextNode())) {
            if (node.nodeValue.trim()) textNodes.push(node);
        }
        textNodes.forEach(textNode => {
            const frag = document.createDocumentFragment();
            const tokens = textNode.nodeValue.split(/(\s+)/);
            tokens.forEach(tok => {
                if (tok.trim()) {
                    const wrap = document.createElement('span');
                    wrap.className = 'word';
                    const inner = document.createElement('span');
                    inner.className = 'word-inner';
                    inner.textContent = tok;
                    wrap.appendChild(inner);
                    frag.appendChild(wrap);
                } else {
                    frag.appendChild(document.createTextNode(tok));
                }
            });
            textNode.parentNode.replaceChild(frag, textNode);
        });
        return el.querySelectorAll('.word-inner');
    }

    /* ─── 1. Hero title pop-in on load ─── */
    document.querySelectorAll('[data-split-words]').forEach(el => splitWords(el));

    const heroWords = document.querySelectorAll('.hero-title .word-inner');
    if (heroWords.length) {
        gsap.set(heroWords, { yPercent: 110 });
        gsap.to(heroWords, {
            yPercent: 0,
            duration: 1.1,
            ease: 'expo.out',
            stagger: 0.06,
            delay: 0.2,
        });
    }

    /* ─── 2. Hero eyebrow + subtitle + ctas + meta fade-up ─── */
    gsap.from('.hero-eyebrow', { opacity: 0, y: 20, duration: 0.8, ease: 'power3.out' });
    gsap.from('.hero-subtitle', { opacity: 0, y: 20, duration: 0.8, delay: 0.5, ease: 'power3.out' });
    gsap.from('.hero-ctas > *', { opacity: 0, y: 20, duration: 0.6, stagger: 0.1, delay: 0.7, ease: 'power3.out' });
    gsap.from('.hero-meta > *', { opacity: 0, y: 10, duration: 0.5, stagger: 0.08, delay: 0.9, ease: 'power3.out' });
    gsap.from('.hero-widget-wrap', { opacity: 0, x: 40, duration: 1, delay: 0.4, ease: 'expo.out' });

    /* ─── 3. Section titles word reveal ─── */
    document.querySelectorAll('.section-title, .cta-title').forEach(title => {
        if (!title.querySelector('.word-inner')) splitWords(title);
        const inners = title.querySelectorAll('.word-inner');
        if (!inners.length) return;
        gsap.set(inners, { yPercent: 110 });
        gsap.to(inners, {
            yPercent: 0,
            duration: 1,
            ease: 'expo.out',
            stagger: 0.05,
            scrollTrigger: {
                trigger: title,
                start: 'top 88%',
                toggleActions: 'play none none reverse',
            }
        });
    });

    /* ─── 4. Hero parallax (orbes, suave) ─── */
    gsap.to('.orb-1', { yPercent: 30, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: 0.5 } });
    gsap.to('.orb-2', { yPercent: -25, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: 0.5 } });

    /* ─── 5. Card entrance — one-shot (cheaper than scrubbed) ─── */
    const cardGroups = [
        { sel: '.pain-col', stagger: 0.15 },
        { sel: '.bento-card', stagger: 0.08 },
        { sel: '.db-card', stagger: 0.08 },
        { sel: '.proc-card', stagger: 0.1 },
        { sel: '.result-card', stagger: 0.12 },
        { sel: '.testimonial-card', stagger: 0.12 },
        { sel: '.faq-item', stagger: 0.05 },
        { sel: '.stat-block', stagger: 0.1 },
    ];
    cardGroups.forEach(({ sel, stagger }) => {
        const cards = gsap.utils.toArray(sel);
        // Group cards by parent so the stagger feels right
        const parents = new Map();
        cards.forEach(c => {
            const parent = c.parentElement;
            if (!parents.has(parent)) parents.set(parent, []);
            parents.get(parent).push(c);
        });
        parents.forEach((group) => {
            gsap.from(group, {
                opacity: 0,
                y: 40,
                duration: 0.9,
                ease: 'power3.out',
                stagger,
                scrollTrigger: {
                    trigger: group[0],
                    start: 'top 88%',
                    toggleActions: 'play none none reverse',
                }
            });
        });
    });

    /* ─── 6. Logos marquee — velocity reactive ─── */
    const logos = document.querySelector('.logos-slide');
    if (logos) {
        const tween = gsap.to(logos, {
            xPercent: -50,
            duration: 30,
            ease: 'none',
            repeat: -1,
        });
        ScrollTrigger.create({
            trigger: logos,
            start: 'top bottom',
            end: 'bottom top',
            onUpdate: (self) => {
                const v = Math.max(-3, Math.min(3, self.getVelocity() / 800));
                tween.timeScale(1 + Math.abs(v) * 1.5);
            },
        });
    }

    /* ─── 9. Scroll progress bar ─── */
    const sp = document.querySelector('.scroll-progress__fill');
    if (sp) {
        gsap.to(sp, {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
                trigger: document.documentElement,
                start: 'top top',
                end: 'bottom bottom',
                scrub: 0,
            }
        });
    }

    /* ─── 10. Footer mega text reveal ─── */
    const footerMega = document.querySelector('.footer-mega-text');
    if (footerMega) {
        gsap.from(footerMega, {
            y: '100%',
            ease: 'power3.out',
            scrollTrigger: {
                trigger: '.footer',
                start: 'top 80%',
                end: 'top 30%',
                scrub: 1,
            }
        });
    }

    /* ─── 11. Stats band — accent flash ─── */
    gsap.utils.toArray('.stat-block').forEach((block, i) => {
        if (block.classList.contains('stat-block--accent')) {
            gsap.from(block, {
                backgroundColor: 'transparent',
                scrollTrigger: {
                    trigger: block,
                    start: 'top 80%',
                    toggleActions: 'play none none reverse',
                }
            });
        }
    });

    window.addEventListener('load', () => ScrollTrigger.refresh());
})();

/* ══════════════════════════════════════════
   MAGNETIC BUTTONS + SPOTLIGHT + CURSOR
   ══════════════════════════════════════════ */

(function initMagnetic() {
    if (REDUCED || !HAS_HOVER || typeof gsap === 'undefined') return;
    document.querySelectorAll('.btn-xl, .nav-cta').forEach(btn => {
        const strength = 0.22;
        let rect;
        btn.addEventListener('mouseenter', () => { rect = btn.getBoundingClientRect(); });
        btn.addEventListener('mousemove', (e) => {
            if (!rect) rect = btn.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            gsap.to(btn, { x: x * strength, y: y * strength, duration: 0.4, ease: 'power3.out' });
        });
        btn.addEventListener('mouseleave', () => {
            gsap.to(btn, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
        });
    });
})();

/* Unified cursor-dot + spotlight loop. Idle when mouse not moving. */
(function initCursorAndSpotlight() {
    if (REDUCED || !HAS_HOVER) return;
    const dot = document.querySelector('.cursor-dot');
    const sp = document.querySelector('.spotlight');
    if (!dot && !sp) return;

    let tx = 0, ty = 0;          // target
    let cdx = 0, cdy = 0;        // dot current (faster)
    let spx = 0, spy = 0;        // spotlight current (slower)
    let visible = false, active = false;
    let running = false;
    let lastMove = 0;

    function onMove(e) {
        tx = e.clientX; ty = e.clientY;
        lastMove = performance.now();
        if (!visible && dot) { dot.classList.add('is-visible'); visible = true; }
        if (!active && sp) { sp.classList.add('is-active'); active = true; }
        if (!running) { running = true; requestAnimationFrame(tick); }
    }
    function onLeave() {
        if (dot) { dot.classList.remove('is-visible'); visible = false; }
        if (sp) { sp.classList.remove('is-active'); active = false; }
    }

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mouseleave', onLeave);

    function tick() {
        cdx += (tx - cdx) * 0.28;
        cdy += (ty - cdy) * 0.28;
        spx += (tx - spx) * 0.10;
        spy += (ty - spy) * 0.10;

        if (dot) dot.style.transform = `translate3d(${cdx}px, ${cdy}px, 0) translate(-50%, -50%)`;
        if (sp) {
            sp.style.setProperty('--mx', spx + 'px');
            sp.style.setProperty('--my', spy + 'px');
        }

        const dxd = Math.abs(tx - cdx), dyd = Math.abs(ty - cdy);
        const dxs = Math.abs(tx - spx), dys = Math.abs(ty - spy);
        const settled = dxd < 0.5 && dyd < 0.5 && dxs < 0.5 && dys < 0.5;
        const idle = performance.now() - lastMove > 300;

        if (settled && idle) {
            running = false; // pause loop until next mousemove
        } else {
            requestAnimationFrame(tick);
        }
    }

    if (dot) {
        const interactive = 'a, button, .faq-question, input, select, textarea, .bento-card, .result-card, .testimonial-card, .stat-block, .process-card';
        document.querySelectorAll(interactive).forEach(el => {
            el.addEventListener('mouseenter', () => dot.classList.add('is-hover'));
            el.addEventListener('mouseleave', () => dot.classList.remove('is-hover'));
        });
    }
})();
