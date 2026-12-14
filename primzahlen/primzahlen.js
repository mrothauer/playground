const MAX_ANZEIGE = 100000; // so viele Zahlen werden höchstens angezeigt

const urlParams = new URLSearchParams(window.location.search);
let niedrigsteZahl = parseInt(urlParams.get('niedrigsteZahl') ?? '30000', 10);
let hoechsteZahl = parseInt(urlParams.get('hoechsteZahl') ?? '50000', 10);

if (isNaN(niedrigsteZahl) || niedrigsteZahl < 0) niedrigsteZahl = 0;
if (isNaN(hoechsteZahl) || hoechsteZahl < 0) hoechsteZahl = 0;
if (niedrigsteZahl > hoechsteZahl) {
    [niedrigsteZahl, hoechsteZahl] = [hoechsteZahl, niedrigsteZahl];
}

const hinweis = document.getElementById('hint');
if (hoechsteZahl - niedrigsteZahl + 1 > MAX_ANZEIGE) {
    hoechsteZahl = niedrigsteZahl + MAX_ANZEIGE - 1;
    hinweis.textContent = 'Der Bereich wurde auf ' + MAX_ANZEIGE.toLocaleString('de-DE') +
        ' Zahlen begrenzt, damit der Browser flüssig bleibt.';
}

document.getElementById('niedrigsteZahl').value = niedrigsteZahl;
document.getElementById('hoechsteZahl').value = hoechsteZahl;

const startTime = performance.now();

// Sieb des Eratosthenes
const sieve = new Uint8Array(hoechsteZahl + 1).fill(1);
sieve[0] = 0;
if (hoechsteZahl >= 1) sieve[1] = 0;
for (let i = 2; i * i <= hoechsteZahl; i++) {
    if (sieve[i]) {
        for (let j = i * i; j <= hoechsteZahl; j += i) {
            sieve[j] = 0;
        }
    }
}

function isPrime(zahl) {
    return sieve[zahl] === 1;
}

// Zahlen anzeigen
const grid = document.getElementById('grid');
const fragment = document.createDocumentFragment();
let countPrimes = 0;
let groesstePrimzahl = null;

for (let zahl = niedrigsteZahl; zahl <= hoechsteZahl; zahl++) {
    const el = document.createElement('div');
    el.className = 'n';
    el.textContent = zahl.toLocaleString('de-DE');
    if (isPrime(zahl)) {
        el.classList.add('p');
        countPrimes++;
        groesstePrimzahl = zahl;
    }
    fragment.appendChild(el);
}
grid.appendChild(fragment);

const runtime = (performance.now() - startTime) / 1000;
const anzahl = hoechsteZahl - niedrigsteZahl + 1;

document.getElementById('statCount').textContent = countPrimes.toLocaleString('de-DE');
document.getElementById('statShare').textContent =
    (countPrimes / anzahl * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' %';
document.getElementById('statLargest').textContent =
    groesstePrimzahl === null ? '–' : groesstePrimzahl.toLocaleString('de-DE');
document.getElementById('statTime').textContent =
    runtime.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' s';

// Umschalter "Nur Primzahlen"
const toggle = document.getElementById('nurPrimzahlen');
toggle.checked = localStorage.getItem('nurPrimzahlen') === '1';
grid.classList.toggle('only-primes', toggle.checked);
toggle.addEventListener('change', () => {
    grid.classList.toggle('only-primes', toggle.checked);
    localStorage.setItem('nurPrimzahlen', toggle.checked ? '1' : '0');
});
