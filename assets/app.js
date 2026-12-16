/* ==========================================================================
   LSPD COMMAND DOSSIER // INTERACTIVE ENGINE (app.js)
   60fps Motion · 3D Tilt · Magnetic CTA · Command Palette (Ctrl+K)
   MRPD Camera Switcher · Scenario/Unit Decks · 30->1 Rank Inspector
   ========================================================================== */
(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } }
  };

  /* ------------------------------------------------------------------------
     1. Theme Engine (Dark / Light with View Transition)
     ------------------------------------------------------------------------ */
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const themeBtns = document.querySelectorAll('[data-theme-toggle]');
  const getTheme = () => (root.dataset.theme === 'light' ? 'light' : 'dark');

  const syncTheme = () => {
    const t = getTheme();
    themeBtns.forEach((b) => {
      b.setAttribute('aria-label', t === 'light' ? 'Dunkles Design aktivieren' : 'Helles Design aktivieren');
    });
    themeMeta?.setAttribute('content', t === 'light' ? '#edf2fb' : '#050914');
  };

  themeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = getTheme() === 'light' ? 'dark' : 'light';
      const apply = () => {
        root.dataset.theme = next;
        store.set('lspd-theme', next);
        syncTheme();
      };
      if (document.startViewTransition && !reduceMotion.matches) document.startViewTransition(apply);
      else apply();
    });
  });
  syncTheme();

  /* ------------------------------------------------------------------------
     2. Scroll Laser & Sticky Dock
     ------------------------------------------------------------------------ */
  const dockWrap = document.querySelector('[data-header]');
  const laser = document.querySelector('.scroll-laser');

  const onScroll = () => {
    const y = window.scrollY;
    dockWrap?.classList.toggle('is-scrolled', y > 10);
    if (laser) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      laser.style.width = `${max > 0 ? Math.min((y / max) * 100, 100) : 0}%`;
    }
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ------------------------------------------------------------------------
     3. Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  const menuBtn = document.querySelector('[data-menu-toggle]');
  const nav = document.getElementById('site-nav');

  const setMenu = (open) => {
    if (!menuBtn || !nav) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    nav.classList.toggle('is-open', open);
  };

  menuBtn?.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  nav?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', (e) => {
    if (nav?.classList.contains('is-open') && !e.target.closest('#site-nav, [data-menu-toggle]')) setMenu(false);
  });

  /* ------------------------------------------------------------------------
     4. Blur-Up Scroll Reveals & Animated Telemetry Counters
     ------------------------------------------------------------------------ */
  const animateCounter = (el) => {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const prefix = el.dataset.prefix || '';
    const dur = 1150;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min((now - t0) / dur, 1);
      const eased = 1 - (1 - p) ** 4;
      el.textContent = `${prefix}${Math.round(target * eased)}${suffix}`;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const revealEls = document.querySelectorAll('[data-reveal], [data-count]');
  const triggerReveal = (el) => {
    el.classList.add('is-visible');
    if (el.dataset.count && !el.dataset.counted && !reduceMotion.matches) {
      el.dataset.counted = '1';
      animateCounter(el);
    }
  };

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            triggerReveal(entry.target);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -28px 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach(triggerReveal);
  }

  /* ------------------------------------------------------------------------
     5. 3D Perspective Card Tilt + Specular Glare + Magnetic Buttons
     ------------------------------------------------------------------------ */
  if (finePointer.matches && !reduceMotion.matches) {
    document.querySelectorAll('.tilt-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        const rx = ((y / r.height) - 0.5) * -4.2;
        const ry = ((x / r.width) - 0.5) * 4.2;
        card.style.setProperty('--mx', `${x}px`);
        card.style.setProperty('--my', `${y}px`);
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });

    document.querySelectorAll('.btn-primary').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.14;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.18;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${(dy - 2).toFixed(1)}px, 0)`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. Interactive MRPD Camera Viewport Deck (index.html)
     ------------------------------------------------------------------------ */
  const camDeck = document.querySelector('[data-cam-deck]');
  if (camDeck) {
    const slides = Array.from(camDeck.querySelectorAll('.cam-slide'));
    const tabs = Array.from(camDeck.querySelectorAll('.cam-tab'));
    const titleEl = camDeck.querySelector('[data-cam-title]');
    const subEl = camDeck.querySelector('[data-cam-sub]');
    const codeEl = camDeck.querySelector('[data-cam-code]');
    let idx = 0;
    let timer = null;

    const activateCam = (nextIdx) => {
      idx = (nextIdx + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
      tabs.forEach((t, i) => t.classList.toggle('is-active', i === idx));
      const activeTab = tabs[idx];
      if (activeTab) {
        if (titleEl) titleEl.textContent = activeTab.dataset.title || '';
        if (subEl) subEl.textContent = activeTab.dataset.sub || '';
        if (codeEl) codeEl.textContent = activeTab.dataset.code || `CAM 0${idx + 1}`;
      }
    };

    const startAuto = () => {
      if (reduceMotion.matches) return;
      clearInterval(timer);
      timer = setInterval(() => activateCam(idx + 1), 5600);
    };

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => {
        activateCam(i);
        startAuto();
      });
    });

    camDeck.addEventListener('pointerenter', () => clearInterval(timer));
    camDeck.addEventListener('pointerleave', startAuto);
    startAuto();
  }

  /* ------------------------------------------------------------------------
     7. Interactive Master-Detail Switcher Decks (rp-konzept & abteilungen)
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-deck]').forEach((deck) => {
    const btns = Array.from(deck.querySelectorAll('.deck-btn'));
    const panes = Array.from(deck.querySelectorAll('.deck-pane'));

    const activate = (targetId) => {
      btns.forEach((b) => {
        const active = b.dataset.target === targetId;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      panes.forEach((p) => {
        p.classList.toggle('is-active', p.id === targetId);
      });
    };

    btns.forEach((b) => {
      b.addEventListener('click', () => activate(b.dataset.target));
    });
  });

  /* ------------------------------------------------------------------------
     8. Photo Lightbox (MRPD Screenshots & Camera Stage)
     ------------------------------------------------------------------------ */
  const lb = document.createElement('div');
  lb.className = 'lightbox-backdrop';
  lb.setAttribute('aria-hidden', 'true');
  lb.innerHTML = `
    <div class="lightbox-inner" role="dialog" aria-modal="true" aria-label="Vollbildansicht">
      <img src="" alt="">
      <div class="lightbox-bar">
        <span class="lightbox-caption"></span>
        <button type="button" class="rank-modal-close" aria-label="Schließen">×</button>
      </div>
    </div>`;
  document.body.appendChild(lb);

  const lbImg = lb.querySelector('img');
  const lbCap = lb.querySelector('.lightbox-caption');
  const closeLb = () => {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  const openLb = (src, alt, caption) => {
    lbImg.src = src;
    lbImg.alt = alt || '';
    lbCap.textContent = caption || alt || '';
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };

  document.querySelectorAll('.media-frame').forEach((frame) => {
    const img = frame.querySelector('img');
    if (!img) return;
    const hint = document.createElement('span');
    hint.className = 'media-zoom-hint';
    hint.textContent = 'Vollbild ↗';
    frame.appendChild(hint);
    frame.addEventListener('click', () => {
      const cap = frame.querySelector('figcaption strong')?.textContent;
      openLb(img.currentSrc || img.src, img.alt, cap);
    });
  });

  const camStage = document.querySelector('.cam-stage');
  camStage?.addEventListener('click', () => {
    const activeSlide = camStage.querySelector('.cam-slide.is-active');
    const cap = camStage.querySelector('[data-cam-title]')?.textContent;
    if (activeSlide) openLb(activeSlide.currentSrc || activeSlide.src, activeSlide.alt, cap);
  });

  lb.querySelector('.rank-modal-close')?.addEventListener('click', closeLb);
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });

  /* ------------------------------------------------------------------------
     9. Rank System (30 -> 1) + Detail Inspector + URL Hash Deep-Link
     ------------------------------------------------------------------------ */
  const rankDetails = {
    30: { tier: 'Leader', tasks: ['Gesamtleitung des LSPD und Repräsentation nach außen', 'Zusammenarbeit mit Government, Orga-Verwaltung und anderen Leadern', 'Letzte Entscheidung bei Struktur, Personal und Großprojekten'], req: 'Ernennung durch die Organisationsverwaltung (Scott Sanchez).', perms: 'Volle Befugnisse im gesamten Department, Leitungs- und Vetorecht.' },
    29: { tier: 'Leitung', tasks: ['Vertritt den Chief of Police in allen Bereichen', 'Koordiniert das High Command und größere Orga-Projekte', 'Ansprechpartner für Abteilungsleiter bei wichtigen Entscheidungen'], req: 'Hohes Vertrauen der Leitung, starke Aktivität und nachgewiesene Führungserfahrung.', perms: 'Volle Stellvertreter-Befugnis, Einstellungen, Kündigungen und Beförderungen bis High Command.' },
    28: { tier: 'Leitung', tasks: ['Unterstützt Chief und Deputy Chief im Tagesgeschäft', 'Überwacht Personalentwicklung, Stimmung und Abläufe', 'Leitet interne Projekte, Events und größere Besprechungen'], req: 'Langjährige Erfahrung im High Command und absolut zuverlässiges Auftreten.', perms: 'Führungsbefugnis über alle Abteilungen, Mitsprache bei allen Leitungsentscheidungen.' },
    27: { tier: 'High Command', tasks: ['Kontrolliert Dienststandards, Aktenqualität und Beförderungsvorschläge', 'Unterstützt Internal Affairs bei schwierigen Fällen', 'Achtet darauf, dass die Regeln in jeder Abteilung eingehalten werden'], req: 'Bewährter Commander oder Captain mit neutraler, sachlicher Arbeitsweise.', perms: 'Abteilungsübergreifende Dienstaufsicht und Prüfungsrecht.' },
    26: { tier: 'High Command', tasks: ['Koordiniert das Zusammenspiel zwischen Patrol, S.W.A.T., CID und Academy', 'Plant gemeinsame Einsätze mit FIB, SAHP, NG und Government', 'Übernimmt bei Großlagen die Gesamteinsatzleitung'], req: 'Erfolgreiche Leitung einer Hauptabteilung als Captain.', perms: 'Weisungsbefugnis gegenüber allen Abteilungen im Einsatz und Dienstalltag.' },
    25: { tier: 'High Command', tasks: ['Verantwortliche Leitung einer Hauptabteilung (Patrol, Academy, S.W.A.T., CID oder IA)', 'Plant Trainings, prüft Beförderungen im eigenen Bereich', 'Hält engen Kontakt zur Leitungsebene'], req: 'Erfahrung als Lieutenant, klare Struktur und starke Aktivität in der jeweiligen Abteilung.', perms: 'Abteilungsleitung, Aufnahme und Ausschluss innerhalb der eigenen Unit.' },
    24: { tier: 'High Command', tasks: ['Stellvertretende Leitung einer Hauptabteilung', 'Betreut das Personal, führt Gespräche und leitet Großlagen', 'Übernimmt bei Abwesenheit des Captains dessen Aufgaben'], req: 'Bewährter Junior Lieutenant mit ruhiger Einsatzführung.', perms: 'Beförderungsvorschläge, Einsatzleitung und Vertretung des Captains.' },
    23: { tier: 'High Command', tasks: ['Einstieg ins Command-Team und Unterstützung der Abteilungsleiter', 'Übernimmt Einsatz- und Verhandlungsleitungen bei Shoprobs oder Geiselnahmen', 'Hilft bei der Organisation von Bewerbungsphasen'], req: 'Starke Leistung als Supervisor und bestandene Command-Einweisung.', perms: 'Erweiterte Führungsbefugnis im Dienst und Einsatzleitung bei Großlagen.' },
    22: { tier: 'Supervisor', tasks: ['Bearbeitet Bürgerbeschwerden und interne Meldungen neutral und sachlich', 'Führt Anhörungen durch und dokumentiert Vorfälle sauber', 'Schützt das LSPD vor Regelverstößen und internem Stress'], req: 'Absolut vertrauenswürdiges, neutrales Auftreten und top Regelwerkskenntnis.', perms: 'Ermittlungsrecht bei internen Beschwerden und Empfehlung von Sanktionen.' },
    21: { tier: 'Supervisor', tasks: ['Hält die Verbindung zwischen Streifendienst und Spezialeinheiten', 'Organisiert regelmäßige Trainings und Schichtabläufe', 'Unterstützt die Lieutenants im operativen Geschäft'], req: 'Erfahrung als Staff Sergeant und sehr gute Übersicht bei Einsätzen.', perms: 'Schichtkoordination, Trainingsleitung und Prüfungsabnahme.' },
    20: { tier: 'Supervisor', tasks: ['Stellvertretende Leitung kleinerer Teams und Teilbereiche', 'Nimmt praktische Prüfungen ab und prüft Streifenberichte', 'Springt ein, wenn Sergeants Unterstützung brauchen'], req: 'Bewährter Sergeant mit konstanter Aktivität und Vorbildfunktion.', perms: 'Prüfungsberechtigung und erweiterte Aufsicht im Streifendienst.' },
    19: { tier: 'Supervisor', tasks: ['Leitet laufende Streifen, teilt Fahrzeuge und Funk ein', 'Übernimmt die Einsatzleitung bei Standard- und mittleren Lagen', 'Erster Ansprechpartner für Officers bei Fragen im Dienst'], req: 'Erfolgreiche Zeit als Corporal und bestandene Supervisor-Prüfung.', perms: 'Schicht- und Einsatzleitung, Funkkontrolle und direkte Weisungsbefugnis auf Streife.' },
    18: { tier: 'Supervisor', tasks: ['Erster Führungsrang als direkte Unterstützung der Sergeants', 'Achtet auf saubere Funkdisziplin und ordentliches Auftreten', 'Hilft jüngeren Officers bei Unsicherheiten im Einsatz'], req: 'Gute Leistung als Senior Specialist oder Lead Officer und Führungsbereitschaft.', perms: 'Unterstützende Einsatzkoordination und Vertretung des Sergeants vor Ort.' },
    17: { tier: 'Spezialist', tasks: ['Führender Fachspezialist innerhalb von S.W.A.T., Detective Bureau oder FTO-Team', 'Leitet interne Übungen und arbeitet neue Spezialisten ein', 'Übernimmt anspruchsvolle Aufgaben in der eigenen Einheit'], req: 'Längere, sehr gute Arbeit als S.W.A.T. Operator, Detective oder FTO.', perms: 'Teamführung innerhalb der Spezialeinheit und Ausbildung neuer Unit-Mitglieder.' },
    16: { tier: 'Spezialist', tasks: ['Taktische Spezialeinheit für Geiselnahmen, Shoprobs und Razzien', 'Sichert Gefahrenbereiche ab und führt koordinierte Zugriffe durch', 'Nimmt regelmäßig an Taktik- und Schießtrainings teil'], req: 'Mindestens Rang 11+ im Streifendienst und bestandenes S.W.A.T.-Auswahlverfahren.', perms: 'Zugang zu S.W.A.T.-Ausrüstung, Einsatzfahrzeugen und taktischen Einsätzen.' },
    15: { tier: 'Spezialist', tasks: ['Führt eigenständige Ermittlungen gegen Gangs und kriminelle Gruppen', 'Wertet Beweise aus, führt Vernehmungen und schreibt Fallakten', 'Arbeitet eng mit FIB und Staatsanwaltschaft (Government) zusammen'], req: 'Bewährter Junior Detective mit sauberer, verlässlicher Aktenführung.', perms: 'Zivilstreife (nach Vorgabe), eigene Ermittlungsakten und Beweissicherung.' },
    14: { tier: 'Spezialist', tasks: ['Einstieg in das Detective Bureau', 'Unterstützt erfahrene Detectives bei Zeugengesprächen und Spurensicherung', 'Lernt den Aufbau rechtssicherer Ermittlungsakten'], req: 'Gutes RP-Verständnis, ruhige Arbeitsweise und Aufnahme ins Detective Bureau.', perms: 'Mitarbeit an Ermittlungsfällen unter Anleitung erfahrener Detectives.' },
    13: { tier: 'Spezialist', tasks: ['Bildet neue Recruits und Cadets in Theorie und Praxis aus', 'Fährt begleitete Ausbildungsstreifen und gibt ehrliches Feedback', 'Nimmt Grund- und Modulprüfungen ab'], req: 'Vorbildliches Verhalten, Geduld, Regelwerkssicherheit und FTO-Einweisung.', perms: 'Ausbildungs- und Prüfungsberechtigung für Recruits, Cadets und Probationary Officers.' },
    12: { tier: 'Spezialist', tasks: ['Spezialist für Verfolgungsjagden, Schwerpunktkontrollen und Luftunterstützung', 'Unterstützt Bodeneinheiten mit dem Helikopter bei Fluchten', 'Hilft bei Fahrsicherheits- und Präventionsaktionen'], req: 'Sehr sicheres Fahrverhalten, Flugschein (für ASU) und Einweisung.', perms: 'Zugang zu schnellen Pursuit-Fahrzeugen und LSPD-Helikoptern.' },
    11: { tier: 'Streifendienst', tasks: ['Koordiniert mehrere Streifenwagen bei größeren Einsätzen in der Stadt', 'Bildet die Schnittstelle zwischen Patrol Division und Spezialisten', 'Unterstützt Sergeants bei der Einteilung der Streifen'], req: 'Sehr erfahrener Master Officer mit starker Übersicht und Ruhe.', perms: 'Vor-Ort-Koordination mehrerer Streifen und Qualifikation für Spezialisierungen.' },
    10: { tier: 'Streifendienst', tasks: ['Routinierter Streifenbeamter mit starker Vorbildfunktion', 'Darf Cadets auf Streife mitnehmen und ihnen Tipps für den Alltag geben', 'Bearbeitet auch komplexe Einsätze souverän'], req: 'Konstante Aktivität als Senior Officer ohne negative Auffälligkeiten.', perms: 'Berechtigung zur Mitnahme von Cadets und Zugang zu erweiterten Streifenfahrzeugen.' },
    9: { tier: 'Streifendienst', tasks: ['Ansprechpartner für jüngere Officers auf Streife', 'Übernimmt bei kleineren Einsätzen die Koordination vor Ort', 'Sorgt für sauberes, bürgernahes Auftreten im Dienst'], req: 'Gute Leistung als Officer III und sicheres Auftreten im Funk und RP.', perms: 'Erweiterte Einsatzverantwortung im Streifendienst.' },
    8: { tier: 'Streifendienst', tasks: ['Fährt selbstständig Streife und übernimmt anspruchsvollere Notrufe', 'Hilft neuen Kollegen bei Fragen zu Gesetzen und Abläufen', 'Unterstützt bei größeren Kontrollen und Absperrungen'], req: 'Routinierte Arbeit als Officer II und zuverlässige Präsenz.', perms: 'Volle Streifenbefugnis inklusive Unterstützung bei Spezialeinsätzen.' },
    7: { tier: 'Streifendienst', tasks: ['Eigenständige Bearbeitung von Verkehrskontrollen, Notrufen und Festnahmen', 'Schreibt saubere Berichte und Akten', 'Festigt Funkdisziplin und Zusammenarbeit im Team'], req: 'Erfolgreiche Zeit als Officer I und gute Rückmeldungen der Supervisors.', perms: 'Standard-Streifenbefugnis und Teilnahme an Aufbaumodulen.' },
    6: { tier: 'Streifendienst', tasks: ['Erster vollwertiger Rang nach der Probezeit', 'Fährt reguläre Streife, bearbeitet Notrufe und Verkehrskontrollen', 'Sammelt Erfahrung im täglichen Umgang mit Bürgern und Gangs'], req: 'Erfolgreich abgeschlossene Probezeit als Probationary Officer.', perms: 'Vollwertige Streifen- und Dienstbefugnis in der Patrol Division.' },
    5: { tier: 'Ausbildung', tasks: ['Probezeit nach bestandener Grundprüfung', 'Fährt im normalen Streifendienst mit und zeigt, dass das Gelernte sitzt', 'Bekommt regelmäßig kurzes Feedback von FTOs und Sergeants'], req: 'Bestandene Grundausbildung als Police Cadet.', perms: 'Eingeschränkte Streifenbefugnis während der Probezeit.' },
    4: { tier: 'Ausbildung', tasks: ['Praktische Ausbildungsphase an der Seite eines FTOs', 'Übt Verkehrskontrollen, Funkdurchsagen, Rechte verlesen und Deeskalation', 'Bereitet sich auf die praktische Abschlussprüfung vor'], req: 'Abgeschlossene Theorie-Einweisung als Police Recruit.', perms: 'Streifenfahrten ausschließlich in Begleitung eines FTO oder Master Officers.' },
    3: { tier: 'Ausbildung', tasks: ['Beginn der Grundausbildung in der Police Academy', 'Lernt Funkcodes, Dienstvorschriften, Gesetze und Serverregeln', 'Nimmt an den ersten Einweisungen am Mission Row HQ teil'], req: 'Erfolgreiches Bewerbungsgespräch und Aufnahme in die Academy.', perms: 'Kein selbstständiger Streifendienst, Fokus auf Einweisung und Lernen.' },
    2: { tier: 'Ausbildung', tasks: ['Einstiegs- und Orientierungsphase direkt nach der Einstellung', 'Bekommt Ausrüstung, Funk-Zugang und Einführung ins Mission Row HQ', 'Schnuppert in den Ablauf des Departments hinein'], req: 'Angenommene Bewerbung beim LSPD.', perms: 'Beobachtungs- und Orientierungsstatus im HQ.' },
    1: { tier: 'Status', tasks: ['Vorübergehende Freistellung vom aktiven Dienst', 'Wird genutzt, solange ein Vorfall von Internal Affairs oder der Leitung geprüft wird', 'Nach Klärung erfolgt Rückkehr in den alten Rang oder entsprechende Maßnahme'], req: 'Wird nur bei laufenden Prüfungen oder Dienstvergehen temporär vergeben.', perms: 'Keine Dienst-, Funk- oder Einsatzbefugnis während der Suspendierung.' }
  };

  const rankList = document.querySelector('#rank-list');
  if (rankList) {
    const rows = Array.from(rankList.querySelectorAll('.rank-row'));
    const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
    const searchInput = document.querySelector('#rank-search');
    const emptyState = document.querySelector('#rank-empty');
    const countBadge = document.querySelector('#rank-count');
    let activeTier = 'all';

    const applyFilters = () => {
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      let vis = 0;
      rows.forEach((r) => {
        const tier = r.getAttribute('data-tier') || '';
        const show = (activeTier === 'all' || tier === activeTier) && (!q || r.textContent.toLowerCase().includes(q));
        r.style.display = show ? '' : 'none';
        if (show) vis += 1;
      });
      if (countBadge) countBadge.textContent = `${vis} / ${rows.length} Ränge`;
      if (emptyState) emptyState.style.display = vis === 0 ? 'block' : 'none';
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
    const progressFill = document.querySelector('#modal-progress-fill');
    let currentRank = null;

    const openRankModal = (num) => {
      if (!modalBackdrop || !rankDetails[num]) return;
      const row = rankList.querySelector(`.rank-row[data-rank="${num}"]`);
      const info = rankDetails[num];
      currentRank = num;

      modalRankNum.textContent = `Rang ${String(num).padStart(2, '0')} / 30`;
      modalTier.textContent = info.tier;
      modalTitle.textContent = row ? row.querySelector('.rank-title').textContent : `Rang ${num}`;
      modalDesc.textContent = row ? row.querySelector('.rank-desc').textContent : '';
      modalTasks.innerHTML = info.tasks.map((t) => `<li>${t}</li>`).join('');
      modalReq.textContent = info.req;
      modalPerms.textContent = info.perms;
      if (progressFill) progressFill.style.width = `${Math.round((num / 30) * 100)}%`;

      if (modalHigher) modalHigher.disabled = num >= 30;
      if (modalLower) modalLower.disabled = num <= 1;

      modalBackdrop.classList.add('is-open');
      modalBackdrop.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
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
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openRankModal(num); }
      });
    });

    modalClose?.addEventListener('click', closeRankModal);
    modalBackdrop?.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeRankModal(); });
    modalHigher?.addEventListener('click', () => { if (currentRank < 30) openRankModal(currentRank + 1); });
    modalLower?.addEventListener('click', () => { if (currentRank > 1) openRankModal(currentRank - 1); });

    document.addEventListener('keydown', (e) => {
      if (!modalBackdrop?.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeRankModal();
      if (e.key === 'ArrowLeft' && currentRank < 30) openRankModal(currentRank + 1);
      if (e.key === 'ArrowRight' && currentRank > 1) openRankModal(currentRank - 1);
    });

    // Deep-link hash support (#rang-30 .. #rang-1)
    const hashMatch = window.location.hash.match(/^#rang-(\d{1,2})$/);
    if (hashMatch) {
      const n = Number(hashMatch[1]);
      if (n >= 1 && n <= 30) setTimeout(() => openRankModal(n), 180);
    }
  }

  /* ------------------------------------------------------------------------
     10. Command Palette (Ctrl+K / Cmd+K Quick Search across whole Dossier)
     ------------------------------------------------------------------------ */
  const cmdItems = [
    { title: 'Start & Command Dossier', sub: 'Personalakte Scott Sanchez (#170396), Mission Row Live-Ansicht', tag: 'Seite 00', href: 'index.html' },
    { title: 'Warum genau ich Leader?', sub: 'Ex-Admin Erfahrung, Führungsstil, Vorher/Nachher Vergleich', tag: 'Kapitel 01', href: 'warum-ich.html' },
    { title: 'RP verbessern & Einsatz-Szenarien', sub: 'Interaktiver Szenario-Simulator, Reden vor Schießen, 30-Tage-Plan', tag: 'Kapitel 02', href: 'rp-konzept.html' },
    { title: 'Abteilungen & Organigramm', sub: 'Interaktiver Unit-Inspektor: PD, Academy, S.W.A.T., CID, IA, ASU', tag: 'Kapitel 03', href: 'abteilungen.html' },
    { title: 'Rangkonzept 30 bis 1', sub: 'Alle 30 Ränge anklickbar mit Aufgaben & Befugnissen', tag: 'Kapitel 04', href: 'rangkonzept.html' },
    { title: 'Schlusswort & Daten-Check', sub: 'Alle Bewerberdaten auf einen Blick & Abschluss', tag: 'Kapitel 05', href: 'schlusswort.html' },
    { title: 'Rang 30 · Chief of Police', sub: 'Leader des LSPD (Scott Sanchez) – Detailfenster öffnen', tag: 'Rang 30', href: 'rangkonzept.html#rang-30' },
    { title: 'Rang 29 · Deputy Chief of Police', sub: 'Stellvertretender Leader des LSPD', tag: 'Rang 29', href: 'rangkonzept.html#rang-29' },
    { title: 'Rang 25 · Captain (Abteilungsleitung)', sub: 'Leitung einer Hauptabteilung im High Command', tag: 'Rang 25', href: 'rangkonzept.html#rang-25' },
    { title: 'Rang 22 · Internal Affairs Inspector', sub: 'Neutrale Dienstaufsicht & Beschwerdeklärung', tag: 'Rang 22', href: 'rangkonzept.html#rang-22' },
    { title: 'Rang 16 · S.W.A.T. Operator', sub: 'Taktische Spezialeinheit für Geiselnahmen & Zugriffe', tag: 'Rang 16', href: 'rangkonzept.html#rang-16' },
    { title: 'Rang 15 · Detective (CID)', sub: 'Ermittlungen, Beweissicherung & Fallakten', tag: 'Rang 15', href: 'rangkonzept.html#rang-15' },
    { title: 'Rang 13 · Field Training Officer (FTO)', sub: 'Praxisausbilder für neue Recruits & Cadets', tag: 'Rang 13', href: 'rangkonzept.html#rang-13' }
  ];

  const cmdWrap = document.createElement('div');
  cmdWrap.className = 'cmd-backdrop';
  cmdWrap.setAttribute('aria-hidden', 'true');
  cmdWrap.innerHTML = `
    <div class="cmd-dialog" role="dialog" aria-modal="true" aria-label="Schnellsuche">
      <div class="cmd-input-wrap">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input type="search" class="cmd-input" placeholder="Kapitel, Abteilung oder Rang suchen (z. B. SWAT, Rang 30, Admin)..." aria-label="Schnellsuche">
      </div>
      <div class="cmd-results"></div>
    </div>`;
  document.body.appendChild(cmdWrap);

  const cmdInput = cmdWrap.querySelector('.cmd-input');
  const cmdResults = cmdWrap.querySelector('.cmd-results');

  const renderCmd = (q = '') => {
    const term = q.trim().toLowerCase();
    const list = cmdItems.filter((it) => !term || `${it.title} ${it.sub} ${it.tag}`.toLowerCase().includes(term));
    if (list.length === 0) {
      cmdResults.innerHTML = `<div style="padding:18px;text-align:center;color:var(--muted);font-size:.88rem;">Keine Treffer für „${q}“</div>`;
      return;
    }
    cmdResults.innerHTML = list.map((it, i) => `
      <a class="cmd-item${i === 0 ? ' is-selected' : ''}" href="${it.href}">
        <div><strong>${it.title}</strong><small>${it.sub}</small></div>
        <span class="chip chip-blue">${it.tag}</span>
      </a>`).join('');
  };

  const openCmd = () => {
    renderCmd('');
    cmdInput.value = '';
    cmdWrap.classList.add('is-open');
    cmdWrap.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => cmdInput.focus(), 40);
  };

  const closeCmd = () => {
    cmdWrap.classList.remove('is-open');
    cmdWrap.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  document.querySelectorAll('[data-cmd-open]').forEach((b) => b.addEventListener('click', openCmd));
  cmdInput.addEventListener('input', () => renderCmd(cmdInput.value));
  cmdInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const first = cmdResults.querySelector('.cmd-item');
      if (first) window.location.href = first.getAttribute('href');
    }
  });
  cmdWrap.addEventListener('click', (e) => { if (e.target === cmdWrap) closeCmd(); });

  /* ------------------------------------------------------------------------
     11. Copy Toast, Global Escape Handler & Floating Back-to-Top
     ------------------------------------------------------------------------ */
  const toast = document.createElement('div');
  toast.className = 'copy-toast';
  toast.setAttribute('role', 'status');
  document.body.appendChild(toast);
  let toastTimer = null;

  document.querySelectorAll('[data-copy]').forEach((el) => {
    el.setAttribute('title', 'Klicken zum Kopieren');
    el.addEventListener('click', async () => {
      const val = el.getAttribute('data-copy');
      if (!val) return;
      try {
        await navigator.clipboard.writeText(val);
        toast.textContent = `✓ In Zwischenablage kopiert: ${val}`;
        toast.classList.add('is-open');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('is-open'), 2000);
      } catch { /* ignore */ }
    });
  });

  const topBtn = document.createElement('button');
  topBtn.type = 'button';
  topBtn.className = 'back-to-top';
  topBtn.setAttribute('aria-label', 'Nach oben scrollen');
  topBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>`;
  document.body.appendChild(topBtn);

  const syncTop = () => topBtn.classList.toggle('is-visible', window.scrollY > 380);
  syncTop();
  window.addEventListener('scroll', syncTop, { passive: true });
  topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (cmdWrap.classList.contains('is-open')) closeCmd();
      else openCmd();
    }
    if (e.key === 'Escape') {
      if (cmdWrap.classList.contains('is-open')) closeCmd();
      if (lb.classList.contains('is-open')) closeLb();
      if (nav?.classList.contains('is-open')) setMenu(false);
    }
  });
})();
