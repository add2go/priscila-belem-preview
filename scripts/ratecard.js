// Opens the encrypted rate card in the browser. Nothing is stored or sent anywhere.
(() => {
  const form = document.getElementById('rc-form');
  if (!form) return;
  const input = document.getElementById('rc-password');
  const reveal = document.getElementById('rc-reveal');
  const error = document.getElementById('rc-error');
  const submit = form.querySelector('[type="submit"]');
  const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

  reveal.addEventListener('click', () => {
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    reveal.textContent = show ? 'Hide' : 'Show';
    reveal.setAttribute('aria-pressed', String(show));
  });

  async function open(password) {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', hash: 'SHA-256', salt: bytes(form.dataset.salt), iterations: Number(form.dataset.iterations) },
      material, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const clear = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(form.dataset.iv) }, key, bytes(form.dataset.vault));
    return new TextDecoder().decode(clear);
  }

  function show(html) {
    const main = document.getElementById('rc-main');
    const bar = document.getElementById('rc-bar');
    const print = document.getElementById('rc-print');
    main.innerHTML = html;
    bar.hidden = false;
    const buttons = bar.querySelectorAll('[data-lang]');
    const setLanguage = (lang) => {
      main.querySelectorAll('[data-panel]').forEach((panel) => { panel.hidden = panel.dataset.panel !== lang; });
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
      document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
      print.textContent = lang === 'pt' ? 'Salvar em PDF' : 'Save as PDF';
      document.title = 'Rate card | Priscila Belem';
    };
    buttons.forEach((b) => b.addEventListener('click', () => setLanguage(b.dataset.lang)));
    print.addEventListener('click', () => window.print());
    setLanguage(new URLSearchParams(location.search).get('lang') === 'pt' ? 'pt' : 'en');
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    error.hidden = true;
    submit.disabled = true;
    submit.textContent = 'Opening…';
    try {
      show(await open(input.value));
    } catch {
      error.hidden = false;
      submit.disabled = false;
      submit.textContent = 'Open';
      input.select();
    }
  });
})();
