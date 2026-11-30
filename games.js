/* The station arcade: Ghost Pong, Morse Echo, Needle Lock.
   Optional, closed by default, silent, and only runs after the player presses Start.
   Depends on lost.js (window.WLST) for translated text. */
(() => {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const t = () => window.WLST.t();
    const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const store = {
        get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
        set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* ignore */ } }
    };

    /* =========================================================
       1. GHOST PONG: you vs a ghost that is good, but not perfect
       ========================================================= */
    const pong = (() => {
        const cv = $('pong'),
            c = cv.getContext('2d');
        const W = cv.width,
            H = cv.height;
        const scoreEl = $('pongScore'),
            btn = $('pongStart');
        const PH = 52,
            PW = 8,
            PX = 14,
            R = 5,
            WIN = 5;
        let run = false,
            raf = 0,
            last = 0,
            started = false,
            over = false;
        let you = 0,
            ghost = 0,
            py = 0,
            gy = 0,
            bx = 0,
            by = 0,
            vx = 0,
            vy = 0,
            up = false,
            down = false;

        function serve(dir) {
            bx = W / 2;
            by = H / 2;
            vx = 220 * dir;
            vy = (Math.random() * 2 - 1) * 120;
        }

        function reset() {
            you = 0;
            ghost = 0;
            over = false;
            py = gy = H / 2 - PH / 2;
            serve(Math.random() < 0.5 ? 1 : -1);
        }

        function label() {
            btn.textContent = started ? t().again : t().start;
            let s = fmt(t().pongScore, { a: you, b: ghost });
            if (over) s += ' — ' + (you > ghost ? t().pongWin : t().pongLose);
            scoreEl.textContent = s;
        }

        function scored(dir) {
            if (you >= WIN || ghost >= WIN) {
                over = true;
                stop();
            } else serve(dir);
            label();
        }

        function hit(paddleY) {
            const off = (by - (paddleY + PH / 2)) / (PH / 2);
            vx = -Math.sign(vx) * Math.min(520, Math.abs(vx) * 1.07);
            vy = off * 230 + vy * 0.2;
        }

        function step(dt) {
            if (up) py -= 260 * dt;
            if (down) py += 260 * dt;
            py = clamp(py, 0, H - PH);

            // the ghost drifts toward the ball, never quite fast enough
            const target = (vx > 0 ? by : H / 2) - PH / 2;
            const speed = 150 + you * 14;
            gy += clamp(target - gy, -speed * dt, speed * dt);
            gy = clamp(gy, 0, H - PH);

            bx += vx * dt;
            by += vy * dt;
            if (by < R) {
                by = R;
                vy = Math.abs(vy);
            }
            if (by > H - R) {
                by = H - R;
                vy = -Math.abs(vy);
            }

            const gx = W - PX - PW;
            if (vx < 0 && bx - R <= PX + PW && bx - R > PX - 6 && by >= py - R && by <= py + PH + R) {
                bx = PX + PW + R;
                hit(py);
            }
            if (vx > 0 && bx + R >= gx && bx + R < gx + 10 && by >= gy - R && by <= gy + PH + R) {
                bx = gx - R;
                hit(gy);
            }

            if (bx < -10) {
                ghost++;
                scored(-1);
            } else if (bx > W + 10) {
                you++;
                scored(1);
            }
        }

        function draw() {
            c.fillStyle = '#060304';
            c.fillRect(0, 0, W, H);
            c.strokeStyle = 'rgba(241,230,214,.2)';
            c.lineWidth = 2;
            c.setLineDash([8, 10]);
            c.beginPath();
            c.moveTo(W / 2, 0);
            c.lineTo(W / 2, H);
            c.stroke();
            c.setLineDash([]);
            c.fillStyle = '#f1e6d6';
            c.fillRect(PX, py, PW, PH); // you
            c.fillStyle = 'rgba(241,230,214,.55)';
            c.fillRect(W - PX - PW, gy, PW, PH); // the ghost
            c.fillStyle = '#9dff7a';
            c.beginPath();
            c.arc(bx, by, R, 0, Math.PI * 2);
            c.fill();
        }

        function loop(ts) {
            if (!run) return;
            const dt = Math.min(0.033, (ts - last) / 1000);
            last = ts;
            step(dt);
            draw();
            if (run) raf = requestAnimationFrame(loop);
        }

        function start() {
            reset();
            started = true;
            run = true;
            cv.classList.add('playing');
            cv.focus({ preventScroll: true });
            last = performance.now();
            label();
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(loop);
        }

        function stop() {
            run = false;
            up = down = false;
            cancelAnimationFrame(raf);
            cv.classList.remove('playing');
        }

        cv.addEventListener('keydown', (e) => {
            if (!run) return;
            const k = e.key;
            if (k === 'ArrowUp' || k === 'w' || k === 'W') {
                up = true;
                e.preventDefault();
            } else if (k === 'ArrowDown' || k === 's' || k === 'S') {
                down = true;
                e.preventDefault();
            }
        });
        cv.addEventListener('keyup', (e) => {
            const k = e.key;
            if (k === 'ArrowUp' || k === 'w' || k === 'W') up = false;
            else if (k === 'ArrowDown' || k === 's' || k === 'S') down = false;
        });
        cv.addEventListener('blur', () => { up = down = false; });

        function pointer(e) {
            if (!run) return;
            const r = cv.getBoundingClientRect();
            py = clamp((e.clientY - r.top) * (H / r.height) - PH / 2, 0, H - PH);
        }
        cv.addEventListener('pointermove', pointer);
        cv.addEventListener('pointerdown', pointer);

        btn.addEventListener('click', start);
        reset();
        draw();
        label();
        return { stop, refresh: label };
    })();

    /* =========================================================
       2. MORSE ECHO: watch the lamp, repeat the pattern
       ========================================================= */
    const echo = (() => {
        const lamp = $('echoLamp'),
            statusEl = $('echoStatus'),
            bestEl = $('echoBest');
        const btn = $('echoStart'),
            dotB = $('echoDot'),
            dashB = $('echoDash'),
            panel = $('panel-echo');
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        let seq = [],
            pos = 0,
            phase = 'idle',
            run = 0,
            started = false;
        let best = Number(store.get('wlst-echo-best')) || 0;

        function setBtns(on) {
            dotB.disabled = !on;
            dashB.disabled = !on;
        }

        function label() {
            btn.textContent = started ? t().again : t().start;
            bestEl.textContent = best ? fmt(t().echoBest, { n: best }) : '';
        }

        async function show(id) {
            phase = 'show';
            setBtns(false);
            statusEl.textContent = t().echoWatch;
            await sleep(700);
            for (const s of seq) {
                if (id !== run) return;
                lamp.classList.add('on');
                await sleep(s ? 720 : 240);
                lamp.classList.remove('on');
                await sleep(280);
            }
            if (id !== run) return;
            phase = 'input';
            pos = 0;
            setBtns(true);
            statusEl.textContent = fmt(t().echoGo, { n: seq.length });
        }

        function finish() {
            phase = 'over';
            setBtns(false);
            statusEl.textContent = fmt(t().echoOver, { n: Math.max(0, seq.length - 1) });
            label();
        }

        function press(sym) {
            if (phase !== 'input') return;
            lamp.classList.add('on');
            setTimeout(() => lamp.classList.remove('on'), sym ? 300 : 120);
            if (sym !== seq[pos]) { finish(); return; }
            pos++;
            if (pos === seq.length) {
                phase = 'wait';
                setBtns(false);
                const n = seq.length;
                if (n > best) {
                    best = n;
                    store.set('wlst-echo-best', String(n));
                }
                label();
                statusEl.textContent = n === 5 ? t().echoSecret : fmt(t().echoNice, { n });
                const id = run;
                setTimeout(() => {
                    if (id !== run) return;
                    seq.push(Math.random() < 0.5 ? 0 : 1);
                    show(id);
                }, 1500);
            }
        }

        function start() {
            run++;
            started = true;
            seq = [Math.random() < 0.5 ? 0 : 1];
            label();
            show(run);
        }

        function stop() {
            run++;
            lamp.classList.remove('on');
            setBtns(false);
            if (phase !== 'over') {
                phase = 'idle';
                statusEl.textContent = '';
            }
        }

        dotB.addEventListener('click', () => press(0));
        dashB.addEventListener('click', () => press(1));
        btn.addEventListener('click', start);

        document.addEventListener('keydown', (e) => {
            if (phase !== 'input' || panel.hidden || !$('arcade').open) return;
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.key === '.' || e.key === 'z' || e.key === 'Z') press(0);
            else if (e.key === '-' || e.key === 'x' || e.key === 'X') press(1);
        });

        label();
        return { stop, refresh: label };
    })();

    /* =========================================================
       3. NEEDLE LOCK: stop the sweeping needle inside the zone
       ========================================================= */
    const needle = (() => {
        const zone = $('needleZone'),
            pin = $('needlePin');
        const statusEl = $('needleStatus'),
            scoreEl = $('needleScore');
        const btn = $('needleStart'),
            lockB = $('needleLock');
        const ROUNDS = 5;
        let run = false,
            raf = 0,
            t0 = 0,
            round = 0,
            total = 0,
            zc = 0.5,
            zw = 0.3,
            spd = 1,
            pos = 0.5,
            started = false;

        function label() {
            btn.textContent = started ? t().again : t().start;
            scoreEl.textContent = started ? fmt(t().needleScore, { n: total }) : '';
        }

        function setRound(prefix) {
            round++;
            zw = Math.max(0.08, 0.32 - (round - 1) * 0.06);
            zc = zw / 2 + 0.05 + Math.random() * (1 - zw - 0.1);
            spd = 0.9 + (round - 1) * 0.35;
            t0 = performance.now();
            zone.style.left = ((zc - zw / 2) * 100) + '%';
            zone.style.width = (zw * 100) + '%';
            statusEl.textContent = (prefix ? prefix + ' · ' : '') + fmt(t().needleRound, { n: round });
        }

        function loop(ts) {
            if (!run) return;
            pos = 0.5 - 0.5 * Math.cos(((ts - t0) / 1000) * spd * 2);
            pin.style.left = (pos * 100) + '%';
            raf = requestAnimationFrame(loop);
        }

        function lock() {
            if (!run) return;
            const off = Math.abs(pos - zc);
            const pts = off <= zw / 2 ? Math.round(100 - 50 * (off / (zw / 2))) : 0;
            total += pts;
            const msg = pts ? '+' + pts : t().needleMiss;
            if (round >= ROUNDS) {
                run = false;
                cancelAnimationFrame(raf);
                lockB.disabled = true;
                statusEl.textContent = fmt(t().needleDone, { n: total });
            } else {
                setRound(msg);
            }
            label();
        }

        function start() {
            round = 0;
            total = 0;
            started = true;
            run = true;
            lockB.disabled = false;
            setRound('');
            label();
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(loop);
            lockB.focus({ preventScroll: true }); // Space / Enter now lock the needle
        }

        function stop() {
            run = false;
            cancelAnimationFrame(raf);
            lockB.disabled = true;
        }

        btn.addEventListener('click', start);
        lockB.addEventListener('click', lock);
        label();
        return { stop, refresh: label };
    })();

    /* =========================================================
       Tabs + housekeeping
       ========================================================= */
    const tabs = Array.from(document.querySelectorAll('.tabs [role=tab]'));

    function stopAll() {
        pong.stop();
        echo.stop();
        needle.stop();
    }

    function select(i, focus) {
        stopAll();
        tabs.forEach((tb, j) => {
            const on = j === i;
            tb.setAttribute('aria-selected', String(on));
            tb.tabIndex = on ? 0 : -1;
            $(tb.getAttribute('aria-controls')).hidden = !on;
        });
        if (focus) tabs[i].focus();
    }
    tabs.forEach((tb, i) => {
        tb.addEventListener('click', () => select(i, false));
        tb.addEventListener('keydown', (e) => {
            let n = -1;
            if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
            else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
            else if (e.key === 'Home') n = 0;
            else if (e.key === 'End') n = tabs.length - 1;
            if (n >= 0) {
                e.preventDefault();
                select(n, true);
            }
        });
    });

    $('arcade').addEventListener('toggle', () => { if (!$('arcade').open) stopAll(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stopAll(); });
    document.addEventListener('wlst-lang', () => {
        pong.refresh();
        echo.refresh();
        needle.refresh();
    });
})();