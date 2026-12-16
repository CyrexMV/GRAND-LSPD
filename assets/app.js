/* ==========================================================================
   LSPD PERSONAL- & BEWERBUNGSAKTE // INTERACTIVE MDC ENGINE (app.js)
   Clean, Fast, Tactical: Theme · Tabs · Organigramm · Rank Drawer · Strg+K
   ========================================================================== */
(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } }
  };

  /* 1. Theme Switcher */
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const themeBtns = document.querySelectorAll('[data-theme-toggle]');
  const getTheme = () => (root.dataset.theme === 'light' ? 'light' : 'dark');

  const syncTheme = () => {
    const t = getTheme();
    themeBtns.forEach((b) => {
      b.setAttribute('aria-label', t === 'light' ? 'Dunkles Design aktivieren' : 'Helles Design aktivieren');
    });
    themeMeta?.setAttribute('content', t === 'light' ? '#f1f5fb' : '#060b14');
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

  /* 2. Tablet Live Clock, Scroll Progress Line & Mobile Menu */
  const clockEl = document.querySelector('[data-mdt-clock]');
  if (clockEl) {
    const updateClock = () => {
      const now = new Date();
      clockEl.textContent = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    };
    updateClock();
    setInterval(updateClock, 10000);
  }

  const viewport = document.querySelector('.mdt-viewport');
  const scrollLine = document.querySelector('.scroll-line');
  const onScroll = () => {
    if (!scrollLine) return;
    if (viewport && window.innerWidth > 720) {
      const max = viewport.scrollHeight - viewport.clientHeight;
      scrollLine.style.width = `${max > 0 ? Math.min((viewport.scrollTop / max) * 100, 100) : 0}%`;
    } else {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollLine.style.width = `${max > 0 ? Math.min((window.scrollY / max) * 100, 100) : 0}%`;
    }
  };
  onScroll();
  viewport?.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });

  const menuBtn = document.querySelector('[data-menu-toggle]');
  const nav = document.getElementById('site-nav');
  const setMenu = (open) => {
    if (!menuBtn || !nav) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  };
  menuBtn?.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  nav?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', (e) => {
    if (nav?.classList.contains('is-open') && !e.target.closest('#site-nav, [data-menu-toggle]')) setMenu(false);
  });

  /* 3. Clean Scroll Reveal (supports inner tablet viewport) */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const ioRoot = (viewport && window.innerWidth > 720) ? viewport : null;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            io.unobserve(e.target);
          }
        });
      },
      { root: ioRoot, threshold: 0.05, rootMargin: '0px 0px -16px 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* 4. MRPD 4-View Photo Switcher (index.html) */
  const viewer = document.querySelector('[data-mrpd-viewer]');
  if (viewer) {
    const slides = Array.from(viewer.querySelectorAll('.mrpd-slide'));
    const tabs = Array.from(viewer.querySelectorAll('.mrpd-tab'));
    const capTitle = viewer.querySelector('[data-cap-title]');
    const capSub = viewer.querySelector('[data-cap-sub]');

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => {
        slides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
        tabs.forEach((t, i) => t.classList.toggle('is-active', i === idx));
        if (capTitle) capTitle.textContent = tab.dataset.title || '';
        if (capSub) capSub.textContent = tab.dataset.sub || '';
      });
    });
  }

  /* 5. Protocol Tabs & Clickable SVG Organigramm */
  document.querySelectorAll('[data-tabs]').forEach((group) => {
    const btns = Array.from(group.querySelectorAll('[data-target]'));
    const panes = Array.from(group.querySelectorAll('.proto-pane'));
    const svgNodes = Array.from(document.querySelectorAll('[data-unit-node]'));

    const activate = (id) => {
      btns.forEach((b) => b.classList.toggle('is-active', b.dataset.target === id));
      panes.forEach((p) => p.classList.toggle('is-active', p.id === id));
      svgNodes.forEach((n) => n.classList.toggle('is-selected', n.dataset.unitNode === id));
    };

    btns.forEach((b) => b.addEventListener('click', () => activate(b.dataset.target)));
    svgNodes.forEach((n) => n.addEventListener('click', () => activate(n.dataset.unitNode)));
  });

  /* 6. Clean Photo Lightbox */
  const lb = document.createElement('div');
  lb.className = 'lightbox-backdrop';
  lb.setAttribute('aria-hidden', 'true');
  lb.innerHTML = `
    <div class="lightbox-inner" role="dialog" aria-modal="true" aria-label="Vollbild">
      <img src="" alt="">
      <div class="lightbox-bar">
        <span class="lightbox-caption"></span>
        <button type="button" class="close-btn" aria-label="Schließen">×</button>
      </div>
    </div>`;
  document.body.appendChild(lb);

  const lbImg = lb.querySelector('img');
  const lbCap = lb.querySelector('.lightbox-caption');
  const openLb = (src, alt, cap) => {
    lbImg.src = src;
    lbImg.alt = alt || '';
    lbCap.textContent = cap || alt || '';
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };
  const closeLb = () => {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  document.querySelectorAll('.photo-frame').forEach((frame) => {
    const img = frame.querySelector('img');
    if (!img) return;
    frame.addEventListener('click', () => openLb(img.currentSrc || img.src, img.alt, frame.querySelector('strong')?.textContent));
  });

  document.querySelector('.mrpd-stage')?.addEventListener('click', (e) => {
    const stage = e.currentTarget;
    const active = stage.querySelector('.mrpd-slide.is-active');
    if (active) openLb(active.currentSrc || active.src, active.alt, stage.querySelector('[data-cap-title]')?.textContent);
  });

  lb.querySelector('.close-btn')?.addEventListener('click', closeLb);
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });

  /* 7. Rank Database (30 -> 01) + Right-Side Personnel Record Drawer */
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
      if (countBadge) countBadge.textContent = `${vis} / ${rows.length}`;
      if (emptyState) emptyState.style.display = vis === 0 ? 'block' : 'none';
    };

    filterBtns.forEach((b) => {
      b.addEventListener('click', () => {
        filterBtns.forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        activeTier = b.dataset.filter || 'all';
        applyFilters();
      });
    });
    searchInput?.addEventListener('input', applyFilters);
    applyFilters();

    const drawerWrap = document.querySelector('#rank-drawer-backdrop');
    const dNum = document.querySelector('#drawer-rank-num');
    const dTier = document.querySelector('#drawer-tier');
    const dTitle = document.querySelector('#drawer-title');
    const dDesc = document.querySelector('#drawer-desc');
    const dTasks = document.querySelector('#drawer-tasks');
    const dReq = document.querySelector('#drawer-req');
    const dPerms = document.querySelector('#drawer-perms');
    const dFill = document.querySelector('#drawer-level-fill');
    const dClose = document.querySelector('#drawer-close');
    const dHigher = document.querySelector('#drawer-higher');
    const dLower = document.querySelector('#drawer-lower');
    let curRank = null;

    const openDrawer = (num) => {
      if (!drawerWrap || !rankDetails[num]) return;
      const row = rankList.querySelector(`.rank-row[data-rank="${num}"]`);
      const info = rankDetails[num];
      curRank = num;

      dNum.textContent = `RANG ${String(num).padStart(2, '0')} // 30`;
      dTier.textContent = info.tier;
      dTitle.textContent = row ? row.querySelector('.rank-title').textContent : `Rang ${num}`;
      dDesc.textContent = row ? row.querySelector('.rank-desc').textContent : '';
      dTasks.innerHTML = info.tasks.map((t) => `<li>${t}</li>`).join('');
      dReq.textContent = info.req;
      dPerms.textContent = info.perms;
      if (dFill) dFill.style.width = `${Math.round((num / 30) * 100)}%`;

      if (dHigher) dHigher.disabled = num >= 30;
      if (dLower) dLower.disabled = num <= 1;

      drawerWrap.classList.add('is-open');
      drawerWrap.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    };

    const closeDrawer = () => {
      if (!drawerWrap) return;
      drawerWrap.classList.remove('is-open');
      drawerWrap.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };

    rows.forEach((row) => {
      const n = Number(row.dataset.rank);
      row.setAttribute('tabindex', '0');
      row.setAttribute('role', 'button');
      row.addEventListener('click', () => openDrawer(n));
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDrawer(n); }
      });
    });

    dClose?.addEventListener('click', closeDrawer);
    drawerWrap?.addEventListener('click', (e) => { if (e.target === drawerWrap) closeDrawer(); });
    dHigher?.addEventListener('click', () => { if (curRank < 30) openDrawer(curRank + 1); });
    dLower?.addEventListener('click', () => { if (curRank > 1) openDrawer(curRank - 1); });

    document.addEventListener('keydown', (e) => {
      if (!drawerWrap?.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeDrawer();
      if ((e.key === 'ArrowUp' || e.key === 'ArrowLeft') && curRank < 30) openDrawer(curRank + 1);
      if ((e.key === 'ArrowDown' || e.key === 'ArrowRight') && curRank > 1) openDrawer(curRank - 1);
    });

    const hashMatch = window.location.hash.match(/^#rang-(\d{1,2})$/);
    if (hashMatch) {
      const n = Number(hashMatch[1]);
      if (n >= 1 && n <= 30) setTimeout(() => openDrawer(n), 150);
    }
  }

  /* 8. Command Palette (Strg+K) & Copy Notification */
  const cmdItems = [
    { title: 'Übersicht & Personalakte', sub: 'Scott Sanchez (#170396), Mission Row HQ & Kapitelübersicht', tag: 'Übersicht', href: 'index.html' },
    { title: 'Warum genau ich Leader?', sub: 'Ex-Admin Erfahrung, Führungsstil & verbindliche Standards', tag: 'Warum ich?', href: 'warum-ich.html' },
    { title: 'RP-Konzept & Einsatzprotokolle', sub: 'Eskalationsstufen, Einsatzfälle 01–04 & 4-Wochen-Plan', tag: 'RP-Konzept', href: 'rp-konzept.html' },
    { title: 'Abteilungen & Organigramm', sub: 'Patrol, Academy, S.W.A.T., Detective Bureau, IA & Air Support', tag: 'Abteilungen', href: 'abteilungen.html' },
    { title: 'Rangsystem (30 bis 01)', sub: 'Vollständige Rang-Datenbank mit ausziehbarer Dienstakte', tag: 'Rangsystem', href: 'rangkonzept.html' },
    { title: 'Schlusswort & Datenblatt', sub: 'Alle Stammdaten auf einen Blick & persönlicher Abschluss', tag: 'Schlusswort', href: 'schlusswort.html' },
    { title: 'Rang 30 · Chief of Police', sub: 'Leader des LSPD – Dienstakte direkt öffnen', tag: 'Rang 30', href: 'rangkonzept.html#rang-30' },
    { title: 'Rang 25 · Captain', sub: 'Abteilungsleitung im High Command', tag: 'Rang 25', href: 'rangkonzept.html#rang-25' },
    { title: 'Rang 16 · S.W.A.T. Operator', sub: 'Taktische Spezialeinheit', tag: 'Rang 16', href: 'rangkonzept.html#rang-16' },
    { title: 'Rang 15 · Detective', sub: 'Ermittlungsdienst CID', tag: 'Rang 15', href: 'rangkonzept.html#rang-15' }
  ];

  const cmdWrap = document.createElement('div');
  cmdWrap.className = 'cmd-backdrop';
  cmdWrap.setAttribute('aria-hidden', 'true');
  cmdWrap.innerHTML = `
    <div class="cmd-dialog" role="dialog" aria-modal="true" aria-label="Akten-Suche">
      <div class="cmd-input-wrap">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input type="search" class="cmd-input" placeholder="Akte durchsuchen (Kapitel, Einheit oder Rang)..." aria-label="Akte durchsuchen">
      </div>
      <div class="cmd-results"></div>
    </div>`;
  document.body.appendChild(cmdWrap);

  const cmdInput = cmdWrap.querySelector('.cmd-input');
  const cmdResults = cmdWrap.querySelector('.cmd-results');

  const renderCmd = (q = '') => {
    const t = q.trim().toLowerCase();
    const res = cmdItems.filter((i) => !t || `${i.title} ${i.sub} ${i.tag}`.toLowerCase().includes(t));
    cmdResults.innerHTML = res.length
      ? res.map((it, idx) => `
          <a class="cmd-item${idx === 0 ? ' is-selected' : ''}" href="${it.href}">
            <div><strong>${it.title}</strong><small>${it.sub}</small></div>
            <span class="tag tag-blue">${it.tag}</span>
          </a>`).join('')
      : `<div style="padding:16px;text-align:center;color:var(--muted);font-size:.85rem;">Kein Eintrag gefunden.</div>`;
  };

  const openCmd = () => {
    renderCmd('');
    cmdInput.value = '';
    cmdWrap.classList.add('is-open');
    cmdWrap.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => cmdInput.focus(), 30);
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

  const toast = document.createElement('div');
  toast.className = 'copy-toast';
  toast.setAttribute('role', 'status');
  document.body.appendChild(toast);
  let toastT = null;

  document.querySelectorAll('[data-copy]').forEach((el) => {
    el.setAttribute('title', 'Klicken zum Kopieren');
    el.addEventListener('click', async () => {
      const val = el.getAttribute('data-copy');
      if (!val) return;
      try {
        await navigator.clipboard.writeText(val);
        toast.textContent = `KOPIERT // ${val}`;
        toast.classList.add('is-open');
        clearTimeout(toastT);
        toastT = setTimeout(() => toast.classList.remove('is-open'), 1800);
      } catch { /* ignore */ }
    });
  });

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
