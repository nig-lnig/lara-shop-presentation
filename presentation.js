/*
 * Lara-Shop — diaporama de 2 heures (un seul présentateur).
 * Aucun serveur ni build : ouvrir index.html dans Chrome, Edge ou Firefox.
 *
 * Touches : → / Espace (suivante), ← (précédente), Début / Fin,
 *           P ouvre script.html (le texte à dire) dans une fenêtre séparée, sur VOTRE écran ;
 *             cette fenêtre suit automatiquement la diapositive affichée,
 *           T démarre / met en pause le chronomètre de script.html, F plein écran,
 *           un numéro puis Entrée (ex. 2 3 Entrée) ou un clic sur le compteur : aller à une diapositive.
 * En plein écran, la diapositive occupe tout l'écran ; une petite barre (← n / N → et
 * « quitter ») apparaît seulement quand la souris bouge, sans le bouton Script.
 * index.html?check : contrôle de mise en page (diapositives qui débordent, images coupées).
 *
 * Chaque <section class="slide"> porte :
 *   data-part="1..10"  data-section="Nom de la partie"  data-min="2" (minutes prévues).
 * Le texte à dire n'est PAS dans ce fichier : il est dans script.html.
 */
(() => {
    document.documentElement.classList.add('js');

    document.addEventListener('DOMContentLoaded', () => {
        const slides = [...document.querySelectorAll('.slide')];
        const parts = Math.max(...slides.map((s) => Number(s.dataset.part) || 0));

        // Footer of every slide.
        slides.forEach((slide, i) => {
            const footer = document.createElement('div');
            footer.className = 'slide-footer';
            const part = slide.dataset.part ? `Partie ${slide.dataset.part} / ${parts} · ` : '';
            footer.innerHTML = `<span class="brand"><span class="brand-mark" aria-hidden="true">L</span> Lara-Shop</span>
                <span>${part}${slide.dataset.section || ''}</span><span>${i + 1} / ${slides.length}</span>`;
            slide.append(footer);
            slide.setAttribute('aria-label', `Diapositive ${i + 1} sur ${slides.length}`);
        });

        // ------------------------------------------------------------------
        // Check mode (index.html?check): maintenance aid. Lists the slides whose
        // content goes below the footer line and the screenshots that get cut.
        // ------------------------------------------------------------------
        if (new URLSearchParams(location.search).has('check')) {
            document.querySelector('.deck').style.transform = 'none';
            window.addEventListener('load', () => {
                const report = [];
                slides.forEach((slide, i) => {
                    slides.forEach((s) => s.classList.toggle('is-active', s === slide));
                    const box = slide.getBoundingClientRect();
                    let bottom = 0; let right = 0;
                    slide.querySelectorAll('*').forEach((el) => {
                        if (el.closest('.slide-footer') || el.classList.contains('hero-img')) return;
                        const r = el.getBoundingClientRect();
                        if (!r.width || !r.height) return;
                        bottom = Math.max(bottom, r.bottom - box.top);
                        right = Math.max(right, r.right - box.left);
                    });
                    if (bottom > 652 || right > 1210) report.push(`OVERFLOW slide ${i + 1}: bottom ${Math.round(bottom)} right ${Math.round(right)}`);
                    // Code blocks whose long lines wrap (harder to read on a projector).
                    slide.querySelectorAll('pre.code').forEach((pre) => {
                        const cs = getComputedStyle(pre);
                        const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5;
                        const inner = pre.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
                        const shown = Math.round(inner / lh);
                        const written = pre.textContent.replace(/\n$/, '').split('\n').length;
                        if (shown > written) report.push(`WRAP slide ${i + 1}: ${written} lines shown on ${shown}`);
                    });
                    slide.querySelectorAll('img').forEach((img) => {
                        if (!img.naturalWidth) { report.push(`BROKEN slide ${i + 1}: ${img.getAttribute('src')}`); return; }
                        const fit = getComputedStyle(img).objectFit;
                        const shown = img.clientWidth / img.clientHeight; const real = img.naturalWidth / img.naturalHeight;
                        const kept = fit === 'cover' ? Math.min(shown / real, real / shown) : 1;
                        const scale = Math.min(img.clientWidth / img.naturalWidth, img.clientHeight / img.naturalHeight);
                        report.push(`IMG slide ${i + 1}: ${img.getAttribute('src')} ${img.naturalWidth}x${img.naturalHeight} box ${img.clientWidth}x${img.clientHeight} kept ${Math.round(kept * 100)}% scale ${scale.toFixed(2)}`);
                    });
                });
                const pre = document.createElement('pre');
                pre.id = 'check-report';
                pre.textContent = report.join('\n');
                document.body.append(pre);
            });
            return;
        }

        // ------------------------------------------------------------------
        // Slideshow mode
        // ------------------------------------------------------------------
        const viewport = document.querySelector('.viewport');
        const deck = document.querySelector('.deck');
        const counter = document.querySelector('.counter');
        const label = document.querySelector('.section-label');
        const progress = document.querySelector('.progress');
        const prevBtn = document.querySelector('[data-prev]');
        const nextBtn = document.querySelector('[data-next]');
        const scriptBtn = document.querySelector('[data-script]');
        let current = 0;
        let scriptWin = null; // script.html opened with P (another window, on the presenter's screen)

        const fit = () => {
            const scale = Math.min(viewport.clientWidth / 1280, viewport.clientHeight / 720) * (document.fullscreenElement ? 1 : 0.97);
            deck.style.transform = `translate(-50%, -50%) scale(${scale})`;
        };

        // Tell script.html which slide is on screen. postMessage works even between
        // two local files (file://), where the windows cannot read each other directly.
        const tellScript = (message) => {
            if (scriptWin && !scriptWin.closed) scriptWin.postMessage({ larashop: true, ...message }, '*');
        };

        const openScript = () => {
            if (scriptWin && !scriptWin.closed) { scriptWin.focus(); tellScript({ slide: current + 1 }); return; }
            scriptWin = window.open(`script.html#s${current + 1}`, 'larashop-script', 'width=900,height=900');
            if (!scriptWin) alert('Le navigateur a bloqué la fenêtre : autorisez les fenêtres surgissantes, ou ouvrez script.html à la main.');
        };

        const show = (index) => {
            current = Math.max(0, Math.min(slides.length - 1, index));
            slides.forEach((slide, i) => {
                slide.classList.toggle('is-active', i === current);
                slide.setAttribute('aria-hidden', i === current ? 'false' : 'true');
                slide.inert = i !== current;
            });
            const slide = slides[current];
            counter.innerHTML = `<b>${current + 1}</b> / ${slides.length}`;
            label.textContent = `${slide.dataset.part ? 'Partie ' + slide.dataset.part + ' · ' : ''}${slide.dataset.section || ''}`;
            progress.style.width = `${((current + 1) / slides.length) * 100}%`;
            prevBtn.disabled = current === 0;
            nextBtn.disabled = current === slides.length - 1;
            tellScript({ slide: current + 1 });
            if (location.hash !== `#${current + 1}`) history.replaceState(null, '', `#${current + 1}`);
        };

        // ---- Go to a slide by number: click the counter, or type the digits then Enter.
        const gotoInput = document.querySelector('.goto');
        gotoInput.max = slides.length;
        const openGoto = () => {
            counter.hidden = true; gotoInput.hidden = false;
            gotoInput.value = ''; gotoInput.placeholder = `1 – ${slides.length}`; gotoInput.focus();
        };
        const closeGoto = () => { gotoInput.hidden = true; counter.hidden = false; };
        gotoInput.addEventListener('keydown', (event) => {
            event.stopPropagation();
            if (event.key === 'Enter') { const n = parseInt(gotoInput.value, 10); if (n) show(n - 1); closeGoto(); }
            if (event.key === 'Escape') closeGoto();
        });
        gotoInput.addEventListener('blur', closeGoto);
        let typed = ''; let typedTimer = null;

        // ---- Full screen: the slide takes the whole screen; a small pager shows on mouse move.
        const root = document.documentElement;
        const fsBtn = document.querySelector('[data-fullscreen]');
        let idle = null;
        const wake = () => {
            if (!document.fullscreenElement) return;
            root.classList.add('controls-visible'); root.classList.remove('hide-cursor');
            clearTimeout(idle);
            idle = setTimeout(() => {
                if (document.querySelector('.controls:hover')) return wake();
                root.classList.remove('controls-visible'); root.classList.add('hide-cursor');
            }, 2200);
        };
        document.addEventListener('fullscreenchange', () => {
            const on = Boolean(document.fullscreenElement);
            root.classList.toggle('is-fullscreen', on);
            root.classList.remove('controls-visible', 'hide-cursor');
            fsBtn.setAttribute('aria-label', on ? 'Quitter le plein écran' : 'Plein écran');
            fsBtn.title = on ? 'Quitter le plein écran (F ou Échap)' : 'Plein écran (F)';
            if (on) { root.classList.add('hide-cursor'); fsBtn.blur(); }
            requestAnimationFrame(fit);
        });
        document.addEventListener('mousemove', wake);

        function onKey(event) {
            if (event.target.closest?.('button, a') && (event.key === ' ' || event.key === 'Enter')) return;
            const key = event.key;
            if (/^[0-9]$/.test(key)) {             // 2, 3, Enter -> slide 23
                typed = (typed + key).slice(-3); clearTimeout(typedTimer);
                typedTimer = setTimeout(() => { typed = ''; }, 1500);
                return;
            }
            if (key === 'Enter' && typed) { show(parseInt(typed, 10) - 1); typed = ''; return; }
            if (['ArrowRight', 'PageDown', ' '].includes(key)) { event.preventDefault(); show(current + 1); }
            else if (['ArrowLeft', 'PageUp'].includes(key)) { event.preventDefault(); show(current - 1); }
            else if (key === 'Home') show(0);
            else if (key === 'End') show(slides.length - 1);
            else if (key === 'p' || key === 'P') openScript();
            else if (key === 't' || key === 'T') tellScript({ timer: 'toggle' });
            else if (key === 'f' || key === 'F') fsBtn.click();
        }

        // script.html can drive the deck too (its ← / → buttons and keys).
        window.addEventListener('message', (event) => {
            const data = event.data || {};
            if (!data.larashop) return;
            if (event.source && event.source !== window) scriptWin = event.source;
            if (data.go === 'next') show(current + 1);
            if (data.go === 'prev') show(current - 1);
            if (Number.isInteger(data.goto)) show(data.goto - 1);
            if (data.hello) tellScript({ slide: current + 1 });
        });

        prevBtn.addEventListener('click', () => show(current - 1));
        nextBtn.addEventListener('click', () => show(current + 1));
        counter.addEventListener('click', openGoto);
        scriptBtn.addEventListener('click', openScript);
        fsBtn.addEventListener('click', () => {
            if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen?.();
        });
        document.addEventListener('keydown', onKey);
        window.addEventListener('resize', fit);
        window.addEventListener('hashchange', () => show(Number(location.hash.slice(1)) - 1 || 0));

        fit();
        show(Number(location.hash.slice(1)) - 1 || 0);
    });
})();
