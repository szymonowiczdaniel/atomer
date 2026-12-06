(() => {
  // true = „zelazo” zaliczy „Żelazo”; false = polskie znaki są wymagane
  const IGNORE_DIACRITICS = true;

  const $ = (id) => document.getElementById(id);
  const counterEl = $('counter');
  const questEl = $('quest');
  const questWrap = $('questWrap');
  const numberEl = $('atomicNumber');
  const massEl = $('atomicMass');
  const symbolEl = $('symbol');
  const messageEl = $('message');
  const form = $('answerForm');
  const input = $('answer');
  const sendBtn = $('send');
  const newGameBtn = $('newGame');

  let pool = [];        // pierwiastki jeszcze niewylosowane w tej grze
  let current = null;   // bieżący pierwiastek
  let correct = 0;      // liczba poprawnych odpowiedzi
  let questionNo = 0;   // numer pytania

  // --- kolory ---
  const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mix = (hex, target, t) => {
    const [r, g, b] = hexToRgb(hex);
    const [tr, tg, tb] = target === 'white' ? [255, 255, 255] : [0, 0, 0];
    return `rgb(${Math.round(r + (tr - r) * t)}, ${Math.round(g + (tg - g) * t)}, ${Math.round(b + (tb - b) * t)})`;
  };

  function applyCategoryColors(category) {
    const c = CATEGORIES[category].color;
    // fill: jaśniejszy narożnik → kolor kategorii → przyciemnienie (jak w Figmie: 135°)
    questEl.style.setProperty('--fill',
      `linear-gradient(135deg, ${mix(c, 'white', 0.35)} 0%, ${c} 55%, ${mix(c, 'black', 0.25)} 100%)`);
    // stroke: odwrotny gradient – efekt fazowanej ramki
    questEl.style.setProperty('--stroke',
      `linear-gradient(135deg, ${mix(c, 'white', 0.6)} 0%, ${mix(c, 'black', 0.35)} 100%)`);
    questEl.style.setProperty('--ink', '#fff');
  }

  // --- formatowanie ---
  function formatMass(mass) {
    if (typeof mass === 'string') return mass; // np. "(98)"
    return (Math.round(mass * 1000) / 1000).toLocaleString('pl-PL', { maximumFractionDigits: 3 });
  }

  function normalize(text) {
    let s = text.trim().toLocaleLowerCase('pl-PL').replace(/\s+/g, ' ');
    if (IGNORE_DIACRITICS) {
      s = s.replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '');
    }
    return s;
  }

  // --- przebieg gry ---
  function setInputEnabled(on) {
    if (!on) input.blur();
    input.disabled = !on;
    input.readOnly = false;
    sendBtn.disabled = !on;
    if (on) input.focus();
    input.dispatchEvent(new Event('kbcheck'));   // odśwież tryb klawiatury (wyłączone pole nie zgłasza blur)
  }

  // blokada na czas animacji: pole tylko do odczytu zamiast wyłączonego –
  // zostaje fokus, więc klawiatura na telefonie się nie chowa
  function lockInput() {
    input.readOnly = true;
    sendBtn.disabled = true;
  }

  function showMessage(html, isError) {
    messageEl.innerHTML = html;
    messageEl.classList.toggle('error', !!isError);
    messageEl.hidden = false;
    questWrap.hidden = true;
  }

  // --- animacje karty ---
  let busy = false; // trwa animacja – blokada wysyłania i NOWA GRA

  function playAnimation(cls) {
    return new Promise((resolve) => {
      questWrap.classList.remove('slide-in', 'slide-out');
      void questWrap.offsetWidth; // restart animacji
      questWrap.addEventListener('animationend', function done(e) {
        if (e.target !== questWrap) return;
        questWrap.removeEventListener('animationend', done);
        resolve();
      });
      questWrap.classList.add(cls);
    });
  }

  // karta wyjeżdża w lewo (jeśli jest widoczna)
  async function slideOut() {
    if (questWrap.hidden) return;
    await playAnimation('slide-out');
    questWrap.hidden = true;
    questWrap.classList.remove('slide-out');
  }

  function nextQuestion() {
    if (pool.length === 0) {
      showMessage(`Brawo! Znasz wszystkie pierwiastki.<br>Odpowiedziałeś prawidłowo na
        <span class="highlight">${correct}</span> pytań.`);
      setInputEnabled(false);
      current = null;
      return;
    }
    current = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    questionNo += 1;
    counterEl.textContent = questionNo;

    numberEl.textContent = current.z;
    massEl.textContent = formatMass(current.mass);
    symbolEl.textContent = current.symbol;
    applyCategoryColors(current.category);

    messageEl.hidden = true;
    questWrap.hidden = false;
    playAnimation('slide-in'); // wjazd z prawej z odbiciem

    input.value = '';
    setInputEnabled(true);
  }

  async function newGame() {
    if (busy) return;
    busy = true;
    setInputEnabled(false);
    await slideOut();
    pool = ELEMENTS.slice();
    correct = 0;
    questionNo = 0;
    nextQuestion();
    busy = false;
  }

  async function submitAnswer() {
    if (!current || busy) return;
    const given = normalize(input.value);
    if (!given) { input.focus(); return; }

    busy = true;
    lockInput();
    const el = current;
    const isCorrect = given === normalize(el.name);
    current = null;

    await slideOut();

    if (isCorrect) {
      correct += 1;
      nextQuestion();
    } else {
      showMessage(`Tym razem popełniłeś błąd.<br>
        Prawidłowa odpowiedź to: <span class="highlight">${el.name}</span> (${el.symbol}).<br>
        Odpowiedziałeś prawidłowo na <span class="highlight">${correct}</span>.`, true);
      setInputEnabled(false);
    }
    busy = false;
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); submitAnswer(); });
  newGameBtn.addEventListener('click', newGame);

  // --- efekt 3D: przechylanie za kursorem + delikatne unoszenie ---
  const MAX_TILT = 9;        // maks. kąt przechylenia [deg]
  const FLOAT_AMP = 6;       // amplituda unoszenia [px]
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const target = { x: 0, y: 0 };  // -1..1, pozycja kursora względem środka karty
  const state = { x: 0, y: 0 };

  function onPointer(clientX, clientY) {
    const r = questEl.getBoundingClientRect();
    if (!r.width) return;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    // normalizacja do połowy okna – ruch w dowolnym miejscu ekranu przechyla kartę
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    target.x = clamp((clientX - cx) / (window.innerWidth / 2));
    target.y = clamp((clientY - cy) / (window.innerHeight / 2));
  }

  // --- żyroskop (telefon): przechylenie telefonu przechyla kartę ---
  const GYRO_RANGE = 20;     // ile stopni przechylenia telefonu daje pełne przechylenie karty
  let gyroActive = false;
  let baseBeta = null;       // „neutralna” pozycja – tak, jak gracz zwykle trzyma telefon

  function onOrientation(e) {
    if (e.beta == null || e.gamma == null) return;
    gyroActive = true;
    if (baseBeta === null) baseBeta = e.beta;
    // neutralna pozycja powoli podąża za sposobem trzymania telefonu
    baseBeta += (e.beta - baseBeta) * 0.01;
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    target.x = clamp(e.gamma / GYRO_RANGE);
    target.y = clamp((e.beta - baseBeta) / GYRO_RANGE);
  }

  // nasłuch od razu – tam, gdzie zgoda nie jest potrzebna, dane po prostu zaczną płynąć
  window.addEventListener('deviceorientation', onOrientation);

  // część przeglądarek (iOS, nowsze Chrome) wymaga zgody wywołanej dotknięciem –
  // prosimy przy pierwszym dotknięciu ekranu, jeśli żyroskop jeszcze nie działa
  window.addEventListener('pointerup', () => {
    if (gyroActive || typeof DeviceOrientationEvent === 'undefined'
        || typeof DeviceOrientationEvent.requestPermission !== 'function') return;
    DeviceOrientationEvent.requestPermission().catch(() => {});
  }, { once: true });

  window.addEventListener('pointermove', (e) => {
    if (gyroActive && e.pointerType !== 'mouse') return; // na telefonie steruje żyroskop
    onPointer(e.clientX, e.clientY);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { if (!gyroActive) { target.x = 0; target.y = 0; } });
  window.addEventListener('blur', () => { target.x = 0; target.y = 0; });

  function frame(t) {
    if (!questWrap.hidden && !reduceMotion.matches) {
      // wygładzenie ruchu (lerp)
      state.x += (target.x - state.x) * 0.08;
      state.y += (target.y - state.y) * 0.08;

      const time = t / 1000;
      const lift = Math.sin(time * 1.4) * FLOAT_AMP;
      // lekkie samoistne kołysanie, żeby karta „wisiała” też bez ruchu myszy
      const idleX = Math.sin(time * 0.9) * 1.2;
      const idleY = Math.cos(time * 0.7) * 1.2;

      const ry = state.x * MAX_TILT + idleY;
      const rx = -state.y * MAX_TILT + idleX;

      // odblask i pasy metalu przesuwają się z przechyleniem + powolny dryf (mienienie się)
      const drift = Math.sin(time * 0.5) * 12;
      const gx = 50 + state.x * 40 + drift;
      const gy = 30 + state.y * 40 + drift * 0.5;

      const s = questEl.style;
      s.setProperty('--rx', rx.toFixed(2) + 'deg');
      s.setProperty('--ry', ry.toFixed(2) + 'deg');
      s.setProperty('--lift', lift.toFixed(2) + 'px');
      s.setProperty('--gx', gx.toFixed(1) + '%');
      s.setProperty('--gy', gy.toFixed(1) + '%');
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

// --- klawiatura ekranowa (telefon): gdy jest otwarta, cała gra mieści się w widocznej części ekranu ---
(() => {
  const input = document.getElementById('answer');
  const root = document.documentElement;
  const vv = window.visualViewport;
  const touch = matchMedia('(pointer: coarse)').matches;
  if (!touch) return;
  // wysokość ekranu bez klawiatury, osobno dla każdej szerokości (pion / poziom)
  const full = {};
  function fullHeight() {
    if (full[innerWidth]) return full[innerWidth];
    const lo = Math.min(screen.width, screen.height), hi = Math.max(screen.width, screen.height);
    return innerWidth > lo ? lo : hi;   // jeszcze nie zmierzono – przyjmij wysokość ekranu
  }

  function update() {
    const h = vv ? vv.height : innerHeight;
    const focused = document.activeElement === input;
    if (!focused) full[innerWidth] = Math.max(full[innerWidth] || 0, h);
    // klawiatura otwarta: pole ma fokus, a widoczna część ekranu wyraźnie się zmniejszyła
    const open = focused && (!vv || h < fullHeight() * 0.8);
    root.classList.toggle('kb-open', open);
    root.style.setProperty('--vvh', h + 'px');
    if (open) window.scrollTo(0, 0);
  }
  update();
  input.addEventListener('focus', () => { update(); setTimeout(update, 350); });
  input.addEventListener('blur', () => setTimeout(update, 50));
  input.addEventListener('kbcheck', () => setTimeout(update, 50));
  if (vv) vv.addEventListener('resize', update);
  else addEventListener('resize', update);
})();
