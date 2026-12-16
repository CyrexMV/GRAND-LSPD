/* GRAND RP · LSPD Leader-Bewerbung – Interaktionen
   Progressive Enhancement: Ohne JS bleibt jede Seite vollständig lesbar. */
(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  const store = {
    get(key) {
      try { return localStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch { /* ignore */ }
    },
  };

  /* ---------- Theme Toggle (Light / Dark) ---------- */
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const themeButtons = document.querySelectorAll('[data-theme-toggle]');
  const currentTheme = () => (root.dataset.theme === 'light' ? 'light' : 'dark');

  const syncTheme = () => {
    const theme = currentTheme();
    themeButtons.forEach((btn) => {
      btn.setAttribute('aria-label', theme === 'light' ? 'Dunkles Design aktivieren' : 'Helles Design aktivieren');
    });
    themeColor?.setAttribute('content', theme === 'light' ? '#e6effb' : '#0a152e');
  };

  themeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = currentTheme() === 'light' ? 'dark' : 'light';
      const apply = () => {
        root.dataset.theme = next;
        store.set('lspd-theme', next);
        syncTheme();
      };
      if (document.startViewTransition && !reduceMotion.matches) {
        document.startViewTransition(apply);
      } else {
        apply();
      }
    });
  });
  syncTheme();

  /* ---------- Scroll Progress & Header State ---------- */
  const header = document.querySelector('[data-header]');
  const progressBar = document.querySelector('.scroll-progress');

  const onScroll = () => {
    const y = window.scrollY;
    header?.classList.toggle('is-scrolled', y > 8);
    if (progressBar) {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.min((y / docH) * 100, 100) : 0;
      progressBar.style.width = `${pct}%`;
    }
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile Menu ---------- */
  const menuButton = document.querySelector('[data-menu-toggle]');
  const nav = document.getElementById('site-nav');

  const setMenu = (open) => {
    if (!menuButton || !nav) return;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    nav.classList.toggle('is-open', open);
  };

  menuButton?.addEventListener('click', () => {
    setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
  });
  nav?.addEventListener('click', (e) => {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('click', (e) => {
    if (nav?.classList.contains('is-open') && !e.target.closest('#site-nav, [data-menu-toggle]')) {
      setMenu(false);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav?.classList.contains('is-open')) {
      setMenu(false);
      menuButton.focus();
    }
  });

  /* ---------- Spotlight Hover Effect ---------- */
  if (finePointer.matches && !reduceMotion.matches) {
    document.querySelectorAll('.spotlight').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      });
    });
  }

  /* ---------- Counters & Scroll Reveal ---------- */
  const animateCount = (el) => {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const duration = 1100;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const val = Math.round(target * (1 - (1 - p) ** 4));
      el.textContent = `${val}${suffix}`;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const revealables = document.querySelectorAll('[data-reveal], [data-count]');
  const reveal = (el) => {
    el.classList.add('is-visible');
    if (el.dataset.count && !el.dataset.counted && !reduceMotion.matches) {
      el.dataset.counted = '1';
      animateCount(el);
    }
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            reveal(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    revealables.forEach((el) => observer.observe(el));
  } else {
    revealables.forEach(reveal);
  }

  /* ---------- Interactive Rank Filter & Search (rangkonzept.html) ---------- */
  const rankList = document.querySelector('#rank-list');
  if (rankList) {
    const rows = Array.from(rankList.querySelectorAll('.rank-row'));
    const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
    const searchInput = document.querySelector('#rank-search');
    const emptyState = document.querySelector('#rank-empty');
    const countBadge = document.querySelector('#rank-count');

    let activeTier = 'all';

    const applyFilters = () => {
      const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
      let visibleCount = 0;

      rows.forEach((row) => {
        const tier = row.getAttribute('data-tier') || '';
        const text = row.textContent.toLowerCase();
        const show = (activeTier === 'all' || tier === activeTier) && (!query || text.includes(query));
        row.style.display = show ? '' : 'none';
        if (show) visibleCount += 1;
      });

      if (countBadge) countBadge.textContent = `${visibleCount} / ${rows.length} Ränge`;
      if (emptyState) emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
    };

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeTier = btn.getAttribute('data-filter') || 'all';
        applyFilters();
      });
    });

    searchInput?.addEventListener('input', applyFilters);
    applyFilters();
  }
})();
