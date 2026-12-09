// Captures the presentation screenshots from the REAL application by replaying
// the live demo in headless Chrome (Chrome DevTools Protocol, no dependency).
//
// Usage (the app must run on a FRESH demo database, never on real data):
//   APP=http://127.0.0.1:8123 node tools/capture-screens.mjs
// Output: img/captures/*.png (2x pixel density, framed on the useful area),
//         plus full-page 1x previews in $FULL_DIR if set.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = process.env.APP || 'http://127.0.0.1:8123';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'img', 'captures');
const FULL = process.env.FULL_DIR || '';
const PORT = 9333;
mkdirSync(OUT, { recursive: true });
if (FULL) mkdirSync(FULL, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'lscap-'))}`,
    '--hide-scrollbars', '--disable-gpu', '--no-first-run', '--lang=fr-FR', 'about:blank'], { stdio: 'ignore' });

let ws; let id = 0; const pending = new Map(); const waiters = [];
async function connect() {
    for (let i = 0; i < 50; i++) {
        try {
            const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
            const page = list.find((t) => t.type === 'page');
            if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break; }
        } catch { /* not ready */ }
        await sleep(200);
    }
    await new Promise((r) => ws.addEventListener('open', r, { once: true }));
    ws.addEventListener('message', (e) => {
        const msg = JSON.parse(e.data);
        if (msg.id && pending.has(msg.id)) { const { res, rej } = pending.get(msg.id); pending.delete(msg.id); msg.error ? rej(new Error(msg.error.message)) : res(msg.result); }
        if (msg.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true });
        if (msg.method) waiters.slice().forEach((w) => { if (w.method === msg.method) { waiters.splice(waiters.indexOf(w), 1); w.res(msg.params); } });
    });
}
const send = (method, params = {}) => new Promise((res, rej) => { const n = ++id; pending.set(n, { res, rej }); ws.send(JSON.stringify({ id: n, method, params })); });
const once = (method, timeout = 15000) => new Promise((res, rej) => { const w = { method, res }; waiters.push(w); setTimeout(() => rej(new Error(`timeout ${method}`)), timeout); });

async function js(expr) {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`${expr.slice(0, 80)} → ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
    return r.result.value;
}
async function settle() { await js('document.fonts.ready.then(() => true)'); await sleep(350); }
async function go(path) { const load = once('Page.loadEventFired'); await send('Page.navigate', { url: APP + path }); await load; await settle(); }
// Run an action that makes the page navigate (form submit, link click).
async function nav(expr) { const load = once('Page.loadEventFired'); await js(expr); await load; await settle(); }
async function size(width, height, scale = 2, mobile = false) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile });
}

// Union of the elements' boxes, in page coordinates, with padding.
async function box(selectors, pad = 18) {
    return js(`(() => {
        const sels = ${JSON.stringify([].concat(selectors))};
        let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
        for (const s of sels) {
            const [css, text] = s.split(' >> ');
            const els = [...document.querySelectorAll(css)].filter((e) => !text || e.textContent.includes(text));
            if (!els.length) throw new Error('not found: ' + s);
            const r = els[0].getBoundingClientRect();
            x1 = Math.min(x1, r.left); y1 = Math.min(y1, r.top); x2 = Math.max(x2, r.right); y2 = Math.max(y2, r.bottom);
        }
        const p = ${pad};
        return { x: Math.max(0, x1 - p + scrollX), y: Math.max(0, y1 - p + scrollY), width: x2 - x1 + 2 * p, height: y2 - y1 + 2 * p };
    })()`);
}
async function shot(name, clip) {
    if (typeof clip === 'string' || Array.isArray(clip)) clip = await box(clip);
    else if (clip && clip.sel) clip = { ...(await box(clip.sel, clip.pad ?? 18)), ...(clip.override || {}) };
    if (FULL) {
        const full = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
        writeFileSync(join(FULL, `${name}.png`), Buffer.from(full.data, 'base64'));
    }
    const params = { format: 'png', captureBeyondViewport: true };
    if (clip) params.clip = { ...clip, scale: 1 };
    const r = await send('Page.captureScreenshot', params);
    writeFileSync(join(OUT, `${name}.png`), Buffer.from(r.data, 'base64'));
    console.log('saved', name, clip ? `${Math.round(clip.width)}x${Math.round(clip.height)}` : 'viewport');
}
const fill = (sel, value) => js(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) throw new Error('no ${sel}'); el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
const submit = (formSel) => nav(`document.querySelector(${JSON.stringify(formSel)}).requestSubmit()`);
async function login(email) { await go('/connexion'); await fill('input[name=email]', email); await fill('input[name=password]', 'password'); await submit('form[action$="/connexion"]'); }
async function logout() { await nav(`document.querySelector('form[action$="/deconnexion"]').submit()`); }

