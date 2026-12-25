import { LOOK, isHoliday } from './config.js';

const COL = 6; // width of one snowbank column in px
const MAX_LITTER = 220;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const RADIUS = 140;
const PUSH = 0.8;
const MAX_GUST = 110; // CSS pixels per second
const FADE = 3; // about 95% of extra speed is gone after one second

// Move only pieces near the pointer (snow, petals, fireflies, leaves). A soft edge avoids a visible ring.
// Falling pieces keep falling when swept upwards; fireflies float, so they may rise as fast as they sink.
export function nudgeSnow(flake, x, y, dx, dy, maxSize = LOOK.winter.size[1], maxRise = 0.75 * flake.v) {
    const distance2 = (flake.x - x) ** 2 + (flake.y - y) ** 2;
    if (distance2 >= RADIUS ** 2) return;
    const depth = Math.min(1, flake.r / maxSize) ** 2;
    const strength = PUSH * depth * (1 - distance2 / RADIUS ** 2) ** 2;
    const vx = flake.vx + dx * strength;
    const vy = flake.vy + dy * strength * 0.3;
    const scale = MAX_GUST / Math.max(MAX_GUST, Math.hypot(vx, vy));
    flake.vx = vx * scale;
    const maxSink = MAX_GUST * 0.3;
    flake.vy = Math.max(-Math.min(maxRise, maxSink), Math.min(maxSink, vy * scale));
}

// Fireflies never land, so the mouse could sweep them away for good. Each one heads back to its own spot (px/s).
const homeward = (from, to) => Math.max(-25, Math.min(25, (to - from) / 4));

// The bank is a height map: one number per column.
export function makeBank(width) {
    const n = Math.ceil(width / COL) + 1;
    const base = new Float32Array(n);
    const cap = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
        const edge = (Math.abs(i / (n - 1) - 0.5) * 2) ** 3; // taller drifts at the sides
        base[i] = 24 + 7 * Math.sin(i * 0.09) + 4 * Math.sin(i * 0.23) + 30 * edge;
        cap[i] = base[i] + 40 + 10 * Math.sin(i * 0.05 + 2);
    }
    return { height: base, cap };
}

// A landing flake raises its column and, less and less, the neighbours.
export function deposit(bank, x, amount, spread = 4) {
    const centre = Math.round(x / COL);
    for (let k = -spread; k <= spread; k += 1) {
        const i = centre + k;
        if (i >= 0 && i < bank.height.length) {
            const rise = amount * (1 - Math.abs(k) / (spread + 1));
            bank.height[i] = Math.min(bank.cap[i], bank.height[i] + rise);
        }
    }
}

const heightAt = (bank, x) => bank.height[Math.max(0, Math.min(bank.height.length - 1, Math.round(x / COL)))];

function drawPiece(ctx, season, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    if (season === 'spring') { // petal
        ctx.moveTo(0, p.r);
        ctx.bezierCurveTo(-p.r, p.r * 0.2, -p.r * 0.7, -p.r, 0, -p.r * 0.55);
        ctx.bezierCurveTo(p.r * 0.7, -p.r, p.r, p.r * 0.2, 0, p.r);
    } else { // leaf
        ctx.moveTo(0, -p.r);
        ctx.quadraticCurveTo(p.r, -p.r * 0.2, 0, p.r);
        ctx.quadraticCurveTo(-p.r, -p.r * 0.2, 0, -p.r);
        ctx.moveTo(-0.6, p.r * 0.8);
        ctx.rect(-0.6, p.r * 0.8, 1.2, p.r * 0.5);
    }
    ctx.fill();
    ctx.restore();
}

