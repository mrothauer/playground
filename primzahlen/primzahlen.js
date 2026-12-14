const MAX_ZAHL = 1e12;        // größte erlaubte Zahl
const MAX_SPANNE = 10000000;  // so viele Zahlen werden höchstens gesiebt
const BLOCK = 3000;           // so viele Kästchen werden pro Schritt angezeigt

// ---------- Hell/Dunkel ----------
const root = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
const SONNE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
const systemDunkel = window.matchMedia('(prefers-color-scheme: dark)');

function istDunkel() {
    return root.dataset.theme ? root.dataset.theme === 'dark' : systemDunkel.matches;
}
function zeigeThemeIcon() {
    themeToggle.innerHTML = istDunkel() ? SONNE : MOND;
}
themeToggle.addEventListener('click', () => {
    root.dataset.theme = istDunkel() ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    zeigeThemeIcon();
});
systemDunkel.addEventListener('change', zeigeThemeIcon);
zeigeThemeIcon();

// ---------- Eingaben ----------
const urlParams = new URLSearchParams(window.location.search);
const eingabeHoch = parseInt(urlParams.get('hoechsteZahl') ?? '50000', 10);
let niedrigsteZahl = parseInt(urlParams.get('niedrigsteZahl') ?? '30000', 10);
let hoechsteZahl = eingabeHoch;

if (isNaN(niedrigsteZahl) || niedrigsteZahl < 0) niedrigsteZahl = 0;
if (isNaN(hoechsteZahl) || hoechsteZahl < 0) hoechsteZahl = 0;
niedrigsteZahl = Math.min(niedrigsteZahl, MAX_ZAHL);
hoechsteZahl = Math.min(hoechsteZahl, MAX_ZAHL);
if (niedrigsteZahl > hoechsteZahl) {
    [niedrigsteZahl, hoechsteZahl] = [hoechsteZahl, niedrigsteZahl];
}

const hinweise = [];
if (eingabeHoch > MAX_ZAHL || niedrigsteZahl === MAX_ZAHL) {
    hinweise.push('Zahlen über ' + MAX_ZAHL.toLocaleString('de-DE') + ' werden nicht unterstützt.');
}
if (hoechsteZahl - niedrigsteZahl > MAX_SPANNE) {
    hoechsteZahl = niedrigsteZahl + MAX_SPANNE;
    hinweise.push('Der Bereich wurde auf ' + MAX_SPANNE.toLocaleString('de-DE') + ' Zahlen begrenzt.');
}
document.getElementById('hint').textContent = hinweise.join(' ');

document.getElementById('niedrigsteZahl').value = niedrigsteZahl;
document.getElementById('hoechsteZahl').value = hoechsteZahl;

// ---------- Segmentiertes Sieb des Eratosthenes ----------
// Gesiebt wird nur der Bereich [niedrigsteZahl, hoechsteZahl]. Dafür braucht man
// nur die Primzahlen bis zur Wurzel der höchsten Zahl. So bleibt der Speicher
// klein, auch wenn die Zahlen sehr groß sind.
function basisPrimzahlen(grenze) {
    const sieb = new Uint8Array(grenze + 1);
    const primes = [];
    for (let i = 2; i <= grenze; i++) {
        if (sieb[i]) continue;
        primes.push(i);
        for (let j = i * i; j <= grenze; j += i) sieb[j] = 1;
    }
    return primes;
}

function siebeBereich(von, bis) {
    const laenge = bis - von + 1;
    const zusammengesetzt = new Uint8Array(laenge); // 1 = keine Primzahl
    for (let z = von; z <= Math.min(bis, 1); z++) zusammengesetzt[z - von] = 1;

    for (const p of basisPrimzahlen(Math.floor(Math.sqrt(bis)))) {
        // erstes Vielfaches von p im Bereich, aber nicht kleiner als p*p
        let start = Math.max(p * p, Math.ceil(von / p) * p);
        let schritt = p;
        if (p > 2) {
            // gerade Vielfache hat die 2 schon gestrichen
            if (start % 2 === 0) start += p;
            schritt = 2 * p;
        }
        for (let j = start - von; j < laenge; j += schritt) zusammengesetzt[j] = 1;
    }
    return zusammengesetzt;
}

const startTime = performance.now();
const zusammengesetzt = siebeBereich(niedrigsteZahl, hoechsteZahl);
const anzahl = hoechsteZahl - niedrigsteZahl + 1;

const primzahlIndizes = [];
for (let i = 0; i < anzahl; i++) {
    if (!zusammengesetzt[i]) primzahlIndizes.push(i);
}
const countPrimes = primzahlIndizes.length;
const groesstePrimzahl = countPrimes ? niedrigsteZahl + primzahlIndizes[countPrimes - 1] : null;
const runtime = (performance.now() - startTime) / 1000;

document.getElementById('statCount').textContent = countPrimes.toLocaleString('de-DE');
document.getElementById('statShare').textContent =
    (countPrimes / anzahl * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' %';
document.getElementById('statLargest').textContent =
    groesstePrimzahl === null ? '–' : groesstePrimzahl.toLocaleString('de-DE');
document.getElementById('statTime').textContent =
    runtime.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 3 }) + ' s';

// ---------- Anzeige: wird beim Scrollen stückweise nachgeladen ----------
const grid = document.getElementById('grid');
const loadinfo = document.getElementById('loadinfo');
const toggle = document.getElementById('nurPrimzahlen');
let nurPrimzahlen = false;
try { nurPrimzahlen = localStorage.getItem('nurPrimzahlen') === '1'; } catch (e) {}
toggle.checked = nurPrimzahlen;

let angezeigt = 0;

function gesamt() {
    return nurPrimzahlen ? countPrimes : anzahl;
}

function zeigeMehr() {
    const ende = Math.min(angezeigt + BLOCK, gesamt());
    const fragment = document.createDocumentFragment();
    for (let k = angezeigt; k < ende; k++) {
        const i = nurPrimzahlen ? primzahlIndizes[k] : k;
        const el = document.createElement('div');
        el.className = zusammengesetzt[i] ? 'n' : 'n p';
        el.textContent = (niedrigsteZahl + i).toLocaleString('de-DE');
        fragment.appendChild(el);
    }
    grid.appendChild(fragment);
    angezeigt = ende;
    loadinfo.textContent = angezeigt < gesamt()
        ? angezeigt.toLocaleString('de-DE') + ' von ' + gesamt().toLocaleString('de-DE') +
          ' angezeigt – weiter scrollen lädt mehr'
        : '';
}

function neuAnzeigen() {
    grid.textContent = '';
    angezeigt = 0;
    zeigeMehr();
}

let endeSichtbar = false;
function ladeSolangeSichtbar() {
    if (endeSichtbar && angezeigt < gesamt()) {
        zeigeMehr();
        requestAnimationFrame(ladeSolangeSichtbar);
    }
}
const beobachter = new IntersectionObserver((eintraege) => {
    endeSichtbar = eintraege[0].isIntersecting;
    ladeSolangeSichtbar();
}, { rootMargin: '800px' });
beobachter.observe(document.getElementById('more'));

toggle.addEventListener('change', () => {
    nurPrimzahlen = toggle.checked;
    try { localStorage.setItem('nurPrimzahlen', nurPrimzahlen ? '1' : '0'); } catch (e) {}
    neuAnzeigen();
});

neuAnzeigen();
