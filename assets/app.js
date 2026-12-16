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
    themeColor?.setAttribute('content', theme === 'light' ? '#eef3fa' : '#060a14');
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

    /* ---------- Rank Detail Modal ---------- */
    const rankDetails = {
      30: {
        tier: 'Leader',
        tasks: ['Gesamtleitung des LSPD und Repräsentation nach außen', 'Zusammenarbeit mit Government, Orga-Verwaltung und anderen Leadern', 'Letzte Entscheidung bei Struktur, Personal und Großprojekten'],
        req: 'Ernennung durch die Organisationsverwaltung (Scott Sanchez).',
        perms: 'Volle Befugnisse im gesamten Department, Leitungs- und Vetorecht.'
      },
      29: {
        tier: 'Leitung',
        tasks: ['Vertritt den Chief of Police in allen Bereichen', 'Koordiniert das High Command und größere Orga-Projekte', 'Ansprechpartner für Abteilungsleiter bei wichtigen Entscheidungen'],
        req: 'Hohes Vertrauen der Leitung, starke Aktivität und nachgewiesene Führungserfahrung.',
        perms: 'Volle Stellvertreter-Befugnis, Einstellungen, Kündigungen und Beförderungen bis High Command.'
      },
      28: {
        tier: 'Leitung',
        tasks: ['Unterstützt Chief und Deputy Chief im Tagesgeschäft', 'Überwacht Personalentwicklung, Stimmung und Abläufe', 'Leitet interne Projekte, Events und größere Besprechungen'],
        req: 'Langjährige Erfahrung im High Command und absolut zuverlässiges Auftreten.',
        perms: 'Führungsbefugnis über alle Abteilungen, Mitsprache bei allen Leitungsentscheidungen.'
      },
      27: {
        tier: 'High Command',
        tasks: ['Kontrolliert Dienststandards, Aktenqualität und Beförderungsvorschläge', 'Unterstützt Internal Affairs bei schwierigen Fällen', 'Achtet darauf, dass die Regeln in jeder Abteilung eingehalten werden'],
        req: 'Bewährter Commander oder Captain mit neutraler, sachlicher Arbeitsweise.',
        perms: 'Abteilungsübergreifende Dienstaufsicht und Prüfungsrecht.'
      },
      26: {
        tier: 'High Command',
        tasks: ['Koordiniert das Zusammenspiel zwischen Patrol, S.W.A.T., CID und Academy', 'Plant gemeinsame Einsätze mit FIB, SAHP, NG und Government', 'Übernimmt bei Großlagen die Gesamteinsatzleitung'],
        req: 'Erfolgreiche Leitung einer Hauptabteilung als Captain.',
        perms: 'Weisungsbefugnis gegenüber allen Abteilungen im Einsatz und Dienstalltag.'
      },
      25: {
        tier: 'High Command',
        tasks: ['Verantwortliche Leitung einer Hauptabteilung (Patrol, Academy, S.W.A.T., CID oder IA)', 'Plant Trainings, prüft Beförderungen im eigenen Bereich', 'Hält engen Kontakt zur Leitungsebene'],
        req: 'Erfahrung als Lieutenant, klare Struktur und starke Aktivität in der jeweiligen Abteilung.',
        perms: 'Abteilungsleitung, Aufnahme und Ausschluss innerhalb der eigenen Unit.'
      },
      24: {
        tier: 'High Command',
        tasks: ['Stellvertretende Leitung einer Hauptabteilung', 'Betreut das Personal, führt Gespräche und leitet Großlagen', 'Übernimmt bei Abwesenheit des Captains dessen Aufgaben'],
        req: 'Bewährter Junior Lieutenant mit ruhiger Einsatzführung.',
        perms: 'Beförderungsvorschläge, Einsatzleitung und Vertretung des Captains.'
      },
      23: {
        tier: 'High Command',
        tasks: ['Einstieg ins Command-Team und Unterstützung der Abteilungsleiter', 'Übernimmt Einsatz- und Verhandlungsleitungen bei Shoprobs oder Geiselnahmen', 'Hilft bei der Organisation von Bewerbungsphasen'],
        req: 'Starke Leistung als Supervisor und bestandene Command-Einweisung.',
        perms: 'Erweiterte Führungsbefugnis im Dienst und Einsatzleitung bei Großlagen.'
      },
      22: {
        tier: 'Supervisor',
        tasks: ['Bearbeitet Bürgerbeschwerden und interne Meldungen neutral und sachlich', 'Führt Anhörungen durch und dokumentiert Vorfälle sauber', 'Schützt das LSPD vor Regelverstößen und internem Stress'],
        req: 'Absolut vertrauenswürdiges, neutrales Auftreten und top Regelwerkskenntnis.',
        perms: 'Ermittlungsrecht bei internen Beschwerden und Empfehlung von Sanktionen.'
      },
      21: {
        tier: 'Supervisor',
        tasks: ['Hält die Verbindung zwischen Streifendienst und Spezialeinheiten', 'Organisiert regelmäßige Trainings und Schichtabläufe', 'Unterstützt die Lieutenants im operativen Geschäft'],
        req: 'Erfahrung als Staff Sergeant und sehr gute Übersicht bei Einsätzen.',
        perms: 'Schichtkoordination, Trainingsleitung und Prüfungsabnahme.'
      },
      20: {
        tier: 'Supervisor',
        tasks: ['Stellvertretende Leitung kleinerer Teams und Teilbereiche', 'Nimmt praktische Prüfungen ab und prüft Streifenberichte', 'Springt ein, wenn Sergeants Unterstützung brauchen'],
        req: 'Bewährter Sergeant mit konstanter Aktivität und Vorbildfunktion.',
        perms: 'Prüfungsberechtigung und erweiterte Aufsicht im Streifendienst.'
      },
      19: {
        tier: 'Supervisor',
        tasks: ['Leitet laufende Streifen, teilt Fahrzeuge und Funk ein', 'Übernimmt die Einsatzleitung bei Standard- und mittleren Lagen', 'Erster Ansprechpartner für Officers bei Fragen im Dienst'],
        req: 'Erfolgreiche Zeit als Corporal und bestandene Supervisor-Prüfung.',
        perms: 'Schicht- und Einsatzleitung, Funkkontrolle und direkte Weisungsbefugnis auf Streife.'
      },
      18: {
        tier: 'Supervisor',
        tasks: ['Erster Führungsrang als direkte Unterstützung der Sergeants', 'Achtet auf saubere Funkdisziplin und ordentliches Auftreten', 'Hilft jüngeren Officers bei Unsicherheiten im Einsatz'],
        req: 'Gute Leistung als Senior Specialist oder Lead Officer und Führungsbereitschaft.',
        perms: 'Unterstützende Einsatzkoordination und Vertretung des Sergeants vor Ort.'
      },
      17: {
        tier: 'Spezialist',
        tasks: ['Führender Fachspezialist innerhalb von S.W.A.T., Detective Bureau oder FTO-Team', 'Leitet interne Übungen und arbeitet neue Spezialisten ein', 'Übernimmt anspruchsvolle Aufgaben in der eigenen Einheit'],
        req: 'Längere, sehr gute Arbeit als S.W.A.T. Operator, Detective oder FTO.',
        perms: 'Teamführung innerhalb der Spezialeinheit und Ausbildung neuer Unit-Mitglieder.'
      },
      16: {
        tier: 'Spezialist',
        tasks: ['Taktische Spezialeinheit für Geiselnahmen, Shoprobs und Razzien', 'Sichert Gefahrenbereiche ab und führt koordinierte Zugriffe durch', 'Nimmt regelmäßig an Taktik- und Schießtrainings teil'],
        req: 'Mindestens Rang 11+ im Streifendienst und bestandenes S.W.A.T.-Auswahlverfahren.',
        perms: 'Zugang zu S.W.A.T.-Ausrüstung, Einsatzfahrzeugen und taktischen Einsätzen.'
      },
      15: {
        tier: 'Spezialist',
        tasks: ['Führt eigenständige Ermittlungen gegen Gangs und kriminelle Gruppen', 'Wertet Beweise aus, führt Vernehmungen und schreibt Fallakten', 'Arbeitet eng mit FIB und Staatsanwaltschaft (Government) zusammen'],
        req: 'Bewährter Junior Detective mit sauberer, verlässlicher Aktenführung.',
        perms: 'Zivilstreife (nach Vorgabe), eigene Ermittlungsakten und Beweissicherung.'
      },
      14: {
        tier: 'Spezialist',
        tasks: ['Einstieg in das Detective Bureau', 'Unterstützt erfahrene Detectives bei Zeugengesprächen und Spurensicherung', 'Lernt den Aufbau rechtssicherer Ermittlungsakten'],
        req: 'Gutes RP-Verständnis, ruhige Arbeitsweise und Aufnahme ins Detective Bureau.',
        perms: 'Mitarbeit an Ermittlungsfällen unter Anleitung erfahrener Detectives.'
      },
      13: {
        tier: 'Spezialist',
        tasks: ['Bildet neue Recruits und Cadets in Theorie und Praxis aus', 'Fährt begleitete Ausbildungsstreifen und gibt ehrliches Feedback', 'Nimmt Grund- und Modulprüfungen ab'],
        req: 'Vorbildliches Verhalten, Geduld, Regelwerkssicherheit und FTO-Einweisung.',
        perms: 'Ausbildungs- und Prüfungsberechtigung für Recruits, Cadets und Probationary Officers.'
      },
      12: {
        tier: 'Spezialist',
        tasks: ['Spezialist für Verfolgungsjagden, Schwerpunktkontrollen und Luftunterstützung', 'Unterstützt Bodeneinheiten mit dem Helikopter bei Fluchten', 'Hilft bei Fahrsicherheits- und Präventionsaktionen'],
        req: 'Sehr sicheres Fahrverhalten, Flugschein (für ASU) und Einweisung.',
        perms: 'Zugang zu schnellen Pursuit-Fahrzeugen und LSPD-Helikoptern.'
      },
      11: {
        tier: 'Streifendienst',
        tasks: ['Koordiniert mehrere Streifenwagen bei größeren Einsätzen in der Stadt', 'Bildet die Schnittstelle zwischen Patrol Division und Spezialisten', 'Unterstützt Sergeants bei der Einteilung der Streifen'],
        req: 'Sehr erfahrener Master Officer mit starker Übersicht und Ruhe.',
        perms: 'Vor-Ort-Koordination mehrerer Streifen und Qualifikation für Spezialisierungen.'
      },
      10: {
        tier: 'Streifendienst',
        tasks: ['Routinierter Streifenbeamter mit starker Vorbildfunktion', 'Darf Cadets auf Streife mitnehmen und ihnen Tipps für den Alltag geben', 'Bearbeitet auch komplexe Einsätze souverän'],
        req: 'Konstante Aktivität als Senior Officer ohne negative Auffälligkeiten.',
        perms: 'Berechtigung zur Mitnahme von Cadets und Zugang zu erweiterten Streifenfahrzeugen.'
      },
      9: {
        tier: 'Streifendienst',
        tasks: ['Ansprechpartner für jüngere Officers auf Streife', 'Übernimmt bei kleineren Einsätzen die Koordination vor Ort', 'Sorgt für sauberes, bürgernahes Auftreten im Dienst'],
        req: 'Gute Leistung als Officer III und sicheres Auftreten im Funk und RP.',
        perms: 'Erweiterte Einsatzverantwortung im Streifendienst.'
      },
      8: {
        tier: 'Streifendienst',
        tasks: ['Fährt selbstständig Streife und übernimmt anspruchsvollere Notrufe', 'Hilft neuen Kollegen bei Fragen zu Gesetzen und Abläufen', 'Unterstützt bei größeren Kontrollen und Absperrungen'],
        req: 'Routinierte Arbeit als Officer II und zuverlässige Präsenz.',
        perms: 'Volle Streifenbefugnis inklusive Unterstützung bei Spezialeinsätzen.'
      },
      7: {
        tier: 'Streifendienst',
        tasks: ['Eigenständige Bearbeitung von Verkehrskontrollen, Notrufen und Festnahmen', 'Schreibt saubere Berichte und Akten', 'Festigt Funkdisziplin und Zusammenarbeit im Team'],
        req: 'Erfolgreiche Zeit als Officer I und gute Rückmeldungen der Supervisors.',
        perms: 'Standard-Streifenbefugnis und Teilnahme an Aufbaumodulen.'
      },
      6: {
        tier: 'Streifendienst',
        tasks: ['Erster vollwertiger Rang nach der Probezeit', 'Fährt reguläre Streife, bearbeitet Notrufe und Verkehrskontrollen', 'Sammelt Erfahrung im täglichen Umgang mit Bürgern und Gangs'],
        req: 'Erfolgreich abgeschlossene Probezeit als Probationary Officer.',
        perms: 'Vollwertige Streifen- und Dienstbefugnis in der Patrol Division.'
      },
      5: {
        tier: 'Ausbildung',
        tasks: ['Probezeit nach bestandener Grundprüfung', 'Fährt im normalen Streifendienst mit und zeigt, dass das Gelernte sitzt', 'Bekommen regelmäßig kurzes Feedback von FTOs und Sergeants'],
        req: 'Bestandene Grundausbildung als Police Cadet.',
        perms: 'Eingeschränkte Streifenbefugnis während der Probezeit.'
      },
      4: {
        tier: 'Ausbildung',
        tasks: ['Praktische Ausbildungsphase an der Seite eines FTOs', 'Übt Verkehrskontrollen, Funkdurchsagen, Rechte verlesen und Deeskalation', 'Bereitet sich auf die praktische Abschlussprüfung vor'],
        req: 'Abgeschlossene Theorie-Einweisung als Police Recruit.',
        perms: 'Streifenfahrten ausschließlich in Begleitung eines FTO oder Master Officers.'
      },
      3: {
        tier: 'Ausbildung',
        tasks: ['Beginn der Grundausbildung in der Police Academy', 'Lernt Funkcodes, Dienstvorschriften, Gesetze und Serverregeln', 'Nimmt an den ersten Einweisungen am Mission Row HQ teil'],
        req: 'Erfolgreiches Bewerbungsgespräch und Aufnahme in die Academy.',
        perms: 'Kein selbstständiger Streifendienst, Fokus auf Einweisung und Lernen.'
      },
      2: {
        tier: 'Ausbildung',
        tasks: ['Einstiegs- und Orientierungsphase direkt nach der Einstellung', 'Bekommt Ausrüstung, Funk-Zugang und Einführung ins Mission Row HQ', 'Schnuppert in den Ablauf des Departments hinein'],
        req: 'Angenommene Bewerbung beim LSPD.',
        perms: 'Beobachtungs- und Orientierungsstatus im HQ.'
      },
      1: {
        tier: 'Status',
        tasks: ['Vorübergehende Freistellung vom aktiven Dienst', 'Wird genutzt, solange ein Vorfall von Internal Affairs oder der Leitung geprüft wird', 'Nach Klärung erfolgt Rückkehr in den alten Rang oder entsprechende Maßnahme'],
        req: 'Wird nur bei laufenden Prüfungen oder Dienstvergehen temporär vergeben.',
        perms: 'Keine Dienst-, Funk- oder Einsatzbefugnis während der Suspendierung.'
      }
    };

    const modalBackdrop = document.querySelector('#rank-modal-backdrop');
    const modalRankNum = document.querySelector('#modal-rank-num');
    const modalTier = document.querySelector('#modal-tier');
    const modalTitle = document.querySelector('#modal-title');
    const modalDesc = document.querySelector('#modal-desc');
    const modalTasks = document.querySelector('#modal-tasks');
    const modalReq = document.querySelector('#modal-req');
    const modalPerms = document.querySelector('#modal-perms');
    const modalClose = document.querySelector('#modal-close');
    const modalHigher = document.querySelector('#modal-higher');
    const modalLower = document.querySelector('#modal-lower');

    let currentRankNum = null;

    const openRankModal = (num) => {
      if (!modalBackdrop || !rankDetails[num]) return;
      const row = rankList.querySelector(`.rank-row[data-rank="${num}"]`);
      const info = rankDetails[num];
      currentRankNum = num;

      modalRankNum.textContent = `Rang ${String(num).padStart(2, '0')} / 30`;
      modalTier.textContent = info.tier;
      modalTitle.textContent = row ? row.querySelector('.rank-title').textContent : `Rang ${num}`;
      modalDesc.textContent = row ? row.querySelector('.rank-desc').textContent : '';
      modalTasks.innerHTML = info.tasks.map((t) => `<li>${t}</li>`).join('');
      modalReq.textContent = info.req;
      modalPerms.textContent = info.perms;

      const progressFill = document.querySelector('#modal-progress-fill');
      if (progressFill) progressFill.style.width = `${Math.round((num / 30) * 100)}%`;

      if (modalHigher) modalHigher.disabled = num >= 30;
      if (modalLower) modalLower.disabled = num <= 1;

      modalBackdrop.classList.add('is-open');
      modalBackdrop.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      modalClose?.focus();
    };

    const closeRankModal = () => {
      if (!modalBackdrop) return;
      modalBackdrop.classList.remove('is-open');
      modalBackdrop.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };

    rows.forEach((row) => {
      const num = Number(row.getAttribute('data-rank'));
      row.setAttribute('tabindex', '0');
      row.setAttribute('role', 'button');
      row.addEventListener('click', () => openRankModal(num));
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openRankModal(num);
        }
      });
    });

    modalClose?.addEventListener('click', closeRankModal);
    modalBackdrop?.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeRankModal();
    });
    modalHigher?.addEventListener('click', () => {
      if (currentRankNum && currentRankNum < 30) openRankModal(currentRankNum + 1);
    });
    modalLower?.addEventListener('click', () => {
      if (currentRankNum && currentRankNum > 1) openRankModal(currentRankNum - 1);
    });
    document.addEventListener('keydown', (e) => {
      if (!modalBackdrop?.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeRankModal();
      if (e.key === 'ArrowLeft' && currentRankNum && currentRankNum < 30) openRankModal(currentRankNum + 1);
      if (e.key === 'ArrowRight' && currentRankNum && currentRankNum > 1) openRankModal(currentRankNum - 1);
    });
  }

  /* ---------- Photo Lightbox (Mission Row PD Bilder) ---------- */
  const mediaFrames = document.querySelectorAll('.media-frame');
  if (mediaFrames.length > 0) {
    const lb = document.createElement('div');
    lb.className = 'lightbox-backdrop';
    lb.setAttribute('aria-hidden', 'true');
    lb.innerHTML = `
      <div class="lightbox-inner" role="dialog" aria-modal="true" aria-label="Bildansicht">
        <img src="" alt="">
        <div class="lightbox-bar">
          <span class="lightbox-caption"></span>
          <button type="button" class="rank-modal-close" aria-label="Bild schließen">×</button>
        </div>
      </div>`;
    document.body.appendChild(lb);

    const lbImg = lb.querySelector('img');
    const lbCap = lb.querySelector('.lightbox-caption');
    const lbClose = lb.querySelector('.rank-modal-close');

    const closeLb = () => {
      lb.classList.remove('is-open');
      lb.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };

    mediaFrames.forEach((frame) => {
      const img = frame.querySelector('img');
      if (!img) return;
      const hint = document.createElement('span');
      hint.className = 'media-zoom-hint';
      hint.textContent = 'Vergrößern';
      frame.appendChild(hint);

      frame.addEventListener('click', () => {
        lbImg.src = img.currentSrc || img.src;
        lbImg.alt = img.alt;
        const capStrong = frame.querySelector('figcaption strong');
        lbCap.textContent = capStrong ? capStrong.textContent : img.alt;
        lb.classList.add('is-open');
        lb.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
      });
    });

    lbClose?.addEventListener('click', closeLb);
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lb.classList.contains('is-open')) closeLb();
    });
  }

  /* ---------- Copy-to-Clipboard Toast ---------- */
  const copyEls = document.querySelectorAll('[data-copy]');
  if (copyEls.length > 0) {
    const toast = document.createElement('div');
    toast.className = 'copy-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);

    let toastTimer = null;
    copyEls.forEach((el) => {
      el.setAttribute('title', 'Klicken zum Kopieren');
      el.addEventListener('click', async () => {
        const val = el.getAttribute('data-copy');
        if (!val) return;
        try {
          await navigator.clipboard.writeText(val);
          toast.textContent = `Kopiert: ${val}`;
          toast.classList.add('is-open');
          clearTimeout(toastTimer);
          toastTimer = setTimeout(() => toast.classList.remove('is-open'), 1900);
        } catch { /* ignore */ }
      });
    });
  }

  /* ---------- Floating Back-to-Top Button ---------- */
  const topBtn = document.createElement('button');
  topBtn.type = 'button';
  topBtn.className = 'back-to-top';
  topBtn.setAttribute('aria-label', 'Nach oben scrollen');
  topBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>`;
  document.body.appendChild(topBtn);

  const syncTopBtn = () => topBtn.classList.toggle('is-visible', window.scrollY > 380);
  syncTopBtn();
  window.addEventListener('scroll', syncTopBtn, { passive: true });
  topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
})();