export function createScene(canvas, { season, dark, reduced }) {
    const look = LOOK[season];
    const ctx = canvas.getContext('2d');
    if (!ctx) return { setDark() {}, destroy() {} };
    let theme = dark ? 'dark' : 'light';
    let w = 0;
    let h = 0;
    let bank;
    let bits = [];
    let litter = [];
    let frame = 0;
    let last = 0;
    let time = 0;

    const interactive = !reduced; // every season reacts to the cursor
    const maxRise = season === 'summer' ? Infinity : undefined;
    let previous = null;
    let latest = null;

    function resetPointer() {
        previous = latest = null;
    }

    function onPointer(event) {
        if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
        if (event.buttons) return resetPointer();
        const point = { x: event.offsetX, y: event.offsetY, t: event.timeStamp, id: event.pointerId };
        if (!latest || latest.id !== point.id || point.t - latest.t > 100) previous = point;
        latest = point;
    }

    const spawn = (anywhere) => ({
        x: rand(0, w),
        y: anywhere || season === 'summer' ? rand(0, h) : rand(-h * 0.15, -10),
        r: rand(...look.size),
        v: rand(...look.speed),
        vx: 0, vy: 0,
        phase: rand(0, 6.28),
        rot: rand(0, 6.28),
        spin: rand(-1.4, 1.4),
        color: pick(look[theme].bits),
    });

    function resize() {
        resetPointer();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const widthChanged = canvas.clientWidth !== w;
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        // Mobile browsers resize when the URL bar hides: keep the bank then.
        if (widthChanged) {
            bank = makeBank(w);
            // Keep the foreground low enough to leave the boat visible.
            for (let i = 0; i < bank.height.length; i++) {
                bank.height[i] *= 0.19;
                bank.cap[i] *= 0.19;
            }
            litter = [];
            const count = Math.min(look.max, Math.round((w * h) / look.area));
            bits = Array.from({ length: count }, () => spawn(true));
        }
    }

    function drawBank(color, lift, wave) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, h);
        bank.height.forEach((v, i) => ctx.lineTo(i * COL, h - v - lift - wave * Math.sin(i * 0.11)));
        ctx.lineTo(w + COL, h);
        ctx.fill();
    }

    function drawPine(x, size) {
        const ground = h - heightAt(bank, x) + 2;
        ctx.fillStyle = theme === 'dark' ? '#16382f' : '#2f6b55';
        for (let tier = 0; tier < 3; tier += 1) {
            const half = size * (0.42 - tier * 0.09);
            const bottom = ground - tier * size * 0.24;
            ctx.beginPath();
            ctx.moveTo(x - half, bottom);
            ctx.lineTo(x, bottom - size * 0.46);
            ctx.lineTo(x + half, bottom);
            ctx.fill();
        }
        if (!isHoliday()) return;
        ['#ff4d5e', '#ffd166', '#5ad1ff', '#ff4d5e', '#7dff9b', '#ffd166'].forEach((c, i) => {
            const half = size * (0.3 - i * 0.04);
            ctx.globalAlpha = reduced ? 1 : 0.55 + 0.45 * Math.sin(time * 3 + i * 1.7);
            ctx.fillStyle = c;
            ctx.beginPath();
            ctx.arc(x + (i % 2 ? half : -half), ground - size * (0.08 + i * 0.13), 2.4, 0, 6.29);
            ctx.fill();
        });
        ctx.globalAlpha = 1;
    }

    function drawGrass() {
        ctx.strokeStyle = look[theme].bank[1];
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x < w; x += 7) {
            const top = h - heightAt(bank, x) + 4;
            const len = 9 + ((x * 13) % 17);
            ctx.moveTo(x, top);
            ctx.quadraticCurveTo(x, top - len * 0.6, x + 5 * Math.sin(time + x * 0.03), top - len);
        }
        ctx.stroke();
    }

    function step(p, dt) {
        const wind = 14 * Math.sin(time * 0.23); // slow shared gusts
        p.phase += dt * 1.6;
        p.rot += p.spin * dt;
        p.x += (Math.sin(p.phase) * look.sway + (season === 'summer' ? 0 : wind)) * dt;
        if (season === 'summer') {
            p.home ??= { x: p.x, y: p.y };
            p.x += homeward(p.x, p.home.x) * dt;
            p.y += Math.cos(p.phase * 0.7) * p.v * dt;
            if (theme === 'dark') {
                p.y += homeward(p.y, p.home.y) * dt;
            } else { // by day they rise and start again from the ground
                p.y -= p.v * dt;
                if (p.y < -10) p.y = h;
            }
        } else {
            p.y += p.v * dt;
            const ground = h - heightAt(bank, p.x);
            if (p.y >= ground) {
                if (season === 'winter') {
                    deposit(bank, p.x, p.r * 0.3);
                } else {
                    litter.push({ ...p, depth: rand(0, 16), y: 0 });
                    if (litter.length > MAX_LITTER) litter.shift();
                    deposit(bank, p.x, 0.15);
                }
                Object.assign(p, spawn(false));
            }
        }
        if (season === 'summer') return; // they come home, so they never re-enter from the other side
        if (p.x < -12) p.x = w + 10;
        if (p.x > w + 12) p.x = -10;
    }

    function drawBit(p) {
        if (season === 'spring' || season === 'autumn') {
            drawPiece(ctx, season, p);
            return;
        }
        const glow = season === 'summer' && theme === 'dark';
        // slightly see-through on dark, so flakes behind white text don't fight it
        ctx.globalAlpha = glow ? 0.2 + 0.8 * Math.abs(Math.sin(p.phase)) : (theme === 'dark' ? 0.75 : 0.95);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.29);
        ctx.fill();
        if (glow) {
            ctx.globalAlpha *= 0.18;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 4, 0, 6.29);
            ctx.fill();
        } else if (season === 'winter' && theme === 'light') {
            ctx.strokeStyle = 'rgba(70,110,165,.45)'; // keeps white snow visible
            ctx.lineWidth = 0.8;
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }

    function draw(dt) {
        time += dt;
        // Coalesce high-frequency pointer events into one pass per frame.
        const moved = latest !== previous;
        const decay = interactive ? Math.exp(-FADE * dt) : 1;
        ctx.clearRect(0, 0, w, h);
        const [back, front] = look[theme].bank;
        drawBank(back, 9, 4);
        if (season === 'winter') {
            drawPine(w - 34, 50);
            drawPine(w - 65, 32);
        }
        drawBank(front, 0, 0);
        if (season === 'summer') drawGrass();
        litter.forEach((l) => drawPiece(ctx, season, { ...l, y: h - heightAt(bank, l.x) + l.depth }));
        bits.forEach((p) => {
            if (interactive) {
                if (moved) nudgeSnow(p, latest.x, latest.y, latest.x - previous.x, latest.y - previous.y, look.size[1], maxRise);
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vx *= decay;
                p.vy *= decay;
            }
            if (dt) step(p, dt);
            drawBit(p);
        });
        previous = latest;
    }

    function loop(now) {
        if (last && now - last < 32) { frame = requestAnimationFrame(loop); return; }
        const dt = Math.min(0.05, (now - (last || now)) / 1000); // no jump after a hidden tab
        last = now;
        draw(dt);
        frame = requestAnimationFrame(loop);
    }

    const onResize = () => {
        resize();
        if (reduced) draw(0);
    };
    if (interactive) {
        canvas.addEventListener('pointermove', onPointer, { passive: true });
        canvas.addEventListener('pointerleave', resetPointer);
        canvas.addEventListener('pointercancel', resetPointer);
    }
    resize();
    const observer = new ResizeObserver(onResize);
    observer.observe(canvas);
    if (reduced) draw(0);
    else frame = requestAnimationFrame(loop);

    return {
        setDark(value) { // recolour without losing the piled-up snow
            theme = value ? 'dark' : 'light';
            [...bits, ...litter].forEach((p) => { p.color = pick(look[theme].bits); });
            if (reduced) draw(0);
        },
        destroy() {
            cancelAnimationFrame(frame);
            observer.disconnect();
            canvas.removeEventListener('pointermove', onPointer);
            canvas.removeEventListener('pointerleave', resetPointer);
            canvas.removeEventListener('pointercancel', resetPointer);
        },
    };
}
