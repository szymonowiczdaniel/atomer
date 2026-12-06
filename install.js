// Instalacja jako aplikacja (PWA): service worker + przycisk „ZAINSTALUJ”.
// Chrome na Androidzie nie pokazuje już sam okna instalacji – dlatego gra ma własny przycisk.
(() => {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js'));
  }

  const bar = document.getElementById('installBar');
  const text = document.getElementById('installText');
  const btn = document.getElementById('installBtn');
  const close = document.getElementById('installClose');

  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone || sessionStorage.getItem('atomer-install-closed')) return; // już zainstalowana / zamknięte

  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua);
  const isMobile = /Android|iPhone|iPad|iPod/.test(ua);

  let deferred = null;

  function show(message, withButton) {
    text.textContent = message;
    btn.hidden = !withButton;
    bar.hidden = false;
  }

  close.addEventListener('click', () => {
    bar.hidden = true;
    sessionStorage.setItem('atomer-install-closed', '1');
  });

  // przeglądarka zgłasza, że aplikację można zainstalować
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    show('Zainstaluj Atomer na telefonie – zagrasz też offline.', true);
  });

  btn.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null;
    if (outcome === 'accepted') bar.hidden = true;
  });

  window.addEventListener('appinstalled', () => { bar.hidden = true; });

  // podpowiedzi, gdy przycisk instalacji nie jest dostępny
  if (!window.isSecureContext) {
    show('Instalacja działa tylko z adresu https:// – otwórz grę z hostingu (np. Netlify).', false);
    return;
  }
  if (isIOS) {
    show('Aby zainstalować: Udostępnij ⬆ → „Do ekranu początkowego”.', false);
    return;
  }
  if (isMobile) {
    setTimeout(() => {
      if (!deferred && bar.hidden) {
        show('Aby zainstalować: menu ⋮ → „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”.', false);
      }
    }, 4000);
  }
})();