async function main() {
    await connect();
    await send('Page.enable'); await send('Runtime.enable');
    await size(1440, 900);

    // ---------------- Visitor ----------------
    await go('/');
    await shot('home', { x: 0, y: 0, width: 1440, height: 860 });
    await go('/?q=cahier');
    await shot('search', { sel: ['main'], pad: 0 });
    await go('/?family=BU&max_price=100&in_stock=1&sort=price_asc');
    await shot('filters', { sel: ['main'], pad: 0 });
    await shot('deck-filters', { sel: ['.filter-panel', '.chips', '.product-grid > :nth-child(2)'], pad: 16, override: { width: 756, height: 507 } }); // ends after the 2nd product column

    await go('/produits/Pr-000015');
    await shot('product-low', { sel: ['.product-detail'], pad: 16 });
    await shot('deck-product-low', { sel: ['.product-info'], pad: 16, override: { height: 412 } });
    // Add 2, then 1 more: the server refuses (stock = 2).
    await fill('.product-info form[data-add-to-cart] input[name=quantity]', '2');
    await js(`document.querySelector('.product-info form[data-add-to-cart]').requestSubmit()`); await sleep(1200);
    await go('/produits/Pr-000015'); // fresh page: the button no longer says "Ajouté"
    await js(`document.querySelector('.product-info form[data-add-to-cart] input[name=quantity]').removeAttribute('max')`);
    await fill('.product-info form[data-add-to-cart] input[name=quantity]', '1');
    await js(`document.querySelector('.product-info form[data-add-to-cart]').requestSubmit()`); await sleep(1200);
    await shot('stock-error', { sel: ['.product-info'], pad: 16 });
    await shot('deck-stock-error', { sel: ['.product-info'], pad: 16, override: { height: 412 } });

    // Cart: remove the label printer, add 3 notebooks.
    await go('/panier');
    await nav(`document.querySelector('form[action*="/panier/"] input[name=_method][value=DELETE]').form.submit()`);
    await go('/produits/Pr-000002');
    await fill('.product-info form[data-add-to-cart] input[name=quantity]', '3');
    await js(`document.querySelector('.product-info form[data-add-to-cart]').requestSubmit()`); await sleep(1200);
    await go('/panier');
    await shot('cart-guest', { sel: ['main'], pad: 0 });

    // Registration errors (server side).
    await go('/inscription');
    await fill('input[name=name]', 'Test'); await fill('input[name=email]', 'test@localhost');
    await fill('input[name=street]', '12, rue de la Liberté'); await fill('input[name=postal_code]', '46000'); await fill('input[name=city]', 'Safi');
    await fill('input[name=password]', 'abc'); await fill('input[name=password_confirmation]', 'abc');
    await nav(`document.querySelector('form[action$="/inscription"]').submit()`); // submit() skips the browser checks: the SERVER answers
    await shot('register-errors', { sel: ['.auth-box'], pad: 0 });
    await shot('deck-register', { sel: ['.auth-box'], pad: 0, override: { height: 528 } });

    // ---------------- Customer ----------------
    await login('client@larashop.test');
    await go('/panier');
    await shot('cart-discount', { sel: ['main'], pad: 0 });
    await shot('deck-cart-discount', { sel: ['.card >> Récapitulatif'], pad: 16 });
    await go('/commande');
    await shot('checkout', { sel: ['main'], pad: 0 });
    await submit('#checkout-form');
    await shot('checkout-error', { sel: ['main'], pad: 0 });
    await shot('deck-checkout-error', { sel: ['.card >> Condition de paiement'], pad: 14 });
    await js(`document.querySelector('input[name=payment_terms][value=T30]').checked = true`);
    await submit('#checkout-form');
    await shot('confirmation', { sel: ['main'], pad: 0 });
    const number = await js(`document.querySelector('h1')?.textContent.trim()`);
    console.log('new order page:', number);
    await go('/mes-commandes/Com-000002');
    await shot('tracking', { sel: ['main'], pad: 0 });
    await shot('deck-tracking', { sel: ['.page-head', '.tracker'], pad: 16 }); // title, buttons (no « Annuler ») and the 4 steps
    await go('/mes-commandes/Com-000018');
    await nav(`document.querySelector('form[action$="/annuler"]').submit()`);
    await shot('order-cancelled', { sel: ['main'], pad: 0 });
    await go('/mes-commandes');
    await shot('orders-history', { sel: ['main'], pad: 0 });
    await go('/mes-donnees');
    await shot('my-data', { sel: ['main'], pad: 0 });
    await shot('deck-my-data', { sel: ['.card >> Fichiers séparés'], pad: 12 });
    await go('/admin');
    await shot('forbidden-admin', { sel: ['main'], pad: 0 });
    await shot('deck-forbidden-admin', { sel: ['.error-page'], pad: 24, override: { x: 420, width: 600, height: 360 } });
    await go('/mes-commandes/Com-000017');
    await shot('forbidden-order', { sel: ['main'], pad: 0 });
    await shot('deck-forbidden-order', { sel: ['.error-page'], pad: 24, override: { x: 420, width: 600, height: 360 } });
    await go('/');
    await logout();

    // ---------------- Administrator ----------------
    await login('admin@larashop.test');
    await go('/admin');
    await shot('admin-dashboard', { sel: ['main'], pad: 0 });
    await shot('deck-admin-dashboard', { sel: ['.stats-grid', '.card >> Commandes récentes', '.card >> Stock faible'], pad: 16, override: { height: 438 } }); // ends on a row border
    await go('/admin/commandes?status=pending');
    await shot('admin-orders', { sel: ['main'], pad: 0 });
    await go('/admin/commandes/Com-000017');
    await shot('admin-order-show', { sel: ['main'], pad: 0 });
    await shot('deck-order-status', { sel: ['.card >> Mettre à jour'], pad: 14 });
    for (const status of ['preparing', 'shipped']) {
        await js(`document.querySelector('.status-form select[name=status]').value = '${status}'`);
        await nav(`document.querySelector('.status-form').submit()`);
    }
    await shot('admin-order-shipped', { sel: ['main'], pad: 0 });

    await go('/admin/produits/create');
    await fill('input[name=designation]', 'Taille-crayon métal'); await fill('input[name=unit_price]', 'abc');
    await js(`document.querySelector('select[name=family]').value = 'FO'`);
    await js(`document.querySelector('select[name=supplier_id]').selectedIndex = 1`);
    await fill('input[name=stock]', '20');
    await nav(`document.querySelector('form[enctype]').submit()`);
    await shot('admin-product-invalid', { sel: ['main'], pad: 0 });
    await shot('deck-product-form', { sel: ['form[enctype]'], pad: 12, override: { height: 600 } });
    await fill('input[name=unit_price]', '4,50');
    await nav(`document.querySelector('form[enctype]').submit()`);
    await shot('admin-product-created', { sel: ['main'], pad: 0 });
    // Delete the new product (never ordered → really deleted), then Pr-000001 (ordered → archived).
    await go('/admin/produits?q=Taille-crayon%20m%C3%A9tal');
    await nav(`[...document.querySelectorAll('form input[name=_method][value=DELETE]')][0].form.submit()`);
    await shot('admin-product-deleted', { sel: ['main'], pad: 0 });
    await go('/admin/produits?q=Pr-000001');
    await nav(`[...document.querySelectorAll('form input[name=_method][value=DELETE]')][0].form.submit()`);
    await shot('admin-archived', { sel: ['main'], pad: 0 });
    await go('/admin/produits?archived=archived');
    await nav(`[...document.querySelectorAll('form[action*="/restaurer"]')][0].submit()`);
    await shot('admin-restored', { sel: ['main'], pad: 0 });

    // Client discount 150: the browser blocks it; remove the HTML limit to show the SERVER refusing it too.
    await go('/admin/clients/1/edit');
    await shot('admin-client-edit', { sel: ['main'], pad: 0 });
    await js(`document.querySelector('input[name=special_discount]').removeAttribute('max')`);
    await fill('input[name=special_discount]', '150');
    await nav(`document.querySelector('main form[method=post]:not([action$="/deconnexion"])').submit()`);
    await shot('admin-discount-error', { sel: ['main'], pad: 0 });

    await go('/admin/produits?stock=low');
    await shot('admin-low-stock', { sel: ['main'], pad: 0 });
    await go('/admin/exports');
    await shot('admin-exports', { sel: ['main'], pad: 0 });
    await shot('deck-exports', { sel: ['main'], pad: 0, override: { height: 510 } }); // ends after « Produits et stock »
    await go('/');
    await logout();

    // ---------------- Phone ----------------
    await size(390, 844, 2, true);
    await go('/');
    await shot('mobile-catalog', { x: 0, y: 0, width: 390, height: 844 });
}

main().then(() => { chrome.kill(); process.exit(0); }, (e) => { console.error('FAILED:', e.message); chrome.kill(); process.exit(1); });
