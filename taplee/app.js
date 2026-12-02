// Taplee website: language switch, the tappable battle hero, scroll
// reveals and a mini Perfect Timer. No tracking, no cookies -- the only
// thing stored is the chosen language (localStorage).
(() => {
  const root = document.documentElement;

  // ---------- language ----------
  const readLang = () => {
    try {
      const saved = localStorage.getItem('taplee-lang');
      if (saved === 'tr' || saved === 'en') return saved;
    } catch (_) {}
    return (navigator.language || 'tr').toLowerCase().startsWith('tr') ? 'tr' : 'en';
  };
  const setLang = (lang) => {
    root.dataset.lang = lang;
    root.lang = lang;
    document.querySelectorAll('[data-set-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setLang === lang)));
    try { localStorage.setItem('taplee-lang', lang); } catch (_) {}
    document.dispatchEvent(new CustomEvent('taplee:lang'));
  };
  document.querySelectorAll('[data-set-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.setLang)));
  setLang(readLang());
  const t = (tr, en) => (root.dataset.lang === 'en' ? en : tr);

  // ---------- reveal on scroll ----------
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 })
    : null;
  document.querySelectorAll('.reveal').forEach((el) => (io ? io.observe(el) : el.classList.add('in')));

  // ---------- the battle ----------
  const hero = document.getElementById('battle');
  if (hero) {
    const fireFill = document.getElementById('fireFill');
    const firePct = document.getElementById('firePct');
    const icePct = document.getElementById('icePct');
    const myTaps = document.getElementById('myTaps');
    const hint = document.getElementById('hint');
    let fire = 46 + Math.random() * 8; // "the rest of the world", drifting
    let picked = null;
    let taps = 0;

    const render = () => {
      fire = Math.max(12, Math.min(88, fire));
      fireFill.style.width = fire.toFixed(1) + '%';
      firePct.textContent = Math.round(fire);
      icePct.textContent = 100 - Math.round(fire);
      myTaps.textContent = picked ? t(`Senin tap'lerin: ${taps}`, `Your taps: ${taps}`) : '';
    };
    render();
    // Everyone else is tapping too.
    setInterval(() => { fire += (Math.random() - 0.5) * 1.6; render(); }, 1100);
    document.addEventListener('taplee:lang', render);

    const pop = (x, y, side) => {
      const el = document.createElement('div');
      el.className = 'pop ' + side;
      el.textContent = '+1';
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      hero.appendChild(el);
      setTimeout(() => el.remove(), 900);
    };

    hero.querySelectorAll('.side').forEach((sideEl) => {
      sideEl.addEventListener('pointerdown', (e) => {
        // Like the app: your first pick is your side for the round.
        if (!picked) {
          picked = sideEl.dataset.side;
          hero.dataset.picked = picked;
          hint.innerHTML = picked === 'fire'
            ? t('🔥 <b>Ateş</b> tarafındasın — seçimin kalıcı, tap\'lemeye devam!', '🔥 You\'re on <b>Fire</b> — your pick is final, keep tapping!')
            : t('❄️ <b>Buz</b> tarafındasın — seçimin kalıcı, tap\'lemeye devam!', '❄️ You\'re on <b>Ice</b> — your pick is final, keep tapping!');
        }
        taps += 1;
        fire += picked === 'fire' ? 0.7 : -0.7;
        const rect = hero.getBoundingClientRect();
        pop(e.clientX - rect.left, e.clientY - rect.top, picked);
        if (navigator.vibrate) navigator.vibrate(8);
        render();
      });
    });
    document.addEventListener('taplee:lang', () => {
      if (!picked) return;
      hint.innerHTML = picked === 'fire'
        ? t('🔥 <b>Ateş</b> tarafındasın — seçimin kalıcı, tap\'lemeye devam!', '🔥 You\'re on <b>Fire</b> — your pick is final, keep tapping!')
        : t('❄️ <b>Buz</b> tarafındasın — seçimin kalıcı, tap\'lemeye devam!', '❄️ You\'re on <b>Ice</b> — your pick is final, keep tapping!');
    });
  }

  // ---------- mini Perfect Timer ----------
  const box = document.getElementById('timerDemo');
  if (box) {
    const clock = document.getElementById('timerClock');
    const stateEl = document.getElementById('timerState');
    const resultEl = document.getElementById('timerResult');
    const TARGET = 5000;
    // Same bands as the app (ms away from the target).
    const TIERS = [
      { label: 'PERFECT', max: 0, color: '#ffd54f' },
      { label: 'EXCELLENT', max: 10, color: '#4cd97b' },
      { label: 'GREAT', max: 50, color: '#4cd97b' },
      { label: 'GOOD', max: 200, color: '#4cd97b' },
    ];
    let phase = 'idle';
    let start = 0;
    let raf = 0;

    const fmt = (ms) => {
      const s = Math.floor(ms / 1000);
      const cs = Math.floor((ms % 1000) / 10);
      return String(s).padStart(2, '0') + '.' + String(cs).padStart(2, '0');
    };
    const showState = () => {
      stateEl.textContent = phase === 'running' ? t('DURDURMAK İÇİN DOKUN', 'TAP TO STOP')
        : phase === 'done' ? t('TEKRAR DENEMEK İÇİN DOKUN', 'TAP TO TRY AGAIN')
        : t('BAŞLATMAK İÇİN DOKUN', 'TAP TO START');
    };
    showState();
    document.addEventListener('taplee:lang', showState);

    const tick = () => {
      clock.textContent = fmt(performance.now() - start);
      raf = requestAnimationFrame(tick);
    };

    // The event's own timestamp is when the finger landed, not when this
    // handler happened to run -- frame drops can't move the result.
    const press = (stamp) => {
      if (phase === 'running') {
        cancelAnimationFrame(raf);
        const elapsed = Math.round(stamp - start);
        clock.textContent = fmt(elapsed);
        const diff = Math.abs(elapsed - TARGET);
        const tier = TIERS.find((x) => diff <= x.max);
        resultEl.style.color = tier ? tier.color : '#ff6b6b';
        resultEl.textContent = `${tier ? tier.label : 'MISS'} · ${(elapsed / 1000).toFixed(3)}s`;
        phase = 'done';
      } else {
        resultEl.textContent = '';
        start = stamp;
        phase = 'running';
        raf = requestAnimationFrame(tick);
      }
      showState();
    };
    box.addEventListener('pointerdown', (e) => press(e.timeStamp));
    box.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(e.timeStamp); }
    });
  }
})();
