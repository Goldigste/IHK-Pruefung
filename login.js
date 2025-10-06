  const loginBtn = document.getElementById('doLogin');
  const loginModal = document.getElementById('loginModal');
  const closeLogin = document.getElementById('closeLogin');
  const doLogin = document.getElementById('doLogin');

  async function api(path, options = {}) {
    const res = await fetch(`http://localhost:3001${path}`, {
      credentials: 'include',           // wichtig für Cookies!
      headers: { 'Content-Type': 'application/json', ...(options.headers||{}) },
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Fehler');
    return data;
  }

  loginBtn.addEventListener('click', () => {
    loginModal.classList.add('open');
    loginModal.setAttribute('aria-hidden', 'false');
  });

  closeLogin.addEventListener('click', () => {
    loginModal.classList.remove('open');
    loginModal.setAttribute('aria-hidden', 'true');
  });

  // Einloggen
  doLogin.addEventListener('click', async () => {
    const user = document.getElementById('username').value.trim();
    const pass = document.getElementById('password').value;
    if (!user || !pass) return alert('Bitte Benutzername und Passwort eingeben');

    try {
      const out = await api('/api/login', { method: 'POST', body: JSON.stringify({ username: user, password: pass }) });
      // UI aktualisieren
      loginBtn.textContent = `Hallo, ${out.user.username}`;
      loginBtn.disabled = true;
      loginModal.classList.remove('open');
      loginModal.setAttribute('aria-hidden', 'true');
    } catch (e) {
      alert(e.message);
    }
  });

  // Optional: „angemeldet bleiben“ beim Laden prüfen
  (async () => {
    try {
      const me = await api('/api/me', { method: 'GET' });
      if (me?.user?.username) {
        loginBtn.textContent = `Hallo, ${me.user.username}`;
        loginBtn.disabled = true;
      }
    } catch { /* nicht eingeloggt */ }
  })();