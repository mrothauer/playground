const MAX_ZAHL = 1e12;        // größte erlaubte Zahl
const MAX_SPANNE = 2e8;       // so viele Zahlen werden höchstens gesiebt
const MAX_ZEIT = 900;         // Millisekunden fürs Sieben (Rest bleibt fürs Anzeigen)
const MESSZEIT = 100;         // nach so vielen ms wird das Tempo des Geräts geschätzt
const SEGMENT = 1 << 20;      // so viele Zahlen werden auf einmal gesiebt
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
// Gesiebt wird nur der gewählte Bereich, Abschnitt für Abschnitt. Dafür braucht
// man nur die Primzahlen bis zur Wurzel der höchsten Zahl. Gespeichert werden
// nur die gefundenen Primzahlen, so bleibt der Speicher klein. Dauert es länger
// als MAX_ZEIT, hört das Sieb nach dem aktuellen Abschnitt auf.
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

function siebeBereich(von, bis, startZeit) {
    const basis = basisPrimzahlen(Math.floor(Math.sqrt(bis)));
    const primzahlen = [];
    const segment = new Uint8Array(SEGMENT);
    let bisGesiebt = von - 1;
    let tempo = null; // geschätzte Zahlen pro Sekunde auf diesem Gerät
    const siebStart = performance.now(); // ab hier zählt nur noch das eigentliche Sieben

    for (let a = von; a <= bis; a += SEGMENT) {
        const b = Math.min(a + SEGMENT - 1, bis);
        const laenge = b - a + 1;
        segment.fill(0, 0, laenge); // 1 = keine Primzahl
        for (let z = a; z <= Math.min(b, 1); z++) segment[z - a] = 1;

        for (const p of basis) {
            if (p * p > b) break;
            // erstes Vielfaches von p im Abschnitt, aber nicht kleiner als p*p
            let start = Math.max(p * p, Math.ceil(a / p) * p);
            let schritt = p;
            if (p > 2) {
                // gerade Vielfache hat die 2 schon gestrichen
                if (start % 2 === 0) start += p;
                schritt = 2 * p;
            }
            for (let j = start - a; j < laenge; j += schritt) segment[j] = 1;
        }
        for (let i = 0; i < laenge; i++) {
            if (!segment[i]) primzahlen.push(a + i);
        }
        bisGesiebt = b;

        const jetzt = performance.now();
        const vergangen = jetzt - startZeit;
        if (tempo === null && jetzt - siebStart >= MESSZEIT && b < bis) {
            // Tempo messen und daraus schätzen, wie weit das Gerät in der restlichen Zeit kommt
            tempo = (b - von + 1) / (jetzt - siebStart) * 1000;
            bis = Math.min(bis, b + Math.floor(tempo * (MAX_ZEIT - vergangen) / 1000));
        }
        if (vergangen > MAX_ZEIT * 1.2) break; // Sicherheitsnetz
    }
    return { primzahlen, bisGesiebt, tempo };
}

const startTime = performance.now();
const ergebnis = siebeBereich(niedrigsteZahl, hoechsteZahl, startTime);
const primzahlen = ergebnis.primzahlen;
const runtime = (performance.now() - startTime) / 1000;

if (ergebnis.bisGesiebt < hoechsteZahl) {
    hoechsteZahl = ergebnis.bisGesiebt;
    const bisText = hoechsteZahl.toLocaleString('de-DE');
    hinweise.push(ergebnis.tempo
        ? 'Dein Gerät schafft hier etwa ' + rundeSchoen(ergebnis.tempo) +
          ' Zahlen pro Sekunde, deshalb wurde nur bis ' + bisText + ' gerechnet.'
        : 'Nach einer Sekunde abgebrochen – gerechnet bis ' + bisText + '.');
    document.getElementById('hint').textContent = hinweise.join(' ');
    document.getElementById('hoechsteZahl').value = hoechsteZahl;
}

const anzahl = hoechsteZahl - niedrigsteZahl + 1;
const countPrimes = primzahlen.length;
const groesstePrimzahl = countPrimes ? primzahlen[countPrimes - 1] : null;

document.getElementById('statCount').textContent = countPrimes.toLocaleString('de-DE');
document.getElementById('statShare').textContent =
    (countPrimes / anzahl * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' %';
document.getElementById('statLargest').textContent =
    groesstePrimzahl === null ? '–' : groesstePrimzahl.toLocaleString('de-DE');
document.getElementById('statTime').textContent =
    runtime.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 3 }) + ' s';

function rundeSchoen(x) {
    if (x >= 1e6) return (x / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 0 }) + ' Mio.';
    return Math.round(x).toLocaleString('de-DE');
}

// Index der ersten Primzahl, die >= zahl ist
function ersterPrimIndexAb(zahl) {
    let lo = 0, hi = countPrimes;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (primzahlen[mid] < zahl) lo = mid + 1; else hi = mid;
    }
    return lo;
}

// ---------- Anzeige: wird beim Scrollen stückweise nachgeladen ----------
const grid = document.getElementById('grid');
const loadinfo = document.getElementById('loadinfo');
const toggle = document.getElementById('nurPrimzahlen');
let nurPrimzahlen = false;
try { nurPrimzahlen = localStorage.getItem('nurPrimzahlen') === '1'; } catch (e) {}
toggle.checked = nurPrimzahlen;

let angezeigt = 0;

// Spalten so breit machen, dass auch die längste Zahl hineinpasst
const zeichen = hoechsteZahl.toLocaleString('de-DE').length;
grid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(' + Math.max(64, zeichen * 7 + 12) + 'px, 1fr))';

function gesamt() {
    return nurPrimzahlen ? countPrimes : anzahl;
}

function zeigeMehr() {
    const ende = Math.min(angezeigt + BLOCK, gesamt());
    const fragment = document.createDocumentFragment();
    let pi = nurPrimzahlen ? angezeigt : ersterPrimIndexAb(niedrigsteZahl + angezeigt);
    for (let k = angezeigt; k < ende; k++) {
        let zahl, prim;
        if (nurPrimzahlen) {
            zahl = primzahlen[k];
            prim = true;
        } else {
            zahl = niedrigsteZahl + k;
            prim = primzahlen[pi] === zahl;
            if (prim) pi++;
        }
        const el = document.createElement('div');
        el.className = prim ? 'n p' : 'n';
        el.textContent = zahl.toLocaleString('de-DE');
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
