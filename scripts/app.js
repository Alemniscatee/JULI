(() => {
    "use strict";

    const HEART_PATH = "M51,12.8c0-0.1-0.1-0.1-0.1-0.2c0,0.1-0.1,0.1-0.1,0.2C31-10.7,0,0.2,0,28.9c0,27.6,40.7,56.9,50.9,58.8c10.1-1.8,50.9-31.1,50.9-58.8C101.7,0.2,70.7-10.7,51,12.8z";
    const NS = "http://www.w3.org/2000/svg";

    const rand = (min, max) => Math.random() * (max - min) + min;
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const PETAL_COLORS = ["#ffffff", "#ffd0dd", "#ffb3cc", "#ffe9f0", "#ff9ccb", "#ffffff"];
    const FIREWORK_COLORS = ["#ffffff", "#ffd0dd", "#ff9ccb", "#ff6fae", "#ffe066", "#ffc078", "#c7b8ff"];
    const GRAVITY = 520;

    function createHeart(className) {
        const svg = document.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", "0 0 101.7 87.6");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("class", className);
        const path = document.createElementNS(NS, "path");
        path.setAttribute("d", HEART_PATH);
        svg.appendChild(path);
        return svg;
    }

    /* ---------- Corazones que aparecen al tocar ---------- */
    function spawnHeart(x, y, options = {}) {
        const heart = createHeart("burst-heart");
        heart.style.left = `${x}px`;
        heart.style.top = `${y}px`;
        heart.style.setProperty("--dx", `${options.dx ?? rand(-34, 34)}px`);
        heart.style.setProperty("--rise", `${options.rise ?? rand(46, 86)}px`);
        heart.style.setProperty("--rot", `${rand(-24, 24)}deg`);
        heart.style.setProperty("--dur", `${options.dur ?? rand(700, 1050)}ms`);
        heart.style.setProperty("--size", `${options.size ?? rand(12, 22)}px`);
        heart.style.fill = options.color ?? pick(["#ffffff", "#ffd0dd", "#ff9ccb", "#ff6fae", "#ffe9f0"]);
        heart.addEventListener("animationend", () => heart.remove());
        document.body.appendChild(heart);
    }

    window.addEventListener("pointerdown", (event) => {
        if (reduced) return;
        const target = event.target instanceof Element ? event.target : null;
        if (target && target.closest(".heart-button")) return;
        for (let i = 0; i < 3; i++) {
            spawnHeart(event.clientX + rand(-10, 10), event.clientY + rand(-10, 10));
        }
    }, { passive: true });

    function initPetals() {
        const layer = document.getElementById("petals");
        if (!layer) return;
        const count = reduced ? 6 : (window.innerWidth < 720 ? 16 : 22);
        const fragment = document.createDocumentFragment();
        for (let i = 0; i < count; i++) {
            const petal = document.createElement("span");
            petal.className = "petal-fall";
            petal.style.left = `${rand(0, 100)}%`;
            petal.style.setProperty("--w", `${rand(9, 17)}px`);
            petal.style.setProperty("--c", pick(PETAL_COLORS));
            petal.style.setProperty("--dur", `${rand(11, 21)}s`);
            petal.style.setProperty("--delay", `${rand(-21, 0)}s`);
            petal.style.setProperty("--drift", `${rand(-50, 50)}px`);
            fragment.appendChild(petal);
        }
        layer.appendChild(fragment);
    }

    /* ---------- Estrellas del cielo nocturno ---------- */
    function initStars() {
        const layer = document.getElementById("stars");
        if (!layer) return;
        const count = reduced ? 30 : (window.innerWidth < 720 ? 44 : 80);
        const fragment = document.createDocumentFragment();
        for (let i = 0; i < count; i++) {
            const star = document.createElement("span");
            star.className = "star";
            star.style.left = `${rand(0, 100)}%`;
            star.style.top = `${rand(0, 100)}%`;
            star.style.setProperty("--s", `${rand(1, 2.8)}px`);
            star.style.setProperty("--dur", `${rand(2.2, 5.5)}s`);
            star.style.setProperty("--delay", `${rand(-5.5, 0)}s`);
            fragment.appendChild(star);
        }
        layer.appendChild(fragment);
    }

    /* ---------- Fundido del fondo a noche al bajar ---------- */
    function initNightScroll() {
        const sky = document.querySelector(".night-sky");
        const heartsLayer = document.querySelector(".bg-hearts");
        let ticking = false;
        let last = -1;
        let skyPaused = null;
        let heartsPaused = null;

        const update = () => {
            ticking = false;
            const vh = window.innerHeight;
            const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
            const start = vh * 0.4;
            const end = Math.min(maxScroll, start + vh * 1.35);
            const progress = clamp((window.scrollY - start) / Math.max(1, end - start), 0, 1);
            const value = Math.round(progress * 1000) / 1000;
            if (value === last) return;
            last = value;

            if (sky) {
                sky.style.opacity = String(value);
                const pauseSky = value === 0;
                if (pauseSky !== skyPaused) {
                    skyPaused = pauseSky;
                    sky.classList.toggle("is-paused", pauseSky);
                }
            }
            if (heartsLayer) {
                const pauseHearts = value >= 0.98;
                if (pauseHearts !== heartsPaused) {
                    heartsPaused = pauseHearts;
                    heartsLayer.classList.toggle("is-paused", pauseHearts);
                }
            }
        };

        const onScroll = () => {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(update);
        };

        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll, { passive: true });
        update();
    }

    /* ---------- Pausa animaciones fuera de pantalla ---------- */
    function initPauseOffscreen() {
        if (!("IntersectionObserver" in window)) return;
        const targets = document.querySelectorAll(".cover, .section, .footer");
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                entry.target.classList.toggle("is-paused", !entry.isIntersecting);
            });
        }, { rootMargin: "140px 0px" });
        targets.forEach((target) => observer.observe(target));
    }

    /* ---------- 2027: fuegos artificiales y felicidad ---------- */
    function initYear() {
        const stage = document.getElementById("newyear");
        const canvas = document.getElementById("fireworks");
        if (!stage || !canvas || !canvas.getContext) return;
        const ctx = canvas.getContext("2d");

        let w = 0;
        let h = 0;
        let dpr = 1;
        let active = false;
        let hasLit = false;
        let rafId = null;
        let lastTime = 0;
        let nextLaunchAt = 0;
        let heartTimer = null;
        let sized = false;
        const rockets = [];
        const particles = [];

        function resize() {
            const rect = stage.getBoundingClientRect();
            const nextW = Math.max(1, rect.width);
            const nextH = Math.max(1, rect.height);
            const nextDpr = Math.min(window.devicePixelRatio || 1, nextW < 720 ? 1.5 : 2);
            if (sized && nextW === w && nextH === h && nextDpr === dpr) return;
            sized = true;
            dpr = nextDpr;
            w = nextW;
            h = nextH;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        function explode(x, y, baseColor) {
            const count = w < 720 ? Math.round(rand(30, 46)) : Math.round(rand(44, 68));
            const second = Math.random() < 0.5 ? pick(FIREWORK_COLORS) : null;
            for (let i = 0; i < count; i++) {
                const angle = (Math.PI * 2 * i) / count + rand(-0.08, 0.08);
                const speed = rand(70, 300) * (Math.random() < 0.3 ? 0.55 : 1);
                const life = rand(0.9, 1.7);
                particles.push({
                    x, y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    life, maxLife: life,
                    size: rand(1.6, 3.4),
                    color: second && Math.random() < 0.4 ? second : baseColor,
                    drag: rand(1.1, 2.0),
                    gravity: rand(0.65, 1),
                });
            }
            particles.push({
                x, y, vx: 0, vy: 0,
                life: 0.22, maxLife: 0.22,
                size: 26, color: baseColor,
                drag: 0, gravity: 0, flash: true,
            });
        }

        function spawnRocket() {
            const x = rand(w * 0.16, w * 0.84);
            const targetY = rand(h * 0.16, h * 0.5);
            const gravity = GRAVITY * 0.55;
            const vy = -Math.sqrt(2 * gravity * Math.max(60, h - targetY));
            rockets.push({ x, y: h + 6, vx: rand(-30, 30), vy, targetY, color: pick(FIREWORK_COLORS) });
        }

        function frame(now) {
            if (!active) return;
            const dt = Math.min((now - lastTime) / 1000 || 0.016, 0.033);
            lastTime = now;

            if (now >= nextLaunchAt) {
                spawnRocket();
                nextLaunchAt = now + (w < 720 ? rand(820, 1400) : rand(650, 1150));
            }

            // Borra suave para dejar estelas
            ctx.globalCompositeOperation = "destination-out";
            ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
            ctx.fillRect(0, 0, w, h);
            ctx.globalCompositeOperation = "lighter";

            for (let i = rockets.length - 1; i >= 0; i--) {
                const r = rockets[i];
                const px = r.x;
                const py = r.y;
                r.vy += GRAVITY * 0.55 * dt;
                r.x += r.vx * dt;
                r.y += r.vy * dt;

                ctx.globalAlpha = 1;
                ctx.strokeStyle = r.color;
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(px, py);
                ctx.lineTo(r.x, r.y);
                ctx.stroke();

                if (r.y <= r.targetY || r.vy >= 0) {
                    explode(r.x, r.y, r.color);
                    rockets.splice(i, 1);
                }
            }

            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.vy += GRAVITY * p.gravity * dt;
                const drag = Math.exp(-p.drag * dt);
                p.vx *= drag;
                p.vy *= drag;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.life -= dt;

                if (p.life <= 0) {
                    particles.splice(i, 1);
                    continue;
                }

                const a = Math.max(0, p.life / p.maxLife);
                ctx.fillStyle = p.color;
                if (p.flash) {
                    ctx.globalAlpha = a * 0.7;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size * (1 + (1 - a) * 2.2), 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.globalAlpha = a;
                    ctx.strokeStyle = p.color;
                    ctx.lineWidth = p.size;
                    ctx.beginPath();
                    ctx.moveTo(p.x - p.vx * dt * 1.6, p.y - p.vy * dt * 1.6);
                    ctx.lineTo(p.x, p.y);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            ctx.globalAlpha = 1;
            rafId = window.requestAnimationFrame(frame);
        }

        function dropHearts(count = 1) {
            if (document.hidden) return;
            const rect = stage.getBoundingClientRect();
            for (let i = 0; i < count; i++) {
                spawnHeart(
                    rect.left + rand(rect.width * 0.1, rect.width * 0.9),
                    rect.bottom - rand(16, 70),
                    {
                        rise: rand(150, 280),
                        dx: rand(-40, 40),
                        size: rand(12, 24),
                        dur: rand(1500, 2300),
                    }
                );
            }
        }

        function activate() {
            if (active) return;
            active = true;
            resize();

            if (!hasLit) {
                hasLit = true;
                stage.classList.add("is-lit");
            }

            if (reduced) return;

            lastTime = performance.now();
            nextLaunchAt = lastTime + 120;
            rafId = window.requestAnimationFrame(frame);
            heartTimer = window.setInterval(() => dropHearts(1), 950);
            dropHearts(2);
        }

        function deactivate() {
            active = false;
            if (rafId) window.cancelAnimationFrame(rafId);
            rafId = null;
            if (heartTimer) window.clearInterval(heartTimer);
            heartTimer = null;
            rockets.length = 0;
            particles.length = 0;
            ctx.globalCompositeOperation = "source-over";
            ctx.clearRect(0, 0, w, h);
        }

        stage.addEventListener("pointerdown", (event) => {
            if (!active) active = true;
            resize();
            if (reduced) return;
            const rect = stage.getBoundingClientRect();
            const x = clamp(event.clientX - rect.left, 10, w - 10);
            const y = clamp(event.clientY - rect.top, 10, h - 10);
            explode(x, y, pick(FIREWORK_COLORS));
            if (!rafId) {
                lastTime = performance.now();
                nextLaunchAt = lastTime + rand(500, 900);
                rafId = window.requestAnimationFrame(frame);
            }
            dropHearts(3);
        }, { passive: true });

        stage.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            if (!active) active = true;
            resize();
            if (!reduced) explode(rand(w * 0.25, w * 0.75), rand(h * 0.25, h * 0.6), pick(FIREWORK_COLORS));
            dropHearts(3);
        });

        window.addEventListener("resize", () => {
            if (active) resize();
        }, { passive: true });

        if ("IntersectionObserver" in window) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) activate();
                    else deactivate();
                });
            }, { threshold: 0.35 });
            observer.observe(stage);
        } else {
            activate();
        }
    }

    /* ---------- Corazón final ---------- */
    const heartButton = document.getElementById("heartButton");
    const finalCard = document.getElementById("finalCard");

    if (heartButton) {
        heartButton.addEventListener("click", () => {
            const isOpen = heartButton.classList.toggle("is-active");
            heartButton.setAttribute("aria-expanded", String(isOpen));
            if (finalCard) {
                finalCard.classList.toggle("is-open", isOpen);
            }

            if (isOpen && !reduced) {
                const rect = heartButton.getBoundingClientRect();
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;
                const total = 16;
                for (let i = 0; i < total; i++) {
                    const angle = (Math.PI * 2 * i) / total;
                    const dist = rand(60, 140);
                    spawnHeart(cx + Math.cos(angle) * 18, cy + Math.sin(angle) * 18, {
                        dx: Math.cos(angle) * dist,
                        rise: -Math.sin(angle) * dist + 20,
                        size: rand(14, 28),
                        dur: rand(900, 1500),
                    });
                }
            }
        });
    }

    /* ---------- Aparición con scroll ---------- */
    const revealItems = document.querySelectorAll(".reveal");
    revealItems.forEach((item) => {
        const delay = parseFloat(item.dataset.delay || "0");
        if (delay > 0) item.style.transitionDelay = `${delay}s`;
    });

    if ("IntersectionObserver" in window && !reduced) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const target = entry.target;
                const delay = parseFloat(target.dataset.delay || "0");
                target.classList.add("is-visible");
                observer.unobserve(target);
                window.setTimeout(() => {
                    target.style.transitionDelay = "";
                }, 1000 + delay * 1000);
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

        revealItems.forEach((item) => observer.observe(item));
    } else {
        revealItems.forEach((item) => item.classList.add("is-visible"));
    }

    initPetals();
    initStars();
    initNightScroll();
    initPauseOffscreen();
    initYear();
})();
