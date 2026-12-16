/* ==========================================================================
   SCOTT SANCHEZ // SPATIAL WORKSPACE ENGINE (app.js)
   Interactive Constellation Canvas · macOS Proximity Dock · 3D Glare
   Clickable SVG Organigramm · MDT Simulator · Slide-In Rank Drawer · Ctrl+K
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
     1. Theme Switcher (Dark / Light)
     ------------------------------------------------------------------------ */
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const themeBtns = document.querySelectorAll('[data-theme-toggle]');
  const getTheme = () => (root.dataset.theme === 'light' ? 'light' : 'dark');

  const syncTheme = () => {
    const t = getTheme();
    themeBtns.forEach((b) => {
      b.setAttribute('aria-label', t === 'light' ? 'Dunkles Design aktivieren' : 'Helles Design aktivieren');
    });
    themeMeta?.setAttribute('content', t === 'light' ? '#eaf1fb' : '#050a16');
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
     2. Interactive Constellation / Tactical Radar Background Canvas
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById('bg-canvas');
  if (canvas && !reduceMotion.matches) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, nodes = [];
    const mouse = { x: -9999, y: -9999 };

    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      const count = Math.min(Math.floor((w * h) / 26000), 48);
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.34,
        vy: (Math.random() - 0.5) * 0.34,
        r: Math.random() * 1.6 + 0.9
      }));
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    }, { passive: true });
    resize();

    const draw = () => {
      if (!document.hidden) {
        ctx.clearRect(0, 0, w, h);
        const isLight = getTheme() === 'light';
        const dotColor = isLight ? 'rgba(29,78,216,0.32)' : 'rgba(96,165,250,0.38)';

        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > w) n.vx *= -1;
          if (n.y < 0 || n.y > h) n.vy *= -1;

          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
          ctx.fillStyle = dotColor;
          ctx.fill();

          for (let j = i + 1; j < nodes.length; j++) {
            const m = nodes[j];
            const dx = n.x - m.x;
            const dy = n.y - m.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 145) {
              const alpha = (1 - dist / 145) * (isLight ? 0.11 : 0.15);
              ctx.beginPath();
              ctx.moveTo(n.x, n.y);
              ctx.lineTo(m.x, m.y);
              ctx.strokeStyle = isLight ? `rgba(29,78,216,${alpha})` : `rgba(56,189,248,${alpha})`;
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }

          const mdx = n.x - mouse.x;
          const mdy = n.y - mouse.y;
          const mdist = Math.hypot(mdx, mdy);
          if (mdist < 180) {
            const alpha = (1 - mdist / 180) * 0.28;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = `rgba(56,189,248,${alpha})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  /* ------------------------------------------------------------------------
     3. Live HUD Clock & Scroll Laser
     ------------------------------------------------------------------------ */
  const clockEl = document.querySelector('[data-live-clock]');
  if (clockEl) {
    const tickClock = () => {
      const now = new Date();
      clockEl.textContent = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    };
    tickClock();
    setInterval(tickClock, 1000);
  }

  const laser = document.querySelector('.scroll-laser');
  const onScroll = () => {
    if (!laser) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    laser.style.width = `${max > 0 ? Math.min((window.scrollY / max) * 100, 100) : 0}%`;
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ------------------------------------------------------------------------
     4. macOS-Style Floating Bottom Dock Proximity Magnification
     ------------------------------------------------------------------------ */
  const dock = document.querySelector('.spatial-dock');
  if (dock && finePointer.matches && !reduceMotion.matches) {
    const items = Array.from(dock.querySelectorAll('.dock-item'));
    dock.addEventListener('pointermove', (e) => {
      items.forEach((item) => {
        const r = item.getBoundingClientRect();
        const center = r.left + r.width / 2;
        const dist = Math.abs(e.clientX - center);
        const factor = Math.max(0, 1 - dist / 150);
        const scale = 1 + factor * 0.16;
        const lift = factor * -7;
        item.style.transform = `translateY(${lift.toFixed(1)}px) scale(${scale.toFixed(3)})`;
      });
    });
    dock.addEventListener('pointerleave', () => {
      items.forEach((item) => { item.style.transform = ''; });
    });
  }

  /* ------------------------------------------------------------------------
     5. Scroll Reveals, Counters, Ring Gauges & 3D Glare
     ------------------------------------------------------------------------ */
  const animateCount = (el) => {
    const target = Number(el.dataset.count);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const dur = 1100;
    const t0 = performance.now();
    const frame = (now) => {
      const p = Math.min((now - t0) / dur, 1);
      const val = Math.round(target * (1 - (1 - p) ** 4));
      el.textContent = `${prefix}${val}${suffix}`;
      if (p < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  const revealTargets = document.querySelectorAll('[data-reveal], [data-count]');
  const triggerReveal = (el) => {
    el.classList.add('is-visible');
    if (el.dataset.count && !el.dataset.counted && !reduceMotion.matches) {
      el.dataset.counted = '1';
      animateCount(el);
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
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach(triggerReveal);
  }

  if (finePointer.matches && !reduceMotion.matches) {
    document.querySelectorAll('.glare-tile, .holo-id-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        card.style.setProperty('--mx', `${x}px`);
        card.style.setProperty('--my', `${y}px`);
        if (card.classList.contains('holo-id-card')) {
          const rx = ((y / r.height) - 0.5) * -7;
          const ry = ((x / r.width) - 0.5) * 7;
          card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        }
      });
      card.addEventListener('pointerleave', () => {
        if (card.classList.contains('holo-id-card')) card.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. Interactive MRPD Station Switcher (index.html)
     ------------------------------------------------------------------------ */
  const station = document.querySelector('[data-station]');
  if (station) {
    const photos = Array.from(station.querySelectorAll('.station-photo'));
    const pins = Array.from(station.querySelectorAll('[data-pin]'));
    const titleEl = station.querySelector('[data-st-title]');
    const subEl = station.querySelector('[data-st-sub]');
    const tagEl = station.querySelector('[data-st-tag]');
    let cur = 0;
    let timer = null;

    const selectPin = (idx) => {
      cur = (idx + photos.length) % photos.length;
      photos.forEach((p, i) => p.classList.toggle('is-active', i === cur));
      pins.forEach((b) => b.classList.toggle('is-active', Number(b.dataset.pin) === cur));
      const activeBtn = pins.find((b) => Number(b.dataset.pin) === cur);
      if (activeBtn) {
        if (titleEl) titleEl.textContent = activeBtn.dataset.title || '';
        if (subEl) subEl.textContent = activeBtn.dataset.sub || '';
        if (tagEl) tagEl.textContent = activeBtn.dataset.tag || '';
      }
    };

    const autoLoop = () => {
      if (reduceMotion.matches) return;
      clearInterval(timer);
      timer = setInterval(() => selectPin(cur + 1), 5400);
    };

    pins.forEach((btn) => {
      btn.addEventListener('click', () => {
        selectPin(Number(btn.dataset.pin));
        autoLoop();
      });
    });

    station.addEventListener('pointerenter', () => clearInterval(timer));
    station.addEventListener('pointerleave', autoLoop);
    autoLoop();
  }

  /* ------------------------------------------------------------------------
     7. Interactive MDT Simulator / Mode Toggle / Clickable SVG Organigramm
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-mdt]').forEach((mdt) => {
    const tabs = Array.from(mdt.querySelectorAll('[data-target]'));
    const panes = Array.from(mdt.querySelectorAll('.mdt-pane'));
    const svgNodes = Array.from(document.querySelectorAll('[data-org-node]'));

    const activate = (id) => {
      tabs.forEach((t) => t.classList.toggle('is-active', t.dataset.target === id));
      panes.forEach((p) => p.classList.toggle('is-active', p.id === id));
      svgNodes.forEach((n) => n.classList.toggle('is-selected', n.dataset.orgNode === id));
    };

    tabs.forEach((t) => t.addEventListener('click', () => activate(t.dataset.target)));
    svgNodes.forEach((n) => n.addEventListener('click', () => activate(n.dataset.orgNode)));
  });

  /* ------------------------------------------------------------------------
     8. Photo Lightbox
     ------------------------------------------------------------------------ */
  const lb = document.createElement('div');
  lb.className = 'lightbox-backdrop';
  lb.setAttribute('aria-hidden', 'true');
  lb.innerHTML = `
    <div class="lightbox-inner" role="dialog" aria-modal="true" aria-label="Vollbild">
      <img src="" alt="">
      <div class="lightbox-bar">
        <span class="lightbox-caption"></span>
        <button type="button" class="close-circle" aria-label="Schließen">×</button>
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

  document.querySelectorAll('.photo-card').forEach((card) => {
    const img = card.querySelector('img');
    if (!img) return;
    card.addEventListener('click', () => {
      openLb(img.currentSrc || img.src, img.alt, card.querySelector('strong')?.textContent);
    });
  });

  document.querySelector('.station-viewport')?.addEventListener('click', (e) => {
    const vp = e.currentTarget;
    const active = vp.querySelector('.station-photo.is-active');
    if (active) openLb(active.currentSrc || active.src, active.alt, vp.querySelector('[data-st-title]')?.textContent);
  });

  lb.querySelector('.close-circle')?.addEventListener('click', closeLb);
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });

  /* ------------------------------------------------------------------------
     9. Rank Matrix (30 -> 01) + Slide-In Right Personnel Drawer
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
    14: { tier: 'Spezialist', tasks: ['Einstieg in das Detective Bureau', 'Unterstützt erfahrene Detectives bei Zeugengesprächen und Spurensicherung', 'Lernt den Aufbau rechtssicherer Ermittlungsakten'], req: 'Gutes RP-Verständnis, ruhige Arbeitsweise und Aufnahme ins Detective Bureau.', perms: 'Mitarbeit an Ermittlungsfällen unter Anleitung erfahrene Detectives.' },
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
    const svgTierBars = Array.from(document.querySelectorAll('[data-svg-tier]'));
    const searchInput = document.querySelector('#rank-search');
    const emptyState = document.querySelector('#rank-empty');
    const countBadge = document.querySelector('#rank-count');
    let activeTier = 'all';

    const setTier = (tier) => {
      activeTier = tier;
      filterBtns.forEach((b) => b.classList.toggle('active', b.dataset.filter === tier));
      applyFilters();
    };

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

    filterBtns.forEach((b) => b.addEventListener('click', () => setTier(b.dataset.filter || 'all')));
    svgTierBars.forEach((bar) => {
      bar.style.cursor = 'pointer';
      bar.addEventListener('click', () => setTier(bar.dataset.svgTier));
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
    const dFill = document.querySelector('#drawer-power-fill');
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
      if (n >= 1 && n <= 30) setTimeout(() => openDrawer(n), 180);
    }
  }

  /* ------------------------------------------------------------------------
     10. Command Palette (Strg+K) & Copy Toast
     ------------------------------------------------------------------------ */
  const cmdItems = [
    { title: '00 · Akte & Workspace', sub: 'Personalakte Scott Sanchez (#170396), MRPD Radar & Schnellzugriff', tag: 'Start', href: 'index.html' },
    { title: '01 · Warum genau ich?', sub: 'Admin-Team Erfahrung, Kompetenz-Radar & Vorher/Nachher-Umschalter', tag: 'Person', href: 'warum-ich.html' },
    { title: '02 · RP-Plan & Funk-MDT', sub: 'Interaktives Einsatz-Terminal, Eskalationsstufen & 4-Wochen-Plan', tag: 'RP-Vision', href: 'rp-konzept.html' },
    { title: '03 · Units & Live-Organigramm', sub: 'Klickbares SVG-Netzwerk: Patrol, Academy, S.W.A.T., CID, IA & ASU', tag: 'Units', href: 'abteilungen.html' },
    { title: '04 · Rang-Datenbank (30 bis 01)', sub: 'Alle 30 Ränge mit Rechts-Drawer-Akte, Suche & Stufenfilter', tag: '30–01', href: 'rangkonzept.html' },
    { title: '05 · Finale & 3D Dienstausweis', sub: 'Holografische LSPD-ID-Card (#170396) & persönliches Schlusswort', tag: 'Finale', href: 'schlusswort.html' },
    { title: 'Rang 30 · Chief of Police', sub: 'Gesamtleitung LSPD – Personalakte direkt öffnen', tag: 'Rang 30', href: 'rangkonzept.html#rang-30' },
    { title: 'Rang 25 · Captain', sub: 'Abteilungsleitung im High Command', tag: 'Rang 25', href: 'rangkonzept.html#rang-25' },
    { title: 'Rang 16 · S.W.A.T. Operator', sub: 'Taktische Spezialeinheit', tag: 'Rang 16', href: 'rangkonzept.html#rang-16' },
    { title: 'Rang 15 · Detective (CID)', sub: 'Ermittlungen & Beweissicherung', tag: 'Rang 15', href: 'rangkonzept.html#rang-15' },
    { title: 'Rang 13 · Field Training Officer', sub: 'Praxisausbilder für neue Officers', tag: 'Rang 13', href: 'rangkonzept.html#rang-13' }
  ];

  const cmdWrap = document.createElement('div');
  cmdWrap.className = 'cmd-backdrop';
  cmdWrap.setAttribute('aria-hidden', 'true');
  cmdWrap.innerHTML = `
    <div class="cmd-dialog" role="dialog" aria-modal="true" aria-label="Schnellsuche">
      <div class="cmd-input-wrap">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input type="search" class="cmd-input" placeholder="Suche nach Bereich, Unit oder Rang (z. B. SWAT, Rang 30, Admin)..." aria-label="Schnellsuche">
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
            <span class="pill-badge blue">${it.tag}</span>
          </a>`).join('')
      : `<div style="padding:18px;text-align:center;color:var(--muted);font-size:.86rem;">Kein Treffer für „${q}“</div>`;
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
        toast.textContent = `✓ Kopiert: ${val}`;
        toast.classList.add('is-open');
        clearTimeout(toastT);
        toastT = setTimeout(() => toast.classList.remove('is-open'), 1900);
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
    }
  });
})();
