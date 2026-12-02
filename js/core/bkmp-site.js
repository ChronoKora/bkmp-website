    bkmpInitTheme();
    bkmpInitAccentColor();
    window.addEventListener('load', () => document.body.classList.add('page-loaded'));
    document.addEventListener('visibilitychange', () => {
      document.body.classList.toggle('page-hidden', document.hidden);
    });

    /* ---------------- Swipe-Tabs ---------------- */
    const track = document.getElementById('panelsTrack');
    const viewport = document.getElementById('panelsViewport');
    const tabBtns = document.querySelectorAll('.tab-btn');
    const panels = document.querySelectorAll('.panel');
    const prevBtn = document.getElementById('prevTab');
    const nextBtn = document.getElementById('nextTab');
    let current = 0;
    const total = tabBtns.length;
    const savedTab = Number(sessionStorage.getItem('bkmp-active-tab') || 0);
    const newsTabIndex = [...tabBtns].findIndex(b => b.textContent.trim().startsWith("Was gibt's Neues?"));
    /* goTo() ruft bkmpSyncNewsTabDot() auf, die auf "data" (weiter unten im
       Script mit const deklariert) zugreift. goTo() selbst wird aber schon
       HIER, ganz am Anfang des Scripts, fuer die initiale Tab-Wiederherstellung
       aufgerufen - "data" ist an dieser Stelle noch in der Temporal Dead Zone.
       Ohne dieses Flag wuerde JEDER Aufruf von goTo() (auch jeder spaetere
       Tab-Klick) einen "Cannot access 'data' before initialization"-Fehler
       werfen und die Ausfuehrung des GESAMTEN restlichen Scripts abbrechen -
       nicht nur den News-Punkt, sondern buchstaeblich alles danach (Kartenideen,
       Investoren, Achievements, ...). bkmpDataReady wird direkt nach der
       echten Initialisierung von "data" weiter unten auf true gesetzt. */
    let bkmpDataReady = false;

    /* .panels-track ist eine Flex-Reihe mit allen 10 Panels nebeneinander -
       auch mit align-items:flex-start (siehe style.css) bestimmt trotzdem
       IMMER das hoechste Panel die Eigenhoehe der Reihe (so rechnet Flexbox
       die Kreuzachsen-Groesse einer Zeile aus, unabhaengig von align-items).
       Die Kartendatenbank ist mit ~14500px (viele Karten) mit Abstand am
       hoechsten, wodurch .panels-viewport (overflow:hidden) auf diese Hoehe
       mitwuchs und JEDE andere, eigentlich kurze Seite genauso lang
       scrollbar machte (Spieler-Meldung: "auf allen Seiten endlos
       scrollen"). Fix: die Viewport-Hoehe wird explizit auf die Hoehe NUR
       des gerade aktiven Panels gesetzt - bei jedem Tab-Wechsel neu, plus
       einmal verzoegert danach (faengt Karten/Investoren/... ab, die erst
       nach dem Tab-Wechsel asynchron nachgeladen werden) und bei jedem
       Fenster-Resize. Bewusst KEIN ResizeObserver hier - der reagiert auch
       auf Groessenaenderungen, die durch das eigene Setzen von
       viewport.style.height indirekt ausgeloest werden, und kann sich damit
       leicht aufschaukeln. */
    function bkmpSyncPanelHeight() {
      viewport.style.height = panels[current].scrollHeight + 'px';
    }
    window.addEventListener('resize', bkmpSyncPanelHeight);

    function goTo(index, options = {}) {
      current = Math.max(0, Math.min(total - 1, index));
      track.style.transform = `translate3d(-${current * 100}%, 0, 0)`;
      tabBtns.forEach((btn, i) => {
        const active = i === current;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      panels.forEach((panel, i) => panel.classList.toggle('active-panel', i === current));
      bkmpSyncPanelHeight();
      setTimeout(bkmpSyncPanelHeight, 400);
      if (!options.skipSave) sessionStorage.setItem('bkmp-active-tab', String(current));
      if (window.bkmpEnhanceImages) window.bkmpEnhanceImages(panels[current]);
      if (typeof bkmpSyncNewsTabDot === 'function') bkmpSyncNewsTabDot();
    }

    tabBtns.forEach((btn, i) => {
      btn.setAttribute('role', 'tab');
      btn.setAttribute('id', 'tab-' + i);
      btn.setAttribute('aria-controls', panels[i].id);
      btn.setAttribute('aria-selected', btn.classList.contains('active') ? 'true' : 'false');
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', 'tab-' + i);
      btn.addEventListener('click', () => goTo(Number(btn.dataset.index)));
    });
    prevBtn.addEventListener('click', () => goTo(current - 1));
    nextBtn.addEventListener('click', () => goTo(current + 1));
    goTo(Number.isFinite(savedTab) ? savedTab : 0, { skipSave: true });

    document.addEventListener('keydown', e => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') goTo(current - 1);
      if (e.key === 'ArrowRight') goTo(current + 1);
    });

    // Touch-Swipe
    let touchStartX = null;
    viewport.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
    viewport.addEventListener('touchend', e => {
      if (touchStartX === null) return;
      const diff = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(diff) > 50) {
        diff < 0 ? goTo(current + 1) : goTo(current - 1);
      }
      touchStartX = null;
    });

    /* ---------------- Kleines Easter Egg ---------------- */
    const easterTarget = 'bkmp';
    let easterBuffer = '';
    const dracheTarget = 'drache';
    let dracheBuffer = '';
    const philTarget = 'phil';
    let philBuffer = '';
    const creeperTarget = 'creeper';
    let creeperBuffer = '';
    const matrixTarget = 'matrix';
    let matrixBuffer = '';
    const zerathorTarget = 'zerathor';
    let zerathorBuffer = '';
    const swbkTarget = '/sw bk';
    let swbkBuffer = '';
    let konamiBuffer = [];
    const konamiCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

    const BKMP_AURA_KEY = 'bkmp-aura-active';
    if (localStorage.getItem(BKMP_AURA_KEY) === '1') document.body.classList.add('bkmp-aura-active');

    function triggerBkmpEasterEgg() {
      const auraNowActive = !document.body.classList.contains('bkmp-aura-active');
      document.body.classList.toggle('bkmp-aura-active', auraNowActive);
      try { localStorage.setItem(BKMP_AURA_KEY, auraNowActive ? '1' : '0'); } catch (e) {}

      if (document.getElementById('bkmpEasterEgg')) return;
      const overlay = document.createElement('div');
      overlay.id = 'bkmpEasterEgg';
      overlay.className = 'bkmp-easter';
      const sparkles = Array.from({ length: 18 }, (_, i) => `<span style="--i:${i}"></span>`).join('');
      overlay.innerHTML = `
        <div class="bkmp-easter-card">
          <small>BKMP Secret</small>
          <strong>${auraNowActive ? 'Aura aktiviert' : 'Aura deaktiviert'}</strong>
          <p>${auraNowActive ? '+2% Style, +2% Flow, +96% gute Laune.' : 'Bis zum nächsten Mal.'}</p>
        </div>
        ${sparkles}
      `;
      document.body.appendChild(overlay);
      document.body.classList.add('bkmp-boost');
      requestAnimationFrame(() => overlay.classList.add('visible'));
      setTimeout(() => {
        overlay.classList.remove('visible');
        document.body.classList.remove('bkmp-boost');
        setTimeout(() => overlay.remove(), 450);
      }, 3600);
    }

    function triggerBkmpLootRain() {
      if (document.getElementById('bkmpLootRain')) return;
      const loot = ['💎', '💰', '⚡', '🗺️', '🏆', '🍀'];
      const overlay = document.createElement('div');
      overlay.id = 'bkmpLootRain';
      overlay.className = 'bkmp-loot-rain';
      const pieces = Array.from({ length: 26 }, (_, i) => {
        const emoji = loot[i % loot.length];
        const left = Math.round(Math.random() * 100);
        const duration = (2.6 + Math.random() * 1.8).toFixed(2);
        const delay = (Math.random() * 1.2).toFixed(2);
        const size = (1.3 + Math.random() * 1.2).toFixed(2);
        return `<span style="left:${left}%; animation-duration:${duration}s; animation-delay:${delay}s; font-size:${size}rem;">${emoji}</span>`;
      }).join('');
      overlay.innerHTML = pieces;
      document.body.appendChild(overlay);
      const banner = document.createElement('div');
      banner.className = 'bkmp-loot-rain-banner';
      banner.textContent = 'Konami-Code aktiviert — Loot-Regen!';
      overlay.appendChild(banner);
      requestAnimationFrame(() => banner.classList.add('visible'));
      setTimeout(() => {
        banner.classList.remove('visible');
        setTimeout(() => overlay.remove(), 500);
      }, 4200);
    }

    function triggerBkmpFireEasterEgg() {
      if (document.getElementById('bkmpFireOverlay')) return;
      const overlay = document.createElement('div');
      overlay.id = 'bkmpFireOverlay';
      overlay.className = 'bkmp-fire';
      const flames = Array.from({ length: 22 }, () => {
        const left = Math.round(Math.random() * 100);
        const duration = (1.1 + Math.random() * 0.9).toFixed(2);
        const delay = (Math.random() * 0.5).toFixed(2);
        const size = (1.6 + Math.random() * 1.6).toFixed(2);
        return `<span style="left:${left}%; animation-duration:${duration}s; animation-delay:${delay}s; font-size:${size}rem;">🔥</span>`;
      }).join('');
      overlay.innerHTML = flames;
      document.body.appendChild(overlay);
      document.body.classList.add('bkmp-burning');
      setTimeout(() => {
        document.body.classList.remove('bkmp-burning');
        overlay.classList.add('fading');
        setTimeout(() => overlay.remove(), 500);
      }, 1800);
    }

    /* Easter Egg: "phil" tippen spielt einen Sound ab */
    function triggerBkmpPhilEasterEgg() {
      try {
        const audio = new Audio('assets/phil.mp3');
        audio.volume = 0.85;
        audio.play().catch(() => {});
      } catch (e) {}
    }

    /* Easter Egg: "creeper" tippen - Zischen, Wackeln, Entwarnung */
    function bkmpPlayHissSound() {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const bufferSize = ctx.sampleRate * 1.1;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 900;
        const gain = ctx.createGain();
        gain.gain.value = 0.35;
        noise.connect(filter).connect(gain).connect(ctx.destination);
        noise.start();
        noise.onended = () => ctx.close();
      } catch (e) {}
    }

    function triggerBkmpCreeperEasterEgg() {
      if (document.getElementById('bkmpCreeperOverlay')) return;
      bkmpPlayHissSound();
      document.body.classList.add('bkmp-creeper-shake');
      const overlay = document.createElement('div');
      overlay.id = 'bkmpCreeperOverlay';
      overlay.className = 'bkmp-creeper-flash';
      document.body.appendChild(overlay);
      setTimeout(() => {
        document.body.classList.remove('bkmp-creeper-shake');
        overlay.classList.add('bkmp-creeper-defused');
        overlay.innerHTML = '<div class="bkmp-creeper-message">Puh... nochmal gutgegangen. 🟩</div>';
        setTimeout(() => overlay.remove(), 1800);
      }, 1100);
    }

    /* Easter Egg: "zerathor" tippen - Boss-Erwachen (Drachen-Brüll-Sound, Bildschirm-Flash+Shake) */
    function bkmpPlayZerathorRoar() {
      try {
        const audio = new Audio('assets/zerathor-roar.mp3');
        audio.volume = 0.45;
        audio.play().catch(() => {});
        return audio;
      } catch (e) { return null; }
    }

    function triggerBkmpZerathorEasterEgg() {
      if (document.getElementById('bkmpZerathorOverlay')) return;
      const audio = bkmpPlayZerathorRoar();
      document.body.classList.add('bkmp-zerathor-shake');
      const overlay = document.createElement('div');
      overlay.id = 'bkmpZerathorOverlay';
      overlay.className = 'bkmp-zerathor-flash';
      overlay.innerHTML = '<div class="bkmp-zerathor-message">ZERATHOR ist erwacht 🐉</div>';
      document.body.appendChild(overlay);
      const fadeOutZerathor = () => {
        document.body.classList.remove('bkmp-zerathor-shake');
        overlay.classList.add('bkmp-zerathor-fading');
        setTimeout(() => overlay.remove(), 700);
      };
      /* Blendet aus, sobald der Bruell-Sound zu Ende ist (statt einer fest
         verdrahteten Millisekundenzahl) - Spieler-Wunsch "Animation genau
         so lange wie der Sound". 12s-Fallback falls Autoplay blockiert wird
         und "ended" nie feuert. */
      if (audio) {
        audio.addEventListener('ended', fadeOutZerathor, { once: true });
        setTimeout(fadeOutZerathor, 12000);
      } else {
        setTimeout(fadeOutZerathor, 1500);
      }
    }

    /* Easter Egg (02.10.2026): "/sw bk" tippen - genau der Befehl, mit dem man
       ingame zu unserem Shop warpt. Lila Nether-Portal-Wirbel, Minecraft-Chat-
       Zeilen ("Teleportiere..."), danach sanfter Sprung nach ganz oben und
       ein Titel wie nach einem echten Warp. Portal-Rauschen per WebAudio
       (kein neues Audio-Asset noetig), Ablauf ~3,4s, reduzierte Bewegung
       respektiert (siehe style.css .bkmp-swbk-*). */
    function bkmpPlayPortalWhoosh() {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const duration = 1.6;
        const bufferSize = Math.floor(ctx.sampleRate * duration);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) samples[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / bufferSize);
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 6;
        filter.frequency.setValueAtTime(180, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(1400, ctx.currentTime + duration * 0.7);
        filter.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + duration);
        const gain = ctx.createGain();
        gain.gain.value = 0.5;
        noise.connect(filter).connect(gain).connect(ctx.destination);
        noise.start();
        noise.onended = () => ctx.close();
      } catch (e) {}
    }

    function triggerBkmpSwbkTeleport() {
      if (document.getElementById('bkmpSwbkOverlay')) return;
      bkmpPlayPortalWhoosh();
      const overlay = document.createElement('div');
      overlay.id = 'bkmpSwbkOverlay';
      overlay.className = 'bkmp-swbk';
      overlay.setAttribute('aria-hidden', 'true');
      const particles = Array.from({ length: 24 }, () => {
        const left = Math.round(Math.random() * 100);
        const top = Math.round(40 + Math.random() * 60);
        const duration = (1.4 + Math.random() * 1.2).toFixed(2);
        const delay = (Math.random() * 0.8).toFixed(2);
        return `<span style="left:${left}%; top:${top}%; animation-duration:${duration}s; animation-delay:${delay}s;"></span>`;
      }).join('');
      overlay.innerHTML = `
        <div class="bkmp-swbk-portal"></div>
        <div class="bkmp-swbk-particles">${particles}</div>
        <div class="bkmp-swbk-chat">
          <p><span class="bkmp-swbk-chat-me">&gt;</span> /sw bk</p>
          <p class="bkmp-swbk-chat-sys">Teleportiere zu <strong>bk</strong>...</p>
        </div>
        <div class="bkmp-swbk-title">
          <strong>BK Investment</strong>
          <small>Warp erfolgreich – willkommen im Shop!</small>
        </div>`;
      document.body.appendChild(overlay);
      requestAnimationFrame(() => overlay.classList.add('visible'));
      setTimeout(() => {
        overlay.classList.add('arrived');
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
      }, 1300);
      setTimeout(() => {
        overlay.classList.remove('visible');
        setTimeout(() => overlay.remove(), 500);
      }, 3400);
    }

    /* Easter Egg: 7x aufs Banner klicken - Diamanten-Regen + Cha-Ching */
    function bkmpPlayChaChing() {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        [880, 1318.5].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.frequency.value = freq;
          osc.type = 'sine';
          gain.gain.setValueAtTime(0.25, ctx.currentTime + i * 0.09);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.09 + 0.35);
          osc.connect(gain).connect(ctx.destination);
          osc.start(ctx.currentTime + i * 0.09);
          osc.stop(ctx.currentTime + i * 0.09 + 0.4);
        });
        setTimeout(() => ctx.close(), 700);
      } catch (e) {}
    }

    function triggerBkmpDiamondRain() {
      if (document.getElementById('bkmpDiamondRain')) return;
      bkmpPlayChaChing();
      const loot = ['💎', '💵', '🤑'];
      const overlay = document.createElement('div');
      overlay.id = 'bkmpDiamondRain';
      overlay.className = 'bkmp-loot-rain';
      const pieces = Array.from({ length: 30 }, (_, i) => {
        const emoji = loot[i % loot.length];
        const left = Math.round(Math.random() * 100);
        const duration = (2.4 + Math.random() * 1.8).toFixed(2);
        const delay = (Math.random() * 1).toFixed(2);
        const size = (1.4 + Math.random() * 1.3).toFixed(2);
        return `<span style="left:${left}%; animation-duration:${duration}s; animation-delay:${delay}s; font-size:${size}rem;">${emoji}</span>`;
      }).join('');
      overlay.innerHTML = pieces;
      document.body.appendChild(overlay);
      const banner = document.createElement('div');
      banner.className = 'bkmp-loot-rain-banner';
      banner.textContent = 'Diamanten-Regen! 💎';
      overlay.appendChild(banner);
      requestAnimationFrame(() => banner.classList.add('visible'));
      setTimeout(() => {
        banner.classList.remove('visible');
        setTimeout(() => overlay.remove(), 500);
      }, 4200);
    }

    let bkmpBannerClickCount = 0;
    let bkmpBannerClickResetTimer = null;
    const bkmpHeroBannerEl = document.querySelector('.hero-banner');
    if (bkmpHeroBannerEl) {
      bkmpHeroBannerEl.style.cursor = 'pointer';
      bkmpHeroBannerEl.addEventListener('mousedown', e => e.preventDefault());
      bkmpHeroBannerEl.addEventListener('click', () => {
        bkmpBannerClickCount++;
        clearTimeout(bkmpBannerClickResetTimer);
        bkmpBannerClickResetTimer = setTimeout(() => { bkmpBannerClickCount = 0; }, 2500);
        if (bkmpBannerClickCount >= 7) {
          bkmpBannerClickCount = 0;
          triggerBkmpDiamondRain();
          if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('diamond');
        }
      });
    }

    /* ---------------- Easter Egg: "Positivmodus" (19.08.2026) ----------------
       Nutzerauftrag "Easter Egg Idee die komplett ausflippt" nach Inspiration
       durch den Feedback-Board-Eintrag von DerJannikHase ("Positiv-Modus" -
       alle Zahlen gruen faerben, rein zum Spass, ohne echte Datenaenderung).
       5x schnell auf die (immer rot gestylte, siehe .stat-value.negative in
       style.css) "Ausgaben"-Kachel klicken - identisches Klick-Zaehler-Muster
       wie egg_diamond oben (bkmpBannerClickCount/triggerBkmpDiamondRain). */
    let bkmpExpenseClickCount = 0;
    let bkmpExpenseClickResetTimer = null;
    const bkmpStatExpensesEl = document.getElementById('statExpenses');
    const bkmpExpenseCardEl = bkmpStatExpensesEl ? bkmpStatExpensesEl.closest('.stat-card') : null;
    if (bkmpExpenseCardEl) {
      bkmpExpenseCardEl.style.cursor = 'pointer';
      bkmpExpenseCardEl.addEventListener('click', () => {
        bkmpExpenseClickCount++;
        clearTimeout(bkmpExpenseClickResetTimer);
        bkmpExpenseClickResetTimer = setTimeout(() => { bkmpExpenseClickCount = 0; }, 2500);
        if (bkmpExpenseClickCount >= 5) {
          bkmpExpenseClickCount = 0;
          triggerBkmpPositivmodus();
        }
      });
    }

    /* Findet JEDE aktuell sichtbare rot gestylte Finanz-Zahl auf der Seite
       (immer die "Ausgaben"-Kachel, "Netto Gewinn" nur wenn gerade negativ,
       plus jede rote Zeile in "Alle Einträge") und klatscht per fixed-
       positionierten Overlay-Spans (kein Eingriff in die eigentlichen
       Elemente/ihr Layout) einen gruenen Post-it drauf - rein kosmetisch,
       reine Fake-Overlays, KEINE echte Zahl wird jemals veraendert. */
    function bkmpPositivmodusFindRedTargets() {
      const targets = [];
      const statExpenses = document.getElementById('statExpenses');
      if (statExpenses) targets.push(statExpenses);
      const statNet = document.getElementById('statNet');
      if (statNet && statNet.classList.contains('negative')) targets.push(statNet);
      document.querySelectorAll('.ledger-row .amount.out').forEach(el => targets.push(el));
      return targets;
    }

    function triggerBkmpPositivmodus() {
      if (document.getElementById('bkmpPositivmodusOverlay')) return;
      document.body.classList.add('bkmp-positivmodus-shake');
      setTimeout(() => document.body.classList.remove('bkmp-positivmodus-shake'), 500);
      bkmpShowJannikToast('🙈 NEIN NEIN NEIN, ICH SEHE DAS NICHT!', 2400);

      /* Bugfix 21.08.2026 (Nutzer-Meldung: "wenn ich scrolle verrutscht ja
         alles") - die Post-its werden weiter unten einmalig per
         getBoundingClientRect() (Viewport-relative Koordinaten) positioniert
         und danach nie neu berechnet. Scrollt die Seite waehrend der Effekt
         laeuft, wandern die echten roten Zahlen darunter im Dokumentfluss
         weiter, waehrend die fixed positionierten Post-its an ihrer
         urspruenglichen Bildschirmposition kleben bleiben - genau die
         gemeldete Verrutschung. Fix (Nutzer-Vorschlag: "kann ruhig ein
         fester Modus sein") - Seite fuer die kurze Dauer des Effekts
         komplett gegen Scrollen sperren, statt die Notizen bei jedem
         Scroll-Event neu zu positionieren (robuster, kein zusaetzlicher
         Scroll-Listener noetig).

         BEWUSST NICHT das bereits bestehende body.modal-open wiederverwendet
         (erster Versuch, live getestet und verworfen): dessen reines
         overflow:hidden schnellt die Seite sofort auf scrollY=0 UND stellt
         die Position beim Entsperren nicht wieder her - fuer ein echtes
         blickdichtes Vollbild-Modal unsichtbar, hier aber verheerend, da
         der Positivmodus-Effekt transparent UEBER der sichtbaren Seite
         liegt. Stattdessen eine eigene Klasse (siehe style.css), die den
         Body exakt an der aktuellen Scroll-Position einfriert
         (position:fixed + negativer top-Offset) - der Hintergrund bleibt
         dadurch optisch an Ort und Stelle, die echte Position wird beim
         Entsperren per window.scrollTo() wiederhergestellt. */
      const bkmpPositivmodusScrollY = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
      document.body.style.top = (-bkmpPositivmodusScrollY) + 'px';
      document.body.classList.add('bkmp-positivmodus-scroll-lock');

      const overlay = document.createElement('div');
      overlay.id = 'bkmpPositivmodusOverlay';
      overlay.className = 'bkmp-positivmodus-overlay';
      document.body.appendChild(overlay);

      /* Bugfix 21.08.2026, Nachtrag (Nutzer-Meldung mit Screenshot: "bewegt
         sich immernoch mit" - der obige Scroll-Fix allein reichte nicht).
         Root Cause per Live-Messung bewiesen (bodyTransform bei jedem
         50ms-Sample waehrend der Note-Erzeugung geprueft): die Schuettel-
         Animation (.bkmp-positivmodus-shake, transform:translate3d auf
         BODY, 500ms Laufzeit) war zum bisherigen Erzeugungszeitpunkt
         (350ms) noch aktiv - ein Element mit transform aendert per CSS-
         Spezifikation den Containing Block fuer JEDES position:fixed-
         Nachfahren (hier: #bkmpPositivmodusOverlay + die Notizen darin,
         beides direkte/verschachtelte Kinder von body). Die per
         getBoundingClientRect() berechneten (Viewport-relativen)
         Koordinaten wurden dadurch auf ein noch verschobenes/transformiertes
         Bezugssystem angewendet statt auf den echten Viewport - die
         Notizen landeten sichtbar neben ihrem eigentlichen Ziel, nicht nur
         bei einem spaeteren Scroll-Versuch. Fix: Notizen werden jetzt erst
         NACH dem vollstaendigen Ende der Schuettel-Animation erzeugt (550ms
         statt 350ms, 50ms Sicherheitsabstand zu den 500ms Animationsdauer -
         body traegt zu diesem Zeitpunkt garantiert keinen transform mehr,
         live per Messung bestaetigt). */
      setTimeout(() => {
        const notes = bkmpPositivmodusFindRedTargets().map(el => {
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 && rect.height === 0) return null;
          const note = document.createElement('span');
          note.className = 'bkmp-positivmodus-note';
          note.textContent = '😊 ALLES SUPER';
          note.style.left = (rect.left + rect.width / 2) + 'px';
          note.style.top = (rect.top + rect.height / 2) + 'px';
          note.style.setProperty('--rot', (Math.random() * 16 - 8).toFixed(1) + 'deg');
          overlay.appendChild(note);
          requestAnimationFrame(() => note.classList.add('visible'));
          return note;
        }).filter(Boolean);

        /* Konfetti wiederverwendet exakt dasselbe .bkmp-loot-rain-Muster wie
           triggerBkmpDiamondRain() oben - nur mit positiv gefaerbten Emojis.
           Nutzerwunsch 21.08.2026 ("bisschen groesser, paar Sekunden
           laenger"): mehr Konfetti-Stuecke, groesser, ueber ein breiteres
           Zeitfenster verteilt (Verzoegerung bis 2.4s statt 1s) - sonst
           waere der Regen bei der jetzt verlaengerten Anzeigedauer schon
           lange vorbei, bevor der Effekt endet. */
        const rain = document.createElement('div');
        rain.id = 'bkmpPositivmodusRain';
        rain.className = 'bkmp-loot-rain';
        const loot = ['💚', '✅', '😊'];
        rain.innerHTML = Array.from({ length: 32 }, (_, i) => {
          const emoji = loot[i % loot.length];
          const left = Math.round(Math.random() * 100);
          const duration = (2.4 + Math.random() * 1.8).toFixed(2);
          const delay = (Math.random() * 2.4).toFixed(2);
          const size = (1.3 + Math.random() * 1.3).toFixed(2);
          return `<span style="left:${left}%; animation-duration:${duration}s; animation-delay:${delay}s; font-size:${size}rem;">${emoji}</span>`;
        }).join('');
        document.body.appendChild(rain);

        // Nutzerwunsch 21.08.2026 "paar Sekunden laenger" - vorher 3400ms.
        setTimeout(() => {
          notes.forEach(n => n.classList.remove('visible'));
          rain.remove();
          setTimeout(() => {
            overlay.remove();
            document.body.classList.remove('bkmp-positivmodus-scroll-lock');
            document.body.style.top = '';
            window.scrollTo(0, bkmpPositivmodusScrollY);
          }, 350);
          bkmpShowJannikToast('😅 Puh... war wohl doch nix.', 2600);
          if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('positivmodus');
        }, 6400);
      }, 550);
    }

    /* ---------------- Bonk-Button (oben links) ---------------- */
    const BKMP_BONK_COUNT_KEY = 'bkmp-bonk-count';
    function bkmpGetBonkCount() {
      try { return Number(localStorage.getItem(BKMP_BONK_COUNT_KEY) || 0); } catch (e) { return 0; }
    }
    function bkmpSetBonkCount(n) {
      try { localStorage.setItem(BKMP_BONK_COUNT_KEY, String(n)); } catch (e) {}
    }
    function bkmpPlayBonkSound() {
      try {
        const audio = new Audio('assets/bonk-sound.mp3');
        audio.volume = 0.85;
        audio.play().catch(() => {});
      } catch (e) {}
    }
    function bkmpFormatBonkCount(count) {
      if (count >= 999500) return (count / 1000000).toFixed(count % 1000000 === 0 ? 0 : 1) + 'M';
      if (count >= 1000) return (count / 1000).toFixed(count % 1000 === 0 ? 0 : 1) + 'k';
      return String(count);
    }
    function bkmpUpdateBonkBadge(count) {
      const label = document.getElementById('bkmpBonkCount');
      if (!label) return;
      label.textContent = bkmpFormatBonkCount(count);
      label.title = count + ' Bonks';
      label.classList.toggle('visible', count > 0);
    }
    let bkmpBonkAnimTimer = null;
    const bkmpBonkButton = document.getElementById('bkmpBonkButton');
    const bkmpBonkImg = document.getElementById('bkmpBonkImg');
    if (bkmpBonkButton && bkmpBonkImg) {
      bkmpUpdateBonkBadge(bkmpGetBonkCount());
      bkmpBonkButton.addEventListener('click', () => {
        const newCount = bkmpGetBonkCount() + 1;
        bkmpSetBonkCount(newCount);
        bkmpUpdateBonkBadge(newCount);
        bkmpPlayBonkSound();
        bkmpBonkImg.removeAttribute('src');
        void bkmpBonkImg.offsetWidth;
        bkmpBonkImg.src = 'assets/bonk-animated.gif';
        clearTimeout(bkmpBonkAnimTimer);
        bkmpBonkAnimTimer = setTimeout(() => { bkmpBonkImg.src = 'assets/bonk-idle.webp'; }, 3100);
        if (typeof renderAchievementBadge === 'function') renderAchievementBadge();
      });
    }

    /* Easter Egg: "matrix" tippen - Matrix-Regen */
    function triggerBkmpMatrixRain() {
      if (document.getElementById('bkmpMatrixOverlay')) return;
      const overlay = document.createElement('canvas');
      overlay.id = 'bkmpMatrixOverlay';
      overlay.className = 'bkmp-matrix-overlay';
      document.body.appendChild(overlay);
      const ctx2d = overlay.getContext('2d');
      function resize() { overlay.width = window.innerWidth; overlay.height = window.innerHeight; }
      resize();
      const chars = 'アイウエオカキクケコサシスセソ01BKMP';
      const fontSize = 16;
      const columns = Math.floor(overlay.width / fontSize);
      const drops = Array(columns).fill(1);
      let frame = 0;
      const maxFrames = 260;
      function draw() {
        ctx2d.fillStyle = 'rgba(5, 10, 8, 0.15)';
        ctx2d.fillRect(0, 0, overlay.width, overlay.height);
        ctx2d.fillStyle = '#4ade80';
        ctx2d.font = fontSize + 'px monospace';
        drops.forEach((y, i) => {
          const char = chars[Math.floor(Math.random() * chars.length)];
          ctx2d.fillText(char, i * fontSize, y * fontSize);
          if (y * fontSize > overlay.height && Math.random() > 0.975) drops[i] = 0;
          drops[i]++;
        });
        frame++;
        if (frame < maxFrames) {
          requestAnimationFrame(draw);
        } else {
          overlay.classList.add('fading');
          setTimeout(() => overlay.remove(), 600);
        }
      }
      draw();
    }

    /* Easter Egg: "Jannik der Hase" - versteckter Bereich im Footer.
       Desktop: mehrfach ueber die unsichtbare Zone hovern. Mobil: 5s halten. */
    function bkmpPlayJannikHopSound() {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        [660, 880, 990].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.frequency.value = freq;
          osc.type = 'triangle';
          gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.14);
          gain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + i * 0.14 + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.22);
          osc.connect(gain).connect(ctx.destination);
          osc.start(ctx.currentTime + i * 0.14);
          osc.stop(ctx.currentTime + i * 0.14 + 0.25);
        });
        setTimeout(() => ctx.close(), 700);
      } catch (e) {}
    }

    /* Generischer Ersatz fuer window.confirm() im hausseigenen .joke-card-Look
       statt der haesslichen nativen Browser-Box. Faellt auf window.confirm()
       zurueck, falls das Overlay-Markup mal nicht im DOM ist (z.B. wenn
       idledorf.js versehentlich auf admin.html denselben Code-Pfad erreichen
       wuerde - #bkmpConfirmOverlay existiert nur in index.html). */
    function bkmpConfirmDialog(title, body, okLabel, cancelLabel) {
      const overlay = document.getElementById('bkmpConfirmOverlay');
      if (!overlay) return Promise.resolve(window.confirm([title, body].filter(Boolean).join('\n\n')));
      return new Promise(resolve => {
        document.getElementById('bkmpConfirmTitle').textContent = title || '';
        document.getElementById('bkmpConfirmBody').textContent = body || '';
        const okBtn = document.getElementById('bkmpConfirmOkBtn');
        const cancelBtn = document.getElementById('bkmpConfirmCancelBtn');
        okBtn.textContent = okLabel || 'OK';
        cancelBtn.textContent = cancelLabel || 'Abbrechen';
        function cleanup(result) {
          overlay.classList.remove('visible');
          okBtn.removeEventListener('click', onOk);
          cancelBtn.removeEventListener('click', onCancel);
          resolve(result);
        }
        function onOk() { cleanup(true); }
        function onCancel() { cleanup(false); }
        okBtn.addEventListener('click', onOk);
        cancelBtn.addEventListener('click', onCancel);
        overlay.classList.add('visible');
      });
    }

    function bkmpShowJannikToast(text, ms) {
      const toast = document.createElement('div');
      toast.className = 'bkmp-jannik-toast';
      toast.textContent = text;
      document.body.appendChild(toast);
      requestAnimationFrame(() => toast.classList.add('visible'));
      setTimeout(() => {
        toast.classList.remove('visible');
        setTimeout(() => toast.remove(), 450);
      }, ms);
    }

    /* ---------------- "Neu"-Badge fuer neue Inhalte (Titel/Erfolge/Pluschies/
       PartnerShops/Idle-Dorf-Sammlung) ----------------
       Generischer, pro Kategorie unabhaengiger "gesehen"-Speicher in
       localStorage. Nutzung pro Render-Durchlauf einer Liste:
         const newBadge = bkmpNewBadgeChecker('titles');   // 1x pro Render
         ... newBadge(t.id) ...                            // pro Zeile
         bkmpMarkAllSeen('titles', BKMP_TITLES.map(t => t.id));  // am Ende
       bkmpNewBadgeChecker() liest den Stand einmalig (nicht pro Zeile) UND
       erkennt den ALLERERSTEN Aufruf ueberhaupt (noch kein gespeicherter
       Stand) - dann wird nichts als "neu" angezeigt, auch wenn noch nichts
       "gesehen" war. Sonst wuerden bei einem brandneuen Besucher ploetzlich
       ALLE bestehenden Titel/Erfolge/etc. faelschlich als neu aufleuchten.
       Das anschliessende bkmpMarkAllSeen() erledigt in diesem Fall
       automatisch das Bootstrapping (speichert erstmals den vollen Stand). */
    const BKMP_SEEN_IDS_PREFIX = 'bkmp-seen-';
    function bkmpGetSeenIds(type) {
      try { return new Set(JSON.parse(localStorage.getItem(BKMP_SEEN_IDS_PREFIX + type) || '[]')); } catch (e) { return new Set(); }
    }
    function bkmpMarkAllSeen(type, ids) {
      const seen = bkmpGetSeenIds(type);
      let changed = false;
      ids.forEach(id => { if (!seen.has(id)) { seen.add(id); changed = true; } });
      if (changed) { try { localStorage.setItem(BKMP_SEEN_IDS_PREFIX + type, JSON.stringify([...seen])); } catch (e) {} }
    }
    function bkmpNewBadgeChecker(type) {
      const isFirstEver = localStorage.getItem(BKMP_SEEN_IDS_PREFIX + type) === null;
      const seen = bkmpGetSeenIds(type);
      return id => (!isFirstEver && !seen.has(id)) ? '<span class="new-badge">Neu</span>' : '';
    }

    /* Roter Punkt am "Was gibt's Neues?"-Tab (nutzt dasselbe Seen-Ids-System
       wie oben, Typ "news"). Anders als die anderen Nutzungen (Titel/
       Erfolge/Pluschies) wird hier NICHT sofort beim Rendern als "gesehen"
       markiert - renderNews() laeuft schon beim Seitenaufruf, unabhaengig
       davon, welcher Tab gerade sichtbar ist. Stattdessen: Punkt zeigen,
       solange man NICHT auf dem News-Tab ist, und erst beim tatsaechlichen
       Wechsel auf diesen Tab (siehe goTo()) als gesehen markieren. Ist man
       z. B. wegen einer gespeicherten Sitzung schon beim Laden auf diesem
       Tab, markiert der erste Aufruf hier direkt alles als gesehen. */
    function bkmpSyncNewsTabDot() {
      if (!bkmpDataReady) return;
      const dot = document.getElementById('newsTabDot');
      if (!dot || newsTabIndex < 0 || !Array.isArray(data.news)) return;
      const ids = data.news.map(n => n.id).filter(id => id !== undefined && id !== null);
      if (current === newsTabIndex) {
        bkmpMarkAllSeen('news', ids);
        dot.classList.remove('visible');
        return;
      }
      const isFirstEver = localStorage.getItem(BKMP_SEEN_IDS_PREFIX + 'news') === null;
      const seen = bkmpGetSeenIds('news');
      const hasUnseen = !isFirstEver && ids.some(id => !seen.has(id));
      dot.classList.toggle('visible', hasUnseen);
    }

    /* Generisches "Achievement freigeschaltet"-Popup fuer JEDEN Erfolg (nicht
       nur Jannik) - unten links, damit es sich nicht mit dem Live-Popup
       unten rechts ueberschneidet. bkmpCheckForNewAchievementUnlocks()
       vergleicht bei jedem renderAchievementBadge()-Aufruf die aktuell
       freigeschalteten Erfolge mit den bereits gemeldeten (localStorage) und
       queued neue Freischaltungen nacheinander. Beim allerersten Aufruf
       (localStorage noch leer) werden bereits erreichte Erfolge nur
       gespeichert, nicht angezeigt - sonst wuerden bei Bestandsspielern
       ploetzlich dutzende Popups auf einmal aufploppen.

       bkmpAchievementNotifyReady: derselbe "Zaehler war beim Login kurz zu
       niedrig"-Effekt, der schon fuer den DB-Sync (siehe force-Parameter bei
       bkmpSyncPlayerStats weiter unten) beobachtet und gefixt wurde, betraf
       bisher NICHT die Popup-Benachrichtigung hier: renderAchievementBadge()
       lief schon MEHRFACH mit einem noch unvollstaendigen Kontext (Pluschies/
       Idle-Dorf/Raid-Felder noch nicht nachgeladen), BEVOR die echten Werte
       ankamen - jeder dieser fruehen Aufrufe hat den "gesehen"-Stand mit dem
       jeweils niedrigen Zwischenwert ueberschrieben, sodass der naechste
       (korrekte, hoehere) Aufruf die Differenz faelschlich als "gerade neu
       freigeschaltet" wertete und ALLE fehlenden Erfolge als Popup-Welle
       zeigte - bei jedem Login neu, weil sich das Muster jedes Mal wiederholt.
       Fix: die Benachrichtigungs-Pruefung (nicht die reine Zaehler-Anzeige!)
       erst ausfuehren, sobald bkmpInitPlayerAuth() den bekannten Hintergrund-
       Ladevorgaengen (Pluschies/Idle-Dorf/Raid) Zeit zum Fertigwerden gegeben
       hat. */
    let bkmpAchievementNotifyReady = false;
    /* Erfolge "BK-Mod & Shops" (02.10.2026): eingeloggte auth_user_id +
       per Spieler-Session nachgeladene Mod-Zahlen. Bewusst HIER oben
       deklariert (nicht beim Kartenverkauf-Block weiter unten, wo die
       Werte gesetzt werden), weil bkmpBuildAchievementContext() schon beim
       allerersten renderAchievementBadge() laeuft - eine erst spaeter im
       Skript deklarierte let-Variable wuerde dort mit einem TDZ-
       ReferenceError abbrechen. Befuellt von bkmpRefreshMyModAchievementStats(). */
    let bkmpMyAchievementAuthUserId = null;
    let bkmpMyModAchievementStats = { modCardsApproved: 0, modLinked: false };
    const BKMP_ACHIEVEMENTS_NOTIFIED_KEY = 'bkmp-achievements-notified';
    function bkmpGetNotifiedAchievements() {
      try { return JSON.parse(localStorage.getItem(BKMP_ACHIEVEMENTS_NOTIFIED_KEY) || 'null'); } catch (e) { return null; }
    }
    function bkmpSaveNotifiedAchievements(list) {
      try { localStorage.setItem(BKMP_ACHIEVEMENTS_NOTIFIED_KEY, JSON.stringify(list)); } catch (e) {}
    }

    /* Zeitpunkt der Freischaltung - wird nur fuer Erfolge gesetzt, die AB
       jetzt neu erkannt werden (siehe bkmpCheckForNewAchievementUnlocks).
       Bereits vor diesem Feature freigeschaltete Erfolge haben bewusst
       keinen Eintrag ("Datum unbekannt" in der Anzeige), da der echte
       Freischalt-Zeitpunkt nicht rueckwirkend rekonstruierbar ist. */
    const BKMP_ACHIEVEMENTS_UNLOCKED_AT_KEY = 'bkmp-achievement-unlocked-at';
    function bkmpGetAchievementUnlockedAtMap() {
      try { return JSON.parse(localStorage.getItem(BKMP_ACHIEVEMENTS_UNLOCKED_AT_KEY) || '{}'); } catch (e) { return {}; }
    }
    function bkmpSetAchievementUnlockedAt(id) {
      const map = bkmpGetAchievementUnlockedAtMap();
      if (map[id]) return;
      map[id] = new Date().toISOString();
      try { localStorage.setItem(BKMP_ACHIEVEMENTS_UNLOCKED_AT_KEY, JSON.stringify(map)); } catch (e) {}
    }
    function bkmpFormatAchievementUnlockedAt(id) {
      const iso = bkmpGetAchievementUnlockedAtMap()[id];
      if (!iso) return null;
      const d = new Date(iso);
      if (isNaN(d.getTime())) return null;
      const datePart = d.toLocaleDateString('de-DE');
      const timePart = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      return `${datePart}, ${timePart} Uhr`;
    }
    /* FEHLER-FIX (Spieler-Report ByAlex0, 13.07.: "Ich habe alle Skilltree-
       Zweige gemaxed, aber die Erfolge wurden wieder zurueckgesetzt") -
       Erfolge wie "alle Skilltree-Zweige maxen" oder "alle 6 Runen gleiche
       Seltenheit ausgeruestet" wurden bisher bei JEDEM Rendern live neu
       gegen a.check(ctx) geprueft - sobald der zugrunde liegende Zustand
       sich wieder aendert (Skilltree-Reset, Rune umgeruestet), fiel der
       Erfolg technisch korrekt, aber fuer den Spieler ueberraschend und
       frustrierend wieder auf "gesperrt" zurueck. Standard-Konvention bei
       Achievement-Systemen: einmal geschafft bleibt geschafft. Nutzt die
       bereits vorhandene, geraeteuebergreifend synchronisierte "Freige-
       schaltet am"-Zeitstempel-Liste (siehe bkmpMergeRemoteStatsIntoLocal)
       als Speicher fuer "wurde je erreicht" - kein neues SQL noetig.
       WICHTIG: bkmpCheckForNewAchievementUnlocks() selbst nutzt weiterhin
       das ROHE a.check(ctx) (siehe dort) - die erkennt bewusst den
       Live-Uebergang false->true, um genau EINMAL den Freischalt-Zeitpunkt
       zu setzen und die Popup-Benachrichtigung auszuloesen; diese Funktion
       hier ist fuer alle ANDEREN Stellen (Anzeige/Zaehler/Kosmetik-/
       Titel-Freischaltung), die den STICKY Status sehen sollen. */
    function bkmpAchievementUnlocked(a, ctx) {
      return Boolean(a.check(ctx)) || Boolean(bkmpGetAchievementUnlockedAtMap()[a.id]);
    }
    /* Konfetti-Burst bei Achievement-Freischaltung - rein optisches
       Zuckerl, an derselben Ecke wie die Popup-Karte (unten links). */
    function bkmpFireAchievementConfetti() {
      const colors = ['#c9a56a', '#a78bfa', '#4ade80', '#f87171', '#60a5fa'];
      const burst = document.createElement('div');
      burst.className = 'bkmp-achievement-confetti';
      burst.innerHTML = Array.from({ length: 18 }, (_, i) => {
        const color = colors[i % colors.length];
        const left = Math.round(Math.random() * 85);
        const duration = (0.85 + Math.random() * 0.55).toFixed(2);
        const delay = (Math.random() * 0.15).toFixed(2);
        const rot = Math.round(Math.random() * 320 - 160);
        return `<span style="left:${left}%; background:${color}; animation-duration:${duration}s; animation-delay:${delay}s; --rot:${rot}deg;"></span>`;
      }).join('');
      document.body.appendChild(burst);
      setTimeout(() => burst.remove(), 1700);
    }
    let bkmpAchievementPopupQueue = [];
    let bkmpAchievementPopupShowing = false;
    function bkmpShowAchievementPopup(achievement) {
      const name = achievement.revealName || achievement.title;
      const desc = achievement.revealDesc || achievement.desc || '';
      const card = document.createElement('div');
      card.className = 'bkmp-achievement-popup';
      card.innerHTML = `
        <div class="bkmp-achievement-popup-title">${escapeHtml(name)}</div>
        <p class="bkmp-achievement-popup-desc">${escapeHtml(desc)}</p>
        <div class="bkmp-achievement-popup-unlock">🏆 Achievement freigeschaltet<strong>„${escapeHtml(name)}“</strong></div>
      `;
      document.body.appendChild(card);
      bkmpFireAchievementConfetti();
      requestAnimationFrame(() => card.classList.add('visible'));
      setTimeout(() => {
        card.classList.remove('visible');
        setTimeout(() => {
          card.remove();
          bkmpAchievementPopupShowing = false;
          bkmpProcessAchievementPopupQueue();
        }, 450);
      }, 4200);
    }
    function bkmpProcessAchievementPopupQueue() {
      if (bkmpAchievementPopupShowing || bkmpAchievementPopupQueue.length === 0) return;
      /* Bug-Fix (Phase 5.5, 19.07.): .bkmp-achievement-popup und die neue
         .bkmp-reward-card (js/ui/bkmp-reward-presenter.js) teilen sich dieselbe
         Ecke (left:1.2rem; bottom:1.2rem) - ohne diesen Check koennten beide
         gleichzeitig direkt uebereinander erscheinen. Gegenstueck siehe
         bkmpRewardProcessQueue. Diese Funktion selbst (Dedupe/Mass-Backfill
         ueber bkmpCheckForNewAchievementUnlocks) bleibt unveraendert. */
      if (typeof bkmpRewardShowing !== 'undefined' && bkmpRewardShowing) {
        setTimeout(bkmpProcessAchievementPopupQueue, 300);
        return;
      }
      bkmpAchievementPopupShowing = true;
      const next = bkmpAchievementPopupQueue.shift();
      setTimeout(() => bkmpShowAchievementPopup(next), 400);
    }
    function bkmpQueueAchievementPopup(achievement) {
      bkmpAchievementPopupQueue.push(achievement);
      bkmpProcessAchievementPopupQueue();
    }
    function bkmpCheckForNewAchievementUnlocks(ctx) {
      const notified = bkmpGetNotifiedAchievements();
      const unlocked = BKMP_ACHIEVEMENTS.filter(a => a.check(ctx));
      if (notified === null) {
        bkmpSaveNotifiedAchievements(unlocked.map(a => a.id));
        return;
      }
      const notifiedSet = new Set(notified);
      const newlyUnlocked = unlocked.filter(a => !notifiedSet.has(a.id));
      if (newlyUnlocked.length === 0) return;
      newlyUnlocked.forEach(a => {
        notifiedSet.add(a.id);
        bkmpSetAchievementUnlockedAt(a.id);
        bkmpQueueAchievementPopup(a);
      });
      bkmpSaveNotifiedAchievements([...notifiedSet]);
    }

    function triggerBkmpJannikNormal() {
      bkmpPlayJannikHopSound();
      const bunny = document.createElement('div');
      bunny.className = 'bkmp-jannik-bunny';
      document.body.appendChild(bunny);
      bkmpShowJannikToast('🐰 Jannik der Hase wurde entdeckt!', 2600);
      setTimeout(() => bunny.remove(), 6000);
    }

    function triggerBkmpJannikRare() {
      bkmpShowJannikToast('🥕 Der Hase hat eine Karotte verloren...', 3200);
      const landXvw = 25 + Math.random() * 45;
      const landYvh = 42 + Math.random() * 18;
      const carrot = document.createElement('div');
      carrot.className = 'bkmp-jannik-carrot';
      carrot.textContent = '🥕';
      carrot.style.left = landXvw + 'vw';
      carrot.style.setProperty('--bkmp-carrot-land', landYvh + 'vh');
      document.body.appendChild(carrot);
      setTimeout(() => {
        bkmpPlayJannikHopSound();
        const bunny = document.createElement('div');
        bunny.className = 'bkmp-jannik-bunny';
        bunny.style.bottom = (100 - landYvh) + 'vh';
        document.body.appendChild(bunny);
        const collectDelay = Math.max(150, ((108 - landXvw) / 122) * 6000);
        setTimeout(() => carrot.remove(), collectDelay);
        setTimeout(() => bunny.remove(), 6000);
      }, 1050);
    }

    function triggerBkmpJannikEasterEgg() {
      if (document.querySelector('.bkmp-jannik-bunny') || document.querySelector('.bkmp-jannik-carrot')) return;
      if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('jannik');
      if (Math.random() < 0.05) {
        triggerBkmpJannikRare();
      } else {
        triggerBkmpJannikNormal();
      }
    }

    const bkmpSecretZone = document.getElementById('bkmpSecretZone');
    const bkmpSecretHint = document.getElementById('bkmpSecretHint');
    if (bkmpSecretZone && bkmpSecretHint) {
      let bkmpJannikHoverCount = 0;
      let bkmpJannikHoverResetTimer = null;
      const BKMP_JANNIK_HOVERS_NEEDED = 4;
      function bkmpRevealJannikHint() {
        bkmpSecretHint.classList.add('visible');
      }
      bkmpSecretZone.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'mouse' || bkmpSecretHint.classList.contains('visible')) return;
        bkmpJannikHoverCount++;
        clearTimeout(bkmpJannikHoverResetTimer);
        bkmpJannikHoverResetTimer = setTimeout(() => { bkmpJannikHoverCount = 0; }, 3000);
        if (bkmpJannikHoverCount >= BKMP_JANNIK_HOVERS_NEEDED) bkmpRevealJannikHint();
      });
      let bkmpJannikPressTimer = null;
      function bkmpCancelJannikPress() { clearTimeout(bkmpJannikPressTimer); bkmpJannikPressTimer = null; }
      bkmpSecretZone.addEventListener('touchstart', () => {
        if (bkmpSecretHint.classList.contains('visible')) return;
        bkmpCancelJannikPress();
        bkmpJannikPressTimer = setTimeout(bkmpRevealJannikHint, 5000);
      }, { passive: true });
      ['touchend', 'touchmove', 'touchcancel'].forEach(evt => {
        bkmpSecretZone.addEventListener(evt, bkmpCancelJannikPress, { passive: true });
      });
      bkmpSecretHint.addEventListener('click', triggerBkmpJannikEasterEgg);
    }

    /* Anklickbares Schaf-Easter-Egg: zeigt eine Sprechblase mit einem Text,
       den der Admin im Admin-Panel (Uebersicht > Schaf-Sprechblase) jederzeit
       aendern kann (site_flags.sheep_speech_text, siehe supabase.js
       loadSiteFlags/setSheepSpeechText). Text wird erst beim ersten Klick
       nachgeladen (kein Grund, ihn beim Seitenaufruf ungefragt zu holen). */
    const bkmpSheepEgg = document.getElementById('bkmpSheepEgg');
    const bkmpSheepBubble = document.getElementById('bkmpSheepBubble');
    const bkmpSheepBubbleText = document.getElementById('bkmpSheepBubbleText');
    if (bkmpSheepEgg && bkmpSheepBubble && bkmpSheepBubbleText) {
      let bkmpSheepSpeechCache = null;
      let bkmpSheepBubbleHideTimer = null;
      async function bkmpGetSheepSpeechText() {
        if (bkmpSheepSpeechCache) return bkmpSheepSpeechCache;
        try {
          const text = typeof loadSheepSpeechText === 'function' ? await loadSheepSpeechText() : null;
          bkmpSheepSpeechCache = text || 'Määäh! 🐑';
        } catch (e) {
          bkmpSheepSpeechCache = 'Määäh! 🐑';
        }
        return bkmpSheepSpeechCache;
      }
      function bkmpHideSheepBubble() {
        bkmpSheepBubble.classList.remove('visible');
        bkmpSheepBubble.setAttribute('aria-hidden', 'true');
        clearTimeout(bkmpSheepBubbleHideTimer);
      }
      /* Easter Egg "Schaf-Zitate-Fluesterer": beim ALLERERSTEN Klick (egal
         wann) gibt es einmalig das Easter Egg + die SheepMasterLP-Pluschie -
         siehe supabase-sheep-plushie-easter-egg.sql fuer den (nie im UI
         gezeigten) Einloese-Code, gleiches Muster wie BKMP_ADFREE_CODE. */
      const BKMP_SHEEP_EGG_CODE = 'SHEEP-QUOTE-WHISPERER-EGG';
      async function bkmpSheepGrantEggReward() {
        if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('sheep');
        const name = typeof bkmpGetMcName === 'function' ? bkmpGetMcName() : '';
        if (name && typeof redeemPlushieCode === 'function') {
          try { await redeemPlushieCode(BKMP_SHEEP_EGG_CODE, name); } catch (e) {}
          if (typeof bkmpRefreshOwnedPlushies === 'function') bkmpRefreshOwnedPlushies();
        }
        if (typeof renderAchievementBadge === 'function') renderAchievementBadge(true);
      }
      async function bkmpToggleSheepBubble() {
        if (bkmpSheepBubble.classList.contains('visible')) { bkmpHideSheepBubble(); return; }
        const isFirstClick = typeof bkmpGetEggsFound === 'function' && !bkmpGetEggsFound().includes('sheep');
        if (isFirstClick) bkmpSheepGrantEggReward();
        if (typeof bkmpTrackSheepQuoteClick === 'function') bkmpTrackSheepQuoteClick();
        bkmpSheepBubbleText.textContent = await bkmpGetSheepSpeechText();
        bkmpSheepBubble.classList.add('visible');
        bkmpSheepBubble.setAttribute('aria-hidden', 'false');
        clearTimeout(bkmpSheepBubbleHideTimer);
        bkmpSheepBubbleHideTimer = setTimeout(bkmpHideSheepBubble, 5000);
      }
      bkmpSheepEgg.addEventListener('click', bkmpToggleSheepBubble);
      bkmpSheepEgg.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bkmpToggleSheepBubble(); }
      });
      document.addEventListener('click', e => {
        if (bkmpSheepBubble.classList.contains('visible') && !bkmpSheepEgg.contains(e.target) && !bkmpSheepBubble.contains(e.target)) {
          bkmpHideSheepBubble();
        }
      });
    }

    /* Anklickbares Pinguin-Easter-Egg: nur im Hellmodus sichtbar (siehe
       .bkmp-penguin-easter-egg CSS), einmaliger Fund-Reward beim ersten
       Klick, gleiches Grund-Muster wie beim Schaf oben (bkmpMarkEggFound +
       renderAchievementBadge-Refresh), aber ohne eigene Sprechblase - hier
       reicht ein kurzer Toast. */
    const bkmpPenguinEgg = document.getElementById('bkmpPenguinEgg');
    if (bkmpPenguinEgg) {
      async function bkmpTogglePenguinEgg() {
        const isFirstClick = typeof bkmpGetEggsFound === 'function' && !bkmpGetEggsFound().includes('penguin');
        if (!isFirstClick) return;
        if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('penguin');
        if (typeof renderAchievementBadge === 'function') renderAchievementBadge(true);
        if (typeof bkmpShowJannikToast === 'function') bkmpShowJannikToast('🐧 Ein hungriger kleiner Pinguin freut sich über Gesellschaft!', 3200);
      }
      bkmpPenguinEgg.addEventListener('click', bkmpTogglePenguinEgg);
      bkmpPenguinEgg.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bkmpTogglePenguinEgg(); }
      });
    }

    /* Easter Egg: 3 Minuten inaktiv - schläfriger Titel + Zzz-Blase */
    let bkmpIdleTimer = null;
    const bkmpOriginalTitle = document.title;
    let bkmpIsIdle = false;
    let bkmpLastMouseX = null;
    let bkmpLastMouseY = null;
    function bkmpResetIdleTimer() {
      if (bkmpIsIdle) {
        document.title = bkmpOriginalTitle;
        bkmpIsIdle = false;
        const bubble = document.getElementById('bkmpZzzBubble');
        if (bubble) bubble.remove();
      }
      clearTimeout(bkmpIdleTimer);
      bkmpIdleTimer = setTimeout(triggerBkmpIdleEasterEgg, 3 * 60 * 1000);
    }
    function triggerBkmpIdleEasterEgg() {
      bkmpIsIdle = true;
      document.title = '😴 Bist du noch da...?';
      if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('idle');
      const bubble = document.createElement('div');
      bubble.id = 'bkmpZzzBubble';
      bubble.className = 'bkmp-zzz-bubble';
      bubble.textContent = '💤';
      bubble.style.left = (bkmpLastMouseX !== null ? bkmpLastMouseX : window.innerWidth / 2) + 'px';
      bubble.style.top = (bkmpLastMouseY !== null ? bkmpLastMouseY : window.innerHeight / 2) + 'px';
      document.body.appendChild(bubble);
    }
    document.addEventListener('mousemove', e => { bkmpLastMouseX = e.clientX; bkmpLastMouseY = e.clientY; bkmpResetIdleTimer(); });
    ['keydown', 'click', 'scroll', 'touchstart'].forEach(evt => document.addEventListener(evt, bkmpResetIdleTimer, { passive: true }));
    bkmpResetIdleTimer();

    /* Easter Egg: 10 versteckte "DerLiber"-Strichmaennchen auf der ganzen Seite */
    const BKMP_DERLIBER_SPOTS = ['panel-main', 'panel-investors', 'panel-news', 'panel-wishes', 'panel-about', 'panel-partners', 'panel-cardsales', 'panel-cardcatalog', 'panel-leaderboard'];
    function bkmpGetDerLiberFound() {
      try { return JSON.parse(localStorage.getItem('bkmp-derliber-found') || '[]'); } catch (e) { return []; }
    }
    function bkmpMarkDerLiberFound(spotId) {
      const found = bkmpGetDerLiberFound();
      if (found.includes(spotId)) return;
      found.push(spotId);
      try { localStorage.setItem('bkmp-derliber-found', JSON.stringify(found)); } catch (e) {}
      if (found.length >= BKMP_DERLIBER_SPOTS.length + 1 && typeof bkmpMarkEggFound === 'function') {
        bkmpMarkEggFound('derliber');
      }
      if (typeof renderAchievementBadge === 'function') renderAchievementBadge();
    }
    function bkmpMakeDerLiberFigure(spotId) {
      const fig = document.createElement('button');
      fig.type = 'button';
      fig.className = 'bkmp-derliber';
      fig.setAttribute('aria-label', 'Hmm?');
      fig.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="5" r="2.3"></circle>
          <path d="M12 7.6v7.4"></path>
          <path d="M12 9.8 7 7.2"></path>
          <path d="M12 10.4l5.5 1.6"></path>
          <path d="M12 15l-4 6"></path>
          <path d="M12 15l4.2 6"></path>
        </svg>`;
      fig.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        fig.classList.add('found');
        bkmpMarkDerLiberFound(spotId);
        setTimeout(() => fig.remove(), 400);
      });
      return fig;
    }
    function bkmpSpawnDerLiberFigures() {
      /* bkmp-derliber-found ist NUR lokal (pro Geraet, nie synchronisiert) -
         merkt sich waehrend der laufenden Jagd, welche der 10 Figuren auf
         DIESEM Geraet schon angeklickt wurden. eggsFound (Teil von
         player_stats, geraeteuebergreifend gemerged) ist die eigentliche
         Abschluss-Markierung. Ohne diesen Check wuerden auf einem Geraet,
         auf dem die Jagd nie einzeln durchgespielt wurde (z.B. Erfolg kam
         vom PC), die Figuren dort immer wieder neu auftauchen, obwohl das
         Easter Egg laut Erfolgen laengst komplett ist. Entfernt zusaetzlich
         bereits gespawnte Figuren wieder, falls eggsFound erst NACH dem
         initialen Aufruf (z.B. durch den Cross-Device-Merge beim Login)
         "derliber" bekommen hat. */
      if (bkmpGetEggsFound().includes('derliber')) {
        document.querySelectorAll('.bkmp-derliber').forEach(el => el.remove());
        return;
      }
      const found = bkmpGetDerLiberFound();
      BKMP_DERLIBER_SPOTS.forEach(panelId => {
        if (found.includes(panelId)) return;
        const container = document.getElementById(panelId);
        if (!container || container.querySelector('.bkmp-derliber')) return;
        const fig = bkmpMakeDerLiberFigure(panelId);
        fig.style.left = (4 + Math.random() * 88) + '%';
        fig.style.top = (6 + Math.random() * 80) + '%';
        container.appendChild(fig);
      });
      if (!found.includes('header') && !document.getElementById('bkmpDerLiberHeader')) {
        const fig = bkmpMakeDerLiberFigure('header');
        fig.id = 'bkmpDerLiberHeader';
        fig.classList.add('bkmp-derliber-fixed');
        document.body.appendChild(fig);
      }
    }
    bkmpSpawnDerLiberFigures();
    document.querySelectorAll('.tab-btn').forEach(btn => btn.addEventListener('click', () => setTimeout(bkmpSpawnDerLiberFigures, 200)));

    document.addEventListener('keydown', e => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      easterBuffer = (easterBuffer + key).slice(-easterTarget.length);
      dracheBuffer = (dracheBuffer + key).slice(-dracheTarget.length);
      philBuffer = (philBuffer + key).slice(-philTarget.length);
      creeperBuffer = (creeperBuffer + key).slice(-creeperTarget.length);
      matrixBuffer = (matrixBuffer + key).slice(-matrixTarget.length);
      zerathorBuffer = (zerathorBuffer + key).slice(-zerathorTarget.length);
      swbkBuffer = (swbkBuffer + key).slice(-swbkTarget.length);
      /* Leertaste mitten in "/sw bk" wuerde sonst die Seite ein Stueck
         runterscrollen bzw. einen fokussierten Knopf ausloesen - nur genau
         an dieser Stelle unterbinden, jede andere Leertaste bleibt normal. */
      if (key === ' ' && swbkBuffer.endsWith('/sw ')) e.preventDefault();
      konamiBuffer.push(key);
      konamiBuffer = konamiBuffer.slice(-konamiCode.length);
      if (easterBuffer === easterTarget) {
        triggerBkmpEasterEgg();
        if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('bkmp');
        easterBuffer = '';
      }
      if (dracheBuffer === dracheTarget) {
        triggerBkmpFireEasterEgg();
        if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('drache');
        dracheBuffer = '';
      }
      if (philBuffer === philTarget) {
        triggerBkmpPhilEasterEgg();
        if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('phil');
        philBuffer = '';
      }
      if (creeperBuffer === creeperTarget) {
        triggerBkmpCreeperEasterEgg();
        if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('creeper');
        creeperBuffer = '';
      }
      if (matrixBuffer === matrixTarget) {
        triggerBkmpMatrixRain();
        if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('matrix');
        matrixBuffer = '';
      }
      if (zerathorBuffer === zerathorTarget) {
        triggerBkmpZerathorEasterEgg();
        if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('zerathor');
        zerathorBuffer = '';
      }
      if (swbkBuffer === swbkTarget) {
        triggerBkmpSwbkTeleport();
        if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('swbk');
        swbkBuffer = '';
      }
      if (konamiBuffer.join('|') === konamiCode.join('|')) {
        triggerBkmpLootRain();
        if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('konami');
        konamiBuffer = [];
      }
    });

    /* Easter Egg: Maus ganz wild hin und her wackeln (klassische "wo ist
       mein Mauszeiger"-Geste) - erkannt ueber schnelle Richtungswechsel der
       X-Bewegung in einem kurzen Zeitfenster, statt Tippen oder Klicks. */
    let bkmpMouseShakeLastX = null;
    let bkmpMouseShakeLastDir = 0;
    let bkmpMouseShakeReversals = [];
    function triggerBkmpMouseShakeEgg(x, y) {
      if (document.getElementById('bkmpMouseShakeBurst')) return;
      const burst = document.createElement('div');
      burst.id = 'bkmpMouseShakeBurst';
      burst.className = 'bkmp-mouseshake-burst';
      burst.style.left = x + 'px';
      burst.style.top = y + 'px';
      const sparkles = Array.from({ length: 14 }, (_, i) => `<span style="--i:${i}"></span>`).join('');
      burst.innerHTML = sparkles;
      document.body.appendChild(burst);
      if (typeof bkmpShowJannikToast === 'function') bkmpShowJannikToast('Da war doch eben die Maus? 🐭✨', 2600);
      setTimeout(() => burst.remove(), 900);
      if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('mouseshake');
    }
    document.addEventListener('mousemove', e => {
      if (bkmpMouseShakeLastX !== null) {
        const dx = e.clientX - bkmpMouseShakeLastX;
        if (Math.abs(dx) > 12) {
          const dir = dx > 0 ? 1 : -1;
          if (bkmpMouseShakeLastDir !== 0 && dir !== bkmpMouseShakeLastDir) {
            const now = performance.now();
            bkmpMouseShakeReversals.push(now);
            bkmpMouseShakeReversals = bkmpMouseShakeReversals.filter(t => now - t < 1100);
            if (bkmpMouseShakeReversals.length >= 6) {
              triggerBkmpMouseShakeEgg(e.clientX, e.clientY);
              bkmpMouseShakeReversals = [];
            }
          }
          bkmpMouseShakeLastDir = dir;
        }
      }
      bkmpMouseShakeLastX = e.clientX;
    });

    /* Easter Egg: 3x hintereinander (innerhalb 2s) rechtsklicken - das
       normale Browser-Kontextmenue bleibt dabei unangetastet, es wird
       nur beim 3. Rechtsklick zusaetzlich eine eigene Karte eingeblendet. */
    let bkmpRightClickTimestamps = [];
    function triggerBkmpRightClickEgg() {
      if (document.getElementById('bkmpRightClickEasterEgg')) return;
      const overlay = document.createElement('div');
      overlay.id = 'bkmpRightClickEasterEgg';
      overlay.className = 'bkmp-easter';
      overlay.innerHTML = `
        <div class="bkmp-easter-card">
          <small>BKMP Secret</small>
          <strong>Neugierig, was? 🖱️</strong>
          <p>Hier gibt's nichts zu klauen - nur ein kleines Dankeschön fürs genaue Hinschauen.</p>
        </div>
      `;
      document.body.appendChild(overlay);
      requestAnimationFrame(() => overlay.classList.add('visible'));
      setTimeout(() => {
        overlay.classList.remove('visible');
        setTimeout(() => overlay.remove(), 450);
      }, 3200);
      if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('rightclick');
    }
    document.addEventListener('contextmenu', () => {
      const now = performance.now();
      bkmpRightClickTimestamps.push(now);
      bkmpRightClickTimestamps = bkmpRightClickTimestamps.filter(t => now - t < 2000);
      if (bkmpRightClickTimestamps.length >= 3) {
        triggerBkmpRightClickEgg();
        bkmpRightClickTimestamps = [];
      }
    });

    /* ---------------- Daten laden & rendern ---------------- */
    const data = bkmpLoadData();
    bkmpDataReady = true;
    function refreshDeferredPanels() {
      return Promise.all([
        syncUpdatesFromSupabase(data, null, { force: true }),
        syncWishesFromSupabase(data, null, { force: true }),
        syncStreamersFromSupabase(data, null, { force: true }),
        syncAboutBlocksFromSupabase(data, null, { force: true }),
        syncPartnerShopsFromSupabase(data, null, { force: true }),
        syncCardSalesFromSupabase(data, null, { force: true }),
        syncCardCatalogFromSupabase(data, null, { force: true })
      ]).then(results => {
        const changed = results.some(Boolean);
        renderStreamers();
        if (typeof renderNews === 'function') renderNews();
        if (typeof renderWishes === 'function') renderWishes();
        if (typeof renderAboutBlocks === 'function') renderAboutBlocks();
        if (typeof renderPartnerShops === 'function') renderPartnerShops();
        if (typeof renderCardSales === 'function') renderCardSales();
        if (typeof renderCardSaleStatsAndChart === 'function') renderCardSaleStatsAndChart();
        if (typeof bkmpRefreshCardSaleSellerDash === 'function') bkmpRefreshCardSaleSellerDash();
        if (typeof renderCardCatalog === 'function') renderCardCatalog();
        if (typeof renderAchievementBadge === 'function') renderAchievementBadge();
        if (typeof renderLeaderboard === 'function') renderLeaderboard();
        return changed;
      });
    }

    function scheduleDeferredSync() {
      const run = () => refreshDeferredPanels().then(changed => {
        if (changed) sessionStorage.setItem('bkmp-main-synced', '1');
      });
      if ('requestIdleCallback' in window) {
        requestIdleCallback(run, { timeout: 1800 });
      } else {
        setTimeout(run, 450);
      }
    }

    function refreshVisibleData() {
      if (document.hidden) return;
      Promise.all([
        syncIncomesFromSupabase(data, null),
        syncInvestorsFromSupabase(data, null),
        syncExpensesFromSupabase(data, null),
        syncSwStatsFromSupabase(data, null)
      ]).then(results => {
        if (results.some(Boolean) && typeof renderFinancialSections === 'function') renderFinancialSections();
      });
      refreshDeferredPanels();
    }

    /* Egress-Fix: frueher loeste JEDE Aenderung an IRGENDEINER der 10
       live-ueberwachten Tabellen ein volles Neuladen ALLER 10 Tabellen aus
       (refreshVisibleData -> refreshDeferredPanels). Bei z. B. einer neuen
       Wunschkarte wurden dadurch auch Einnahmen/Investoren/Ausgaben/News/
       Twitch-Links/PartnerShops/Kartenverkaeufe/Kartenkatalog komplett neu
       geladen, obwohl sich nur "wishes" geaendert hatte. Jetzt wird pro
       Realtime-Ereignis nur die tatsaechlich betroffene Tabelle neu
       geladen; mehrere Aenderungen innerhalb des 350ms-Fensters werden
       zu einem einzigen Batch-Refresh der betroffenen Tabellen gebuendelt. */
    const BKMP_LIVE_TABLE_HANDLERS = {
      incomes: () => syncIncomesFromSupabase(data, null).then(c => { if (c && typeof renderFinancialSections === 'function') renderFinancialSections(); }),
      expenses: () => syncExpensesFromSupabase(data, null).then(c => { if (c && typeof renderFinancialSections === 'function') renderFinancialSections(); }),
      investors: () => syncInvestorsFromSupabase(data, null).then(c => { if (c && typeof renderFinancialSections === 'function') renderFinancialSections(); }),
      sw_daily_stats: () => syncSwStatsFromSupabase(data, null).then(c => { if (c && typeof renderFinancialSections === 'function') renderFinancialSections(); }),
      updates: () => syncUpdatesFromSupabase(data, null).then(() => { if (typeof renderNews === 'function') renderNews(); }),
      wishes: () => syncWishesFromSupabase(data, null).then(() => { if (typeof renderWishes === 'function') renderWishes(); }),
      streamer_links: () => syncStreamersFromSupabase(data, null).then(() => renderStreamers()),
      about_blocks: () => syncAboutBlocksFromSupabase(data, null).then(() => { if (typeof renderAboutBlocks === 'function') renderAboutBlocks(); }),
      partner_shops: () => syncPartnerShopsFromSupabase(data, null).then(() => { if (typeof renderPartnerShops === 'function') renderPartnerShops(); }),
      card_sales: () => syncCardSalesFromSupabase(data, null).then(() => {
        if (typeof renderCardSales === 'function') renderCardSales();
        if (typeof renderCardSaleStatsAndChart === 'function') renderCardSaleStatsAndChart();
        if (typeof bkmpRefreshCardSaleSellerDash === 'function') bkmpRefreshCardSaleSellerDash();
      }),
      card_catalog: () => syncCardCatalogFromSupabase(data, null).then(() => { if (typeof renderCardCatalog === 'function') renderCardCatalog(); })
    };

    let liveRefreshTimer = null;
    const bkmpPendingLiveTables = new Set();
    function scheduleLiveDataRefresh(table) {
      bkmpPendingLiveTables.add(table);
      window.clearTimeout(liveRefreshTimer);
      liveRefreshTimer = window.setTimeout(() => {
        const tables = [...bkmpPendingLiveTables];
        bkmpPendingLiveTables.clear();
        Promise.all(tables.map(t => (BKMP_LIVE_TABLE_HANDLERS[t] || (() => Promise.resolve()))())).then(() => {
          if (typeof renderAchievementBadge === 'function') renderAchievementBadge();
          if (typeof renderLeaderboard === 'function') renderLeaderboard();
        });
      }, 350);
    }

    function initSupabaseRealtime() {
      const client = typeof bkmpGetSupabaseClient === 'function' ? bkmpGetSupabaseClient() : null;
      if (!client || typeof client.channel !== 'function' || window.__bkmpRealtimeChannel) return;
      const channel = client.channel('bkmp-live-dashboard');
      Object.keys(BKMP_LIVE_TABLE_HANDLERS).forEach(table => {
        channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => scheduleLiveDataRefresh(table));
      });
      channel.subscribe();
      window.__bkmpRealtimeChannel = channel;
    }

    Promise.all([
      syncIncomesFromSupabase(data, null),
      syncInvestorsFromSupabase(data, null),
      syncExpensesFromSupabase(data, null),
      syncSwStatsFromSupabase(data, null),
      syncStreamersFromSupabase(data, null, { force: true })
    ]).then(results => {
      const changed = results.some(Boolean);
      if (changed) {
        sessionStorage.setItem('bkmp-main-synced', '1');
        if (typeof renderFinancialSections === 'function') renderFinancialSections();
      }
      renderStreamers();
      if (typeof renderNews === 'function') renderNews();
      if (typeof renderWishes === 'function') renderWishes();
      if (typeof renderAboutBlocks === 'function') renderAboutBlocks();
      if (typeof renderPartnerShops === 'function') renderPartnerShops();
      if (typeof renderCardSales === 'function') renderCardSales();
      if (typeof renderCardSaleStatsAndChart === 'function') renderCardSaleStatsAndChart();
      if (typeof bkmpRefreshCardSaleSellerDash === 'function') bkmpRefreshCardSaleSellerDash();
      if (typeof renderCardCatalog === 'function') renderCardCatalog();
      if (typeof renderAchievementBadge === 'function') renderAchievementBadge();
      if (typeof renderLeaderboard === 'function') renderLeaderboard();
      scheduleDeferredSync();
      initSupabaseRealtime();
      if (typeof refreshLeaderboardData === 'function') refreshLeaderboardData();
    });

    // Realtime-Channel deckt sofortige Updates ab (jetzt table-spezifisch,
    // siehe scheduleLiveDataRefresh) - das hier ist wirklich nur noch ein
    // seltener Fallback, falls der Realtime-Channel z. B. nach Schlaf-
    // modus/Netzwerkwechsel still haengen bleibt. 90s war fuer einen reinen
    // Fallback deutlich zu aggressiv (voller Reload ALLER 10 Tabellen bei
    // jedem einzelnen Intervall-Tick, auch ohne jede Aenderung).
    // 02.12.2026 (Egress-Sparen): 10 -> 30 Minuten. Jeder Tick laedt u. a.
    // Kartenkatalog (~430 KB) und alle Einnahmen (~190 KB) komplett neu, auch
    // ohne Aenderung - echte Aenderungen kommen ohnehin per Realtime.
    window.setInterval(refreshVisibleData, 1800000); // alle 30 Minuten

    // window focus UND document visibilitychange feuern beim Zurueckwechseln
    // in den Tab praktisch immer gemeinsam - vorher loeste das zwei volle
    // 10-Tabellen-Reloads pro Tab-Wechsel aus. Jetzt ein gemeinsamer Handler
    // mit Cooldown, damit haeufiges Hin-und-Herwechseln (Alt-Tab) nicht bei
    // jedem einzelnen Wechsel neu laedt.
    let bkmpLastVisibleRefreshAt = 0;
    function bkmpRefreshVisibleDataThrottled() {
      if (document.hidden) return;
      const now = Date.now();
      if (now - bkmpLastVisibleRefreshAt < 120000) return; // max. alle 2 Min.
      bkmpLastVisibleRefreshAt = now;
      refreshVisibleData();
    }
    window.addEventListener('focus', bkmpRefreshVisibleDataThrottled);
    document.addEventListener('visibilitychange', bkmpRefreshVisibleDataThrottled);

    function renderFinancialSections() {
    const totalIncome = bkmpSum(data.income);
    const totalExpenses = bkmpSum(data.expenses);
    const netProfit = totalIncome - totalExpenses;

    document.getElementById('statIncome').textContent = bkmpFormatCurrency(totalIncome);
    document.getElementById('statExpenses').textContent = bkmpFormatCurrency(totalExpenses);
    const statNet = document.getElementById('statNet');
    statNet.textContent = bkmpFormatCurrency(netProfit);
    statNet.classList.remove('neutral');
    statNet.classList.add(netProfit >= 0 ? 'positive' : 'negative');

    /* ============================================================
       Umsatzseiten-Ausbau (29.08.2026) - mehr Statistik-/Dashboard-Feeling,
       siehe die reinen Berechnungsfunktionen in app.js. "Aktueller Zeitraum"
       für die drei Hauptkarten = letzte 7 Tage (inkl. heute) vs. die 7 Tage
       davor (Auftrag Abschnitt 3 - bewusst NICHT "heute vs. gestern" auf
       Gesamtsummen, die naturgemäß immer steigen). Alles hier berechnet
       ausschließlich aus dem bereits geladenen data.income/data.expenses -
       kein zusätzlicher Supabase-Aufruf.
       ============================================================ */
    (function renderFinanceStatsExtras() {
      const todayIso = bkmpToIsoDate(new Date());
      const weekStart = bkmpAddDaysIso(todayIso, -6);
      const prevWeekEnd = bkmpAddDaysIso(todayIso, -7);
      const prevWeekStart = bkmpAddDaysIso(todayIso, -13);
      const yesterdayIso = bkmpAddDaysIso(todayIso, -1);

      const incomeThisWeek = bkmpSumInRange(data.income, weekStart, todayIso);
      const incomePrevWeek = bkmpSumInRange(data.income, prevWeekStart, prevWeekEnd);
      const expensesThisWeek = bkmpSumInRange(data.expenses, weekStart, todayIso);
      const expensesPrevWeek = bkmpSumInRange(data.expenses, prevWeekStart, prevWeekEnd);
      const netThisWeek = incomeThisWeek - expensesThisWeek;
      const netPrevWeek = incomePrevWeek - expensesPrevWeek;

      const expenseRatio = bkmpCalculateExpenseRatio(totalExpenses, totalIncome);
      const profitMargin = bkmpCalculateProfitMargin(netProfit, totalIncome);

      function renderCardSub(elId, change, extraLabel) {
        const el = document.getElementById(elId);
        if (!el) return;
        const arrow = change.direction === 'up' ? '↗' : change.direction === 'down' ? '↘' : '→';
        const dirClass = change.direction === 'up' ? 'up' : change.direction === 'down' ? 'down' : 'flat';
        const diffLabel = change.diffAbs === 0 ? '' : `${change.diffAbs > 0 ? '+' : '−'}${bkmpFormatCurrency(Math.abs(change.diffAbs))} ggü. Vorwoche`;
        el.innerHTML = `
          <span class="stat-sub-change ${dirClass}">${arrow} ${escapeHtml(change.label)}</span>
          ${diffLabel ? `<span class="stat-sub-diff">${escapeHtml(diffLabel)}</span>` : ''}
          ${extraLabel ? `<span class="stat-sub-extra">${extraLabel}</span>` : ''}
        `;
      }

      renderCardSub('statIncomeSub', bkmpCalculatePeriodChange(incomeThisWeek, incomePrevWeek), null);
      renderCardSub('statExpensesSub', bkmpCalculatePeriodChange(expensesThisWeek, expensesPrevWeek),
        expenseRatio === null ? null : `Ausgabenquote: ${bkmpFormatPercent(expenseRatio).replace(/^[+−±]/, '')}`);
      renderCardSub('statNetSub', bkmpCalculatePeriodChange(netThisWeek, netPrevWeek),
        profitMargin === null ? null : `Gewinnmarge: ${bkmpFormatPercent(profitMargin).replace(/^[+−±]/, '')}`);

      /* Dezente Sparklines (Auftrag Abschnitt 4) - letzte 14 Tage, keine
         Achsen/Beschriftung, reine Entwicklungslinie. */
      function dailySeries(list, days) {
        const out = [];
        for (let i = days - 1; i >= 0; i--) {
          const iso = bkmpAddDaysIso(todayIso, -i);
          out.push(bkmpSumInRange(list, iso, iso));
        }
        return out;
      }
      function sparklineSvg(values, strokeVar) {
        if (!values || values.every(v => v === 0)) return '';
        const max = Math.max(...values, 0);
        const min = Math.min(...values, 0);
        const range = (max - min) || 1;
        const pts = values.map((v, i) => {
          const x = values.length > 1 ? (i / (values.length - 1)) * 100 : 50;
          const y = 30 - ((v - min) / range) * 26;
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        }).join(' ');
        return `<svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" style="fill:none;stroke:var(${strokeVar});stroke-width:2;opacity:0.75" vector-effect="non-scaling-stroke"/></svg>`;
      }
      const incomeSeries = dailySeries(data.income, 14);
      const expenseSeries = dailySeries(data.expenses, 14);
      const netSeries = incomeSeries.map((v, i) => v - expenseSeries[i]);
      const sparkIncomeEl = document.getElementById('statIncomeSpark');
      const sparkExpensesEl = document.getElementById('statExpensesSpark');
      const sparkNetEl = document.getElementById('statNetSpark');
      if (sparkIncomeEl) sparkIncomeEl.innerHTML = sparklineSvg(incomeSeries, '--pos');
      if (sparkExpensesEl) sparkExpensesEl.innerHTML = sparklineSvg(expenseSeries, '--neg');
      // --gold-fixed statt --gold (Nutzer-Screenshot 29.08.2026, Akzentfarben-
      // Regler auf Schwarz gestellt machte die Linie unsichtbar) - reine
      // Informationsanzeige, muss unabhaengig von der gewaehlten Akzentfarbe
      // sichtbar bleiben.
      if (sparkNetEl) sparkNetEl.innerHTML = sparklineSvg(netSeries, '--gold-fixed');

      /* ---------------- Kompakte KPI-Zeile (Auftrag Abschnitt 5) ---------------- */
      const kpiRow = document.getElementById('kpiRow');
      if (kpiRow) {
        /* Nutzer-Wunsch 29.08.2026: "Gestern vs Vorgestern" statt "Heute vs
           Gestern" - "Heute" ist zum Zeitpunkt des Betrachtens fast immer
           noch (fast) leer und damit als Momentaufnahme kaum aussagekräftig,
           während "Gestern" bereits ein vollständig abgeschlossener Tag ist. */
        const yesterdayRevenue = bkmpSumInRange(data.income, yesterdayIso, yesterdayIso);
        const dayBeforeYesterdayIso = bkmpAddDaysIso(todayIso, -2);
        const dayBeforeYesterdayRevenue = bkmpSumInRange(data.income, dayBeforeYesterdayIso, dayBeforeYesterdayIso);
        const todayChange = bkmpCalculatePeriodChange(yesterdayRevenue, dayBeforeYesterdayRevenue);

        const avgDaily7 = bkmpCalculateAverageDailyRevenue(bkmpEntriesInRange(data.income, weekStart, todayIso), 7);
        const bestDay = bkmpCalculateBestDay(data.income);
        const avgTransaction = bkmpCalculateAverageTransaction(bkmpEntriesInRange(data.income, weekStart, todayIso));
        const bookingsThisWeek = bkmpEntriesInRange(data.income, weekStart, todayIso).length;
        const bookingsPrevWeek = bkmpEntriesInRange(data.income, prevWeekStart, prevWeekEnd).length;
        const bookingsChange = bkmpCalculatePeriodChange(bookingsThisWeek, bookingsPrevWeek);
        const bookStatsForKpi = bkmpCalculateBookStats(data.income, todayIso);

        function kpiCard(label, value, sub) {
          return `<div class="kpi-card"><div class="kpi-label">${escapeHtml(label)}</div><div class="kpi-value">${value}</div>${sub ? `<div class="kpi-sub">${sub}</div>` : ''}</div>`;
        }

        kpiRow.innerHTML = [
          kpiCard('Gestern', bkmpFormatCurrency(yesterdayRevenue), todayChange.pct === null ? escapeHtml(todayChange.label) : `<span class="${todayChange.direction}">${todayChange.direction === 'up' ? '↗' : todayChange.direction === 'down' ? '↘' : '→'} ${escapeHtml(bkmpFormatPercent(todayChange.pct))} vs. vorgestern</span>`),
          kpiCard('Bücher diese Woche', bookStatsForKpi.hasAnyBooks ? bookStatsForKpi.weekQty.toLocaleString('de-DE') : '–', bookStatsForKpi.hasAnyBooks ? `${bookStatsForKpi.weekChange.pct === null ? escapeHtml(bookStatsForKpi.weekChange.label) : `<span class="${bookStatsForKpi.weekChange.direction}">${bookStatsForKpi.weekChange.direction === 'up' ? '↗' : bookStatsForKpi.weekChange.direction === 'down' ? '↘' : '→'} ${escapeHtml(bkmpFormatPercent(bookStatsForKpi.weekChange.pct))}</span>`}` : 'Noch keine Bücher-Einnahmen'),
          kpiCard('Ø Umsatz/Tag', bkmpFormatCurrency(avgDaily7), 'letzte 7 Tage'),
          kpiCard('Bester Tag', bestDay ? bkmpFormatCurrency(bestDay.amount) : '–', bestDay ? escapeHtml(formatDate(bestDay.date)) : 'Noch keine Daten'),
          kpiCard('Ø Buchungswert', avgTransaction === null ? '–' : bkmpFormatCurrency(avgTransaction), 'Einnahmen, letzte 7 Tage'),
          kpiCard('Buchungen', String(bookingsThisWeek), bookingsChange.pct === null ? escapeHtml(bookingsChange.label) + ' ggü. Vorwoche' : `<span class="${bookingsChange.direction}">${bookingsChange.diffAbs >= 0 ? '+' : ''}${bookingsChange.diffAbs} ggü. Vorwoche</span>`)
        ].join('');
      }

      /* ---------------- Verkaufsstatistik: Bücher (Auftrag Abschnitt 9) ---------------- */
      const bookSection = document.getElementById('bookStatsSection');
      if (bookSection) {
        const bs = bkmpCalculateBookStats(data.income, todayIso);
        if (!bs.hasAnyBooks) {
          bookSection.innerHTML = '';
        } else {
          const shareOfRevenue = totalIncome ? (bs.totalRevenueAllTime / totalIncome) * 100 : null;
          const wc = bs.weekChange;
          const arrow = wc.direction === 'up' ? '↗' : wc.direction === 'down' ? '↘' : '→';

          /* Kompakter 30-Tage-Verlauf (Auftrag Abschnitt 10) - bewusst deutlich
             kleiner als der Haupt-Umsatzchart, reine Balken statt Linie, damit
             er nicht wie ein zweiter Hauptchart wirkt. */
          const days30 = [];
          for (let i = 29; i >= 0; i--) days30.push(bkmpAddDaysIso(todayIso, -i));
          const bookEntries = data.income.filter(item => item.name === 'Bücher' || item.category === 'Bücher');
          // Echte Stückzahl bevorzugt (bkmpSumBookQty(), 01.09.2026) - fällt
          // nur pro Tag zurück auf die amount/Stückpreis-Schätzung, wenn
          // KEIN Eintrag an diesem Tag eine gespeicherte quantity hat.
          const dailyQty = days30.map(iso => Math.round(bkmpSumBookQty(bkmpEntriesInRange(bookEntries, iso, iso), bs.unitPrice)));
          const maxQty = Math.max(...dailyQty, 1);
          const barsHtml = dailyQty.map((q, i) => {
            const h = Math.max(2, Math.round((q / maxQty) * 100));
            return `<span class="book-trend-bar" style="height:${h}%" title="${escapeHtml(formatDate(days30[i]))}: ${q} Bücher"></span>`;
          }).join('');

          bookSection.innerHTML = `
            <h3 class="panel-title book-stats-title">📚 Verkaufsstatistik <span>Schwerpunkt Bücher</span></h3>
            <div class="book-stats-card">
              <div class="book-stats-grid">
                <div class="book-stat"><span class="book-stat-label">Verkauft diese Woche</span><span class="book-stat-value">${bs.weekQty.toLocaleString('de-DE')}</span></div>
                <div class="book-stat"><span class="book-stat-label">Ø pro Tag</span><span class="book-stat-value">${bs.avgPerDayQty.toLocaleString('de-DE', { maximumFractionDigits: 1 })}</span></div>
                <div class="book-stat"><span class="book-stat-label">Bester Tag</span><span class="book-stat-value">${bs.bestDay ? bs.bestDay.qty.toLocaleString('de-DE') : '–'}</span><span class="book-stat-sub">${bs.bestDay ? escapeHtml(formatDate(bs.bestDay.date)) : ''}</span></div>
                <div class="book-stat"><span class="book-stat-label">Wochenvergleich</span><span class="book-stat-value ${wc.direction}">${arrow} ${wc.pct === null ? escapeHtml(wc.label) : escapeHtml(bkmpFormatPercent(wc.pct))}</span></div>
                <div class="book-stat"><span class="book-stat-label">Umsatz Bücher</span><span class="book-stat-value">${bkmpFormatCurrency(bs.totalRevenueAllTime)}</span></div>
                <div class="book-stat"><span class="book-stat-label">Anteil am Umsatz</span><span class="book-stat-value">${shareOfRevenue === null ? '–' : bkmpFormatPercent(shareOfRevenue).replace(/^[+−±]/, '')}</span></div>
              </div>
              <div class="book-trend-chart" aria-label="Bücher verkauft, letzte 30 Tage">${barsHtml}</div>
              <p class="book-stats-hint">${bs.hasAnyEstimatedQty ? `Stückzahlen werden bei der Erfassung gespeichert (auch unabhängig vom Betrag, z. B. bei Rabatt-Bestellungen) - ältere Einträge ohne gespeicherte Stückzahl werden weiterhin aus dem hinterlegten Buchpreis (${bkmpFormatCurrency(bs.unitPrice)}) geschätzt.` : 'Stückzahlen sind für alle Einträge exakt erfasst.'}</p>
            </div>`;
        }
      }

      /* ---------------- Monats-Prognose (Auftrag Abschnitt 13, optional) ---------------- */
      const projArea = document.getElementById('monthlyProjectionArea');
      if (projArea) {
        if (totalIncome === 0) {
          projArea.innerHTML = '';
        } else {
          const proj = bkmpCalculateMonthlyProjection(data.income, new Date());
          projArea.innerHTML = `
            <div class="monthly-projection-card">
              <div>
                <span class="mp-label">Aktueller Monatsumsatz</span>
                <strong class="mp-value">${bkmpFormatCurrency(proj.monthSoFar)}</strong>
              </div>
              <div class="mp-arrow">→</div>
              <div>
                <span class="mp-label">Prognose Monatsende <em>(Prognose)</em></span>
                <strong class="mp-value mp-projected">${bkmpFormatCurrency(proj.projected)}</strong>
                <span class="mp-hint">basierend auf aktuellem Tagesdurchschnitt (${proj.daysElapsed}/${proj.daysInMonth} Tage)</span>
              </div>
            </div>`;
        }
      }
    })();

    /* Donut-Chart: Anteil jeder Einnahmequelle an den Gesamteinnahmen */
    const chartArea = document.getElementById('chartArea');
    const palette = ['#9333EA', '#C9A56A', '#4ADE80', '#38BDF8', '#F472B6', '#F87171', '#FBBF24'];

    if (data.income.length === 0 || totalIncome === 0) {
      chartArea.innerHTML = '<p class="empty-hint">Noch keine Einnahmen erfasst. Trage sie im Admin-Panel ein, sobald du eingeloggt bist.</p>';
    } else {
      // Gleiche Kategorien zusammenrechnen, aber die Buchungs-Reihenfolge behalten.
      const grouped = {};
      const groupedIncome = [];
      data.income.forEach(item => {
        if (!grouped[item.name]) {
          grouped[item.name] = { name: item.name, amount: 0 };
          groupedIncome.push(grouped[item.name]);
        }
        grouped[item.name].amount += Number(item.amount || 0);
      });
      /* Nutzerwunsch (Feedback von DerJannikHase): hoechste Prozentsaetze
         zuerst, statt in reiner Buchungs-Reihenfolge - macht Legende UND
         Donut-Farbverteilung auf einen Blick lesbarer. */
      groupedIncome.sort((a, b) => b.amount - a.amount);

      let gradientParts = [];
      let cursor = 0;
      let legendHtml = '';

      groupedIncome.forEach((item, i) => {
        const pct = (item.amount / totalIncome) * 100;
        const color = palette[i % palette.length];
        gradientParts.push(`${color} ${cursor}% ${cursor + pct}%`);
        cursor += pct;
        const amountLabel = bkmpFormatCurrency(item.amount);
        const percentLabel = pct.toFixed(1) + '%';
        const tooltip = escapeHtml(`${item.name}: ${amountLabel} = ${percentLabel}`);
        legendHtml += `
          <div class="legend-item" data-tooltip="${tooltip}" tabindex="0" aria-label="${tooltip}">
            <span class="legend-dot" style="background:${color}"></span>
            <span>${escapeHtml(item.name)}</span>
            <span class="amt">${percentLabel}</span>
          </div>`;
      });

      function getIsoWeek(date) {
        const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
        const day = d.getUTCDay() || 7;
        d.setUTCDate(d.getUTCDate() + 4 - day);
        const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
      }

      function addDays(date, days) {
        const next = new Date(date);
        next.setDate(next.getDate() + days);
        return next;
      }

      function toIsoDate(date) {
        return date.toISOString().slice(0, 10);
      }

      function shortDateLabel(isoDate) {
        return new Date(isoDate + 'T00:00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
      }

      function buildRevenueSeries(mode) {
        const groups = {};
        data.income.forEach(item => {
          if (!item.date) return;
          const d = new Date(item.date + 'T00:00:00');
          let key = item.date;
          let name = formatDate(item.date);
          let shortDate = shortDateLabel(item.date);

          if (mode === 'weekly') {
            const monday = addDays(d, -((d.getDay() + 6) % 7));
            const sunday = addDays(monday, 6);
            key = toIsoDate(monday);
            name = `KW ${getIsoWeek(monday)} · ${shortDateLabel(toIsoDate(monday))} - ${shortDateLabel(toIsoDate(sunday))}`;
            shortDate = `KW ${getIsoWeek(monday)}`;
          }

          if (mode === 'monthly') {
            key = item.date.slice(0, 7);
            name = new Date(item.date.slice(0, 7) + '-01T00:00:00').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
            shortDate = new Date(item.date.slice(0, 7) + '-01T00:00:00').toLocaleDateString('de-DE', { month: 'short', year: '2-digit' });
          }

          if (!groups[key]) groups[key] = { key, name, shortDate, amount: 0 };
          groups[key].amount += Number(item.amount || 0);
        });
        const sorted = Object.values(groups).sort((a, b) => a.key.localeCompare(b.key));
        return mode === 'daily' ? sorted.slice(-14) : sorted;
      }

      /* Hover-Tooltip 23.08.2026 (Nutzer-Screenshots "Weiterhin verdeckt" +
         danach explizit "Möchte das wie vorher.." - der schwebende, am Punkt
         klebende Tooltip aus der Zeit VOR diesem Fix war das gewuenschte
         Verhalten, eine feste Anzeige-Zeile darueber (kurzzeitig ausprobiert)
         war es NICHT). Root Cause der eigentlichen Ueberlappung, live per
         elementFromPoint() gegen die echten Produktionsdaten bewiesen: bei
         einem hohen Datenpunkt (nah am oberen Chart-Rand, y bis 16%) reichte
         der feste Abstand ueber dem Punkt (nur 10px + Tooltip-Eigenhoehe
         ~47px) nicht aus, um ihn VOLLSTAENDIG oberhalb des Charts anzuzeigen -
         das Restliche wurde per verschachtelter transform-Vorfahren
         (.panels-track fuers Tab-Wischen + .line-point selbst) sichtbar aus
         .mini-line-charts overflow:hidden herausgerissen und ragte ueber die
         Taeglich/Woechentlich/Monatlich-Umschalter (aehnliche Bugklasse wie
         der bereits dokumentierte Positivmodus-Transform-Fund vom 21.08.).
         Zwei margin-top-Versuche haben daran nichts strukturell geaendert
         (margin-top vergroessert nur den Abstand VOR dem Chart, nicht die
         Position des Tooltips RELATIV ZUM PUNKT selbst) - die richtige, aus
         der Web-UI-Praxis bekannte Loesung ist ein "Flip": reicht der Platz
         OBERHALB des Punkts nicht (per fixem Prozent-Schwellwert bereits beim
         Rendern berechnet, nicht erst beim Hovern), zeigt der Tooltip
         stattdessen UNTERHALB - dort ist bei einem hohen Punkt immer reichlich
         Platz (>60% der Charthoehe), der Tooltip bleibt dadurch IMMER
         komplett innerhalb der Chart-Flaeche und muss nie mehr aus deren
         overflow:hidden herausragen. Schwellwert 32% deckt mit Puffer die auf
         Mobil (190px Charthoehe) benoetigten ~30% ab (57px Tooltip-Bedarf /
         190px). Live an genau dem gemeldeten Punkt (20. August, y≈16%)
         nachgemessen: Tooltip zeigt jetzt unterhalb, bleibt vollstaendig
         innerhalb des Charts, keine Ueberlappung mit den Umschaltern mehr. */
      function renderRevenueLineChart(mode) {
        const chartPoints = buildRevenueSeries(mode);
        const modeLabel = mode === 'weekly' ? 'Woche' : mode === 'monthly' ? 'Monat' : 'Tag';
        const compareLabel = mode === 'weekly' ? 'zur Vorwoche' : mode === 'monthly' ? 'zum Vormonat' : 'zum Vortag';
        const maxAmount = Math.max(...chartPoints.map(item => item.amount), 1);
        // Uebersichtlicherer Achsen-Block (Nutzer-Screenshot 29.08.2026, "das
        // rot markierte uebersichtlicher machen... Niedrigste... Durchschnitt")
        // - statt eines starren "0 €" (bei Millionen-Betraegen kaum eine
        // sinnvolle Referenz) zeigen wir den tatsaechlichen niedrigsten
        // sichtbaren Punkt + den Durchschnitt aller sichtbaren Punkte.
        const minAmount = chartPoints.length ? Math.min(...chartPoints.map(item => item.amount)) : 0;
        const avgAmount = chartPoints.length ? chartPoints.reduce((sum, item) => sum + item.amount, 0) / chartPoints.length : 0;
        const linePoints = chartPoints.length === 1
          ? [{ ...chartPoints[0], x: 50, y: 50 }]
          : chartPoints.map((item, i) => ({
              ...item,
              x: 10 + (i / (chartPoints.length - 1)) * 80,
              y: 82 - (item.amount / maxAmount) * 66
            }));
        const areaPath = linePoints.length
          ? `M ${linePoints[0].x.toFixed(2)} 86 L ${linePoints.map(point => `${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(' L ')} L ${linePoints[linePoints.length - 1].x.toFixed(2)} 86 Z`
          : '';
        const linePath = linePoints.length
          ? `M ${linePoints.map(point => `${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(' L ')}`
          : '';
        const labelStep = Math.max(1, Math.ceil(linePoints.length / 7));
        // Punkte nah am oberen Rand (y < 32%) bekommen ihren Tooltip UNTERHALB
        // statt oberhalb - siehe grosser Kommentar oben.
        const FLIP_BELOW_Y_THRESHOLD = 32;
        const pointHtml = linePoints.map((point, i) => {
          const previous = i > 0 ? linePoints[i - 1].amount : null;
          const diff = previous === null ? 0 : point.amount - previous;
          const diffLabel = previous === null
            ? `erster ${modeLabel}`
            : `${diff >= 0 ? '+' : '-'}${bkmpFormatCurrency(Math.abs(diff))} ${compareLabel}`;
          const flipBelow = point.y < FLIP_BELOW_Y_THRESHOLD;
          return `
            <button class="line-point${flipBelow ? ' line-point-flip-below' : ''}" style="left:${point.x}%; top:${point.y}%;" type="button" aria-label="${point.name}: ${bkmpFormatCurrency(point.amount)}, ${diffLabel}">
              <span>${point.name}: ${bkmpFormatCurrency(point.amount)}<small>${diffLabel}</small></span>
            </button>`;
        }).join('');
        const labelHtml = linePoints.map((point, i) => {
          const show = i === 0 || i === linePoints.length - 1 || i % labelStep === 0;
          return show ? `<span class="line-date-label" style="left:${point.x}%">${point.shortDate}</span>` : '';
        }).join('');
        const active = value => value === mode ? 'active' : '';

        /* Aktueller-Zeitraum-Vergleich (Auftrag Abschnitt 12) - nutzt bewusst
           dieselben chartPoints wie der Chart selbst (letzter vs. vorletzter
           Punkt), NICHT fest "heute/gestern" verdrahtet - passt sich dadurch
           automatisch an Taeglich/Woechentlich/Monatlich an. */
        let periodCompareHtml = '';
        if (linePoints.length >= 1) {
          const latest = linePoints[linePoints.length - 1];
          const prevPoint = linePoints.length >= 2 ? linePoints[linePoints.length - 2] : null;
          const change = bkmpCalculatePeriodChange(latest.amount, prevPoint ? prevPoint.amount : 0);
          const arrow = change.direction === 'up' ? '↗' : change.direction === 'down' ? '↘' : '→';
          const diffLabel = prevPoint ? `${change.diffAbs >= 0 ? '+' : '−'}${bkmpFormatCurrency(Math.abs(change.diffAbs))} ${compareLabel}` : '';
          periodCompareHtml = `
            <div class="line-period-compare">
              <span class="lpc-label">${escapeHtml(latest.name)}</span>
              <strong class="lpc-value">${bkmpFormatCurrency(latest.amount)}</strong>
              <span class="lpc-change ${change.direction}">${arrow} ${change.pct === null ? escapeHtml(change.label) : escapeHtml(bkmpFormatPercent(change.pct))}</span>
              ${diffLabel ? `<span class="lpc-diff">${escapeHtml(diffLabel)}</span>` : ''}
            </div>`;
        }

        return `
          <div class="line-card" id="revenueLineCard">
            <div class="line-head">
              <div>
                <h3>Umsatz pro ${modeLabel}</h3>
                <p>Vergleich ${compareLabel}</p>
              </div>
              <div class="line-head-right">
                <span>Gesamt ${bkmpFormatCurrency(totalIncome)}</span>
                <div class="line-mode-tabs" aria-label="Zeitraum auswählen">
                  <button class="${active('daily')}" type="button" data-chart-mode="daily">Täglich</button>
                  <button class="${active('weekly')}" type="button" data-chart-mode="weekly">Wöchentlich</button>
                  <button class="${active('monthly')}" type="button" data-chart-mode="monthly">Monatlich</button>
                </div>
              </div>
            </div>
            ${periodCompareHtml}
            <div class="mini-line-chart" aria-label="Umsatz-Verlauf">
              <div class="line-axis-info">
                <div class="line-axis-row is-max"><span class="line-axis-label">Max</span><span class="line-axis-value">${bkmpFormatCurrency(maxAmount)}</span></div>
                <div class="line-axis-row is-avg"><span class="line-axis-label">Ø</span><span class="line-axis-value">${bkmpFormatCurrency(avgAmount)}</span></div>
                <div class="line-axis-row is-min"><span class="line-axis-label">Min</span><span class="line-axis-value">${bkmpFormatCurrency(minAmount)}</span></div>
              </div>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <path class="line-area" d="${areaPath}"></path>
                <path class="line-stroke" d="${linePath}"></path>
              </svg>
              ${pointHtml}
              <div class="line-date-row">${labelHtml}</div>
            </div>
          </div>`;
      }

      function bindRevenueModeButtons() {
        chartArea.querySelectorAll('[data-chart-mode]').forEach(btn => {
          btn.addEventListener('click', () => {
            const lineCard = document.getElementById('revenueLineCard');
            if (!lineCard) return;
            lineCard.outerHTML = renderRevenueLineChart(btn.dataset.chartMode);
            bindRevenueModeButtons();
          });
        });
      }

      /* Top-Kategorie + groesster Aufsteiger (Auftrag Abschnitt 11) - direkt
         aus den bereits geladenen Daten, kein neuer Supabase-Aufruf. */
      const topCatResult = bkmpCalculateTopCategory(data.income, bkmpToIsoDate(new Date()));
      let topCategoryHtml = '';
      if (topCatResult.top) {
        const tc = topCatResult.top.change;
        const tcArrow = tc.direction === 'up' ? '↗' : tc.direction === 'down' ? '↘' : '→';
        topCategoryHtml = `
          <div class="top-category-widget">
            <div class="top-category-row"><span class="top-category-medal">🏆</span><span class="top-category-name">${escapeHtml(topCatResult.top.category)}</span></div>
            <div class="top-category-share">${topCatResult.top.share === null ? '–' : bkmpFormatPercent(topCatResult.top.share).replace(/^[+−±]/, '')} aller Einnahmen (7 Tage)</div>
            <div class="top-category-change ${tc.direction}">${tcArrow} ${tc.pct === null ? escapeHtml(tc.label) : escapeHtml(bkmpFormatPercent(tc.pct))} ggü. Vorwoche</div>
            ${topCatResult.riser && topCatResult.riser.category !== topCatResult.top.category ? `
              <div class="top-category-riser">
                <span>Größter Aufsteiger</span>
                <strong>${escapeHtml(topCatResult.riser.category)}</strong>
                <span class="up">${escapeHtml(bkmpFormatPercent(topCatResult.riser.change.pct))}</span>
              </div>` : ''}
          </div>`;
      }

      chartArea.innerHTML = `
        <div class="chart-block">
          <div class="chart-summary">
            <div class="donut" style="background: conic-gradient(${gradientParts.join(',')})">
              <div class="donut-center">
                <span>Gesamt</span>
                <strong>${bkmpFormatCurrency(totalIncome)}</strong>
              </div>
            </div>
            <div class="legend">${legendHtml}</div>
            ${topCategoryHtml}
          </div>
          ${renderRevenueLineChart('daily')}
        </div>`;
      bindRevenueModeButtons();
    }

    /* Investoren (30.08.2026, visuelles Redesign - siehe CLAUDE.md fuer die
       vollstaendige Auftragsdoku). isInInvestorPeriod/sumForInvestorPeriod/
       formatInvestorPeriod sowie die payout-Formel (periodNet * sharePercent
       / 100) sind UNVERAENDERT die bereits bestehende Businesslogik - nur
       die Darstellung drumherum wurde neu strukturiert. */
    const investorGrid = document.getElementById('investorGrid');
    const investorKpiRowEl = document.getElementById('investorKpiRow');
    const investorHighlightEl = document.getElementById('investorHighlight');
    const investorTimelineEl = document.getElementById('investorTimeline');
    function isInInvestorPeriod(item, inv) {
      if (!item.date) return false;
      if (inv.startDate && item.date < inv.startDate) return false;
      if (inv.endDate && item.date > inv.endDate) return false;
      return true;
    }
    function sumForInvestorPeriod(list, inv) {
      return bkmpSum(list.filter(item => isInInvestorPeriod(item, inv)));
    }
    function formatInvestorPeriod(inv) {
      if (inv.startDate && inv.endDate) return `${formatDate(inv.startDate)} - ${formatDate(inv.endDate)}`;
      if (inv.startDate) return `seit ${formatDate(inv.startDate)}`;
      if (inv.endDate) return `bis ${formatDate(inv.endDate)}`;
      return 'Gesamter Zeitraum';
    }

    /* Dezente Inline-SVG-Icons (Auftrag: "keine Emoji-Icons" fuer die neuen
       KPI-/Status-/Highlight-Elemente) - schlichte, einheitliche 18x18-
       Strichzeichnungen, erben ihre Farbe ueber currentColor per CSS. */
    const BKMP_INVESTOR_ICONS = {
      users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
      wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-1"/><path d="M17 14a2 2 0 1 1 0-4h4v4h-4Z"/></svg>',
      pie: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>',
      trending: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>',
      check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
      heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z"/></svg>'
    };

    /* Leitet fuer einen Investor alle abgeleiteten Anzeigewerte EINMAL ab
       (Zeitraum-Ergebnis/aktueller Anteil/ROI) - dieselbe payout-Formel wie
       zuvor, nur zentral statt inline berechnet, damit KPI-Zeile/Highlight/
       Karten/Timeline konsistent dieselben Zahlen wiederverwenden.
       13.09.2026 (Nutzerentscheidung nach echtem Live-Vorfall): Mitarbeiter-
       Lohn-Auszahlungen (BKMP_WAGE_PAYOUT_CATEGORY, siehe app.js) zaehlen
       bewusst NICHT in periodExpenses - eine echte 40-Mio.-Auszahlung hatte
       sonst am selben Tag ALLE gerade aktiven Investoren-Anteile proportional
       mitgesenkt (z.B. bei 15% Beteiligung -6 Mio., obwohl der Investor mit
       der Lohnzahlung selbst nichts zu tun hat). Lohn bleibt trotzdem eine
       ganz normale Ausgabe fuer Uebersicht/Finanzseite/Netto-Gewinn - nur
       die Investoren-Gewinnbeteiligung rechnet ihn nicht mit ein. */
    function bkmpInvestorDerive(inv) {
      const periodIncome = sumForInvestorPeriod(data.income, inv);
      const investorRelevantExpenses = (data.expenses || []).filter(item => item.category !== BKMP_WAGE_PAYOUT_CATEGORY);
      const periodExpenses = sumForInvestorPeriod(investorRelevantExpenses, inv);
      const periodNet = periodIncome - periodExpenses;
      const payout = periodNet > 0 ? (periodNet * Number(inv.sharePercent || 0)) / 100 : 0;
      const invested = Number(inv.invested || 0);
      /* ROI (Auftrag Abschnitt 5, "nur wenn sauber aus vorhandenen Werten
         berechenbar") = Zeitraum-Gewinn relativ zur Investitionssumme -
         exakt dieselben zwei bereits angezeigten Werte, keine neue Kennzahl. */
      const roi = invested > 0 ? (periodNet / invested) * 100 : null;
      return { periodIncome, periodExpenses, periodNet, payout, invested, roi };
    }
    function investorDisplayName(inv) {
      return inv.anonymous ? 'Anonym' : (inv.name || '');
    }
    function investorAvatarHtml(inv) {
      const isAnonymous = Boolean(inv.anonymous);
      const mcName = isAnonymous ? '' : (inv.minecraftName || '').trim();
      const avatar = mcName ? `https://minotar.net/helm/${encodeURIComponent(mcName)}/96.png` : '';
      const invName = investorDisplayName(inv);
      return avatar
        ? `<img class="investor-avatar" src="${avatar}" alt="Minecraft-Kopf von ${escapeHtml(mcName)}" loading="lazy" decoding="async">`
        : `<div class="investor-avatar investor-avatar-fallback">${isAnonymous ? '?' : escapeHtml(invName.slice(0, 1).toUpperCase())}</div>`;
    }
    /* Laufzeit-Fortschritt (Auftrag Abschnitt 3) - rein visuelle Berechnung,
       keine Businesslogik. Ohne Start+Ende kein Balken. Bei ueberschrittenem
       Enddatum bleibt der Balken bei 100% stehen (Math.min). */
    function investorProgress(inv) {
      if (!inv.startDate || !inv.endDate) return null;
      const start = new Date(inv.startDate + 'T00:00:00');
      const end = new Date(inv.endDate + 'T00:00:00');
      const now = new Date();
      const totalMs = end - start;
      if (!(totalMs > 0)) return null;
      const pct = Math.max(0, Math.min(100, ((now - start) / totalMs) * 100));
      const daysRemaining = Math.ceil((end - now) / 86400000);
      return { pct, daysRemaining };
    }

    const investorList = data.investors || [];
    const investorDerived = investorList.map(inv => ({ inv, ...bkmpInvestorDerive(inv) }));
    const activeInvestors = investorDerived.filter(d => !d.inv.paidOut);
    const concludedInvestors = investorDerived.filter(d => d.inv.paidOut);

    /* ---------------- KPI-Zeile (Auftrag Abschnitt 1) ---------------- */
    if (investorKpiRowEl) {
      if (investorList.length === 0) {
        investorKpiRowEl.innerHTML = '';
      } else {
        const totalInvested = investorDerived.reduce((sum, d) => sum + d.invested, 0);
        const activeShareTotal = activeInvestors.reduce((sum, d) => sum + d.payout, 0);
        const totalProfit = investorDerived.reduce((sum, d) => sum + d.payout, 0);
        const investorKpiCard = (icon, label, value) =>
          `<div class="kpi-card investor-kpi-card"><div class="kpi-card-icon">${icon}</div><div class="kpi-label">${escapeHtml(label)}</div><div class="kpi-value">${value}</div></div>`;
        investorKpiRowEl.innerHTML = [
          investorKpiCard(BKMP_INVESTOR_ICONS.users, 'Aktive Investoren', String(activeInvestors.length)),
          investorKpiCard(BKMP_INVESTOR_ICONS.wallet, 'Investiertes Kapital', bkmpFormatCurrency(totalInvested)),
          investorKpiCard(BKMP_INVESTOR_ICONS.pie, 'Aktueller Gesamtanteil', bkmpFormatCurrency(activeShareTotal)),
          investorKpiCard(BKMP_INVESTOR_ICONS.trending, 'Investorengewinn gesamt', bkmpFormatCurrency(totalProfit))
        ].join('');
      }
    }

    /* ---------------- Highlight (Auftrag Abschnitt 9, EIN einzelner Wert) ---------------- */
    if (investorHighlightEl) {
      const best = activeInvestors.reduce((top, d) => (!top || d.payout > top.payout) ? d : top, null);
      investorHighlightEl.innerHTML = (best && best.payout > 0) ? `
        <div class="investor-highlight-banner">
          <span class="investor-highlight-icon">${BKMP_INVESTOR_ICONS.trending}</span>
          <div class="investor-highlight-text">
            <span class="investor-highlight-kicker">Höchster Investorengewinn</span>
            <strong>${escapeHtml(investorDisplayName(best.inv))}</strong>
          </div>
          <span class="investor-highlight-value pos">+${bkmpFormatCurrency(best.payout)}</span>
        </div>` : '';
    }

    /* ---------------- Aktive Karten (Auftrag Abschnitt 3/4/5/6) ---------------- */
    function renderActiveInvestorCard(d) {
      const { inv, periodNet, payout, invested, roi } = d;
      const invName = investorDisplayName(inv);
      const mcName = inv.anonymous ? '' : (inv.minecraftName || '').trim();
      const sharePercent = Number(inv.sharePercent || 0);
      const progress = investorProgress(inv);
      const progressHtml = progress ? `
            <div class="investor-progress">
              <div class="investor-progress-track"><div class="investor-progress-fill" style="width:${progress.pct.toFixed(1)}%"></div></div>
              <span class="investor-progress-label">${progress.daysRemaining > 0 ? `Noch ${progress.daysRemaining} Tag${progress.daysRemaining === 1 ? '' : 'e'}` : `${progress.pct.toFixed(0)}% der Laufzeit abgeschlossen`}</span>
            </div>` : '';
      const roiHtml = roi !== null ? `<span class="investor-roi ${roi >= 0 ? 'pos' : 'neg'}">${roi >= 0 ? '+' : ''}${roi.toLocaleString('de-DE', { maximumFractionDigits: 2 })}% ROI</span>` : '';
      return `
          <div class="investor-card investor-card-rich">
            <span class="investor-card-watermark" aria-hidden="true">${sharePercent}%</span>
            <div class="investor-head">
              ${investorAvatarHtml(inv)}
              <div class="investor-title-block">
                <div class="investor-name">${escapeHtml(invName)}</div>
                ${mcName ? `<div class="investor-mc">${escapeHtml(mcName)}</div>` : ''}
              </div>
              <span class="investor-status-badge investor-status-active"><span class="investor-status-dot"></span>Aktiv</span>
              ${inv.payoutProofUrl ? `<img class="investor-payout-thumb" src="${escapeHtml(inv.payoutProofUrl)}" data-full="${escapeHtml(inv.payoutProofUrl)}" data-investor-name="${escapeHtml(invName)}" alt="Auszahlungsbeweis von ${escapeHtml(invName)} - zum Vergrößern anklicken" title="Auszahlungsbeweis anzeigen" loading="lazy" decoding="async">` : ''}
            </div>
            <div class="investor-period">${formatInvestorPeriod(inv)}</div>
            ${progressHtml}
            <div class="investor-highlight">
              <span>Aktueller Anteil</span>
              <strong>${bkmpFormatCurrency(payout)}</strong>
            </div>
            <div class="investor-metrics">
              <div><span>Investiert</span><strong>${bkmpFormatCurrency(invested)}</strong></div>
              <div><span>Beteiligung</span><strong>${sharePercent}%</strong></div>
              <div><span>Zeitraum-Gewinn</span><strong class="${periodNet >= 0 ? 'pos' : 'neg'}">${bkmpFormatCurrency(periodNet)}</strong>${roiHtml}</div>
            </div>
            ${inv.payoutButtonPrank ? `<button class="investor-payout-request-btn" type="button" data-investor-name="${escapeHtml(invName)}" data-payout-amount="${escapeHtml(bkmpFormatCurrency(Number(inv.invested || 0) + payout))}">💸 Auszahlung beantragen</button>` : ''}
          </div>`;
    }

    /* ---------------- Abgeschlossene Karten, kompakt (Auftrag Abschnitt 7/8) ---------------- */
    function renderConcludedInvestorCard(d) {
      const { inv, payout, invested } = d;
      const invName = investorDisplayName(inv);
      const mcName = inv.anonymous ? '' : (inv.minecraftName || '').trim();
      const sharePercent = Number(inv.sharePercent || 0);
      return `
          <div class="investor-card investor-card-concluded investor-card-compact">
            <div class="investor-head">
              ${investorAvatarHtml(inv)}
              <div class="investor-title-block">
                <div class="investor-name">${escapeHtml(invName)}</div>
                ${mcName ? `<div class="investor-mc">${escapeHtml(mcName)}</div>` : ''}
              </div>
              <span class="investor-status-badge investor-status-done">${BKMP_INVESTOR_ICONS.check}Abgeschlossen</span>
              ${inv.payoutProofUrl ? `<img class="investor-payout-thumb" src="${escapeHtml(inv.payoutProofUrl)}" data-full="${escapeHtml(inv.payoutProofUrl)}" data-investor-name="${escapeHtml(invName)}" alt="Auszahlungsbeweis von ${escapeHtml(invName)} - zum Vergrößern anklicken" title="Auszahlungsbeweis anzeigen" loading="lazy" decoding="async">` : ''}
            </div>
            <div class="investor-concluded-period">${formatInvestorPeriod(inv)}</div>
            <div class="investor-metrics investor-concluded-metrics">
              <div><span>Investiert</span><strong>${bkmpFormatCurrency(invested)}</strong></div>
              <div><span>Gewinn</span><strong class="pos">${bkmpFormatCurrency(payout)}</strong></div>
              <div><span>Beteiligung</span><strong>${sharePercent}%</strong></div>
            </div>
            <div class="investor-thankyou-note">${BKMP_INVESTOR_ICONS.heart}<em>Vielen Dank für dein Vertrauen und deine Unterstützung – ohne Investoren wie dich wäre BKMP nicht das, was es heute ist.</em></div>
          </div>`;
    }

    if (investorList.length === 0) {
      investorGrid.innerHTML = '<p class="empty-hint">Noch keine Investoren eingetragen.</p>';
    } else {
      const activeHtml = activeInvestors.length
        ? `<div class="investor-active-cards">${activeInvestors.map(renderActiveInvestorCard).join('')}</div>`
        : '<p class="empty-hint">Aktuell keine laufenden Investments.</p>';
      const historyHtml = concludedInvestors.length ? `
        <h3 class="investor-section-title investor-section-title-history">Investment-Historie</h3>
        <div class="investor-history-cards">${concludedInvestors.map(renderConcludedInvestorCard).join('')}</div>` : '';
      investorGrid.innerHTML = `
        <h3 class="investor-section-title">Aktive Investments</h3>
        ${activeHtml}
        ${historyHtml}`;
    }

    /* ---------------- Timeline (Auftrag Abschnitt 11, rein datengetrieben) ---------------- */
    if (investorTimelineEl) {
      const monthMap = new Map();
      const ensureMonth = key => { if (!monthMap.has(key)) monthMap.set(key, { started: [], concluded: [] }); return monthMap.get(key); };
      investorList.forEach(inv => {
        const name = investorDisplayName(inv);
        if (inv.startDate) ensureMonth(inv.startDate.slice(0, 7)).started.push(name);
        if (inv.paidOut && inv.endDate) ensureMonth(inv.endDate.slice(0, 7)).concluded.push(name);
      });
      const months = [...monthMap.keys()].sort();
      if (months.length >= 2) {
        const MONTH_NAMES = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
        const itemsHtml = months.map(key => {
          const [y, m] = key.split('-');
          const entry = monthMap.get(key);
          const lines = [];
          if (entry.started.length === 1) lines.push(`${escapeHtml(entry.started[0])} startet ${entry.started[0] === 'Anonym' ? 'ein' : 'sein'} Investment`);
          else if (entry.started.length > 1) lines.push(`${escapeHtml(entry.started.slice(0, -1).join(', '))} und ${escapeHtml(entry.started[entry.started.length - 1])} starten ihr Investment`);
          if (entry.concluded.length === 1) lines.push(`Investment von ${escapeHtml(entry.concluded[0])} wird abgeschlossen`);
          else if (entry.concluded.length > 1) lines.push(`${entry.concluded.length} Investments werden abgeschlossen`);
          return `<div class="investor-timeline-item"><span class="investor-timeline-month">${MONTH_NAMES[Number(m) - 1]} ${y}</span><span class="investor-timeline-text">${lines.join(' · ')}</span></div>`;
        }).join('');
        investorTimelineEl.innerHTML = `<h3 class="investor-section-title investor-timeline-title">Investment-Timeline</h3><div class="investor-timeline">${itemsHtml}</div>`;
      } else {
        investorTimelineEl.innerHTML = '';
      }
    }

    /* Alle Einträge (Ledger-Liste) — begrenzt auf die letzten 15 */
    const ledgerList = document.getElementById('ledgerList');
    const ledgerEntries = [
      ...data.income.map((item, index) => ({ ...item, type: 'in', order: item.createdAt || index })),
      ...data.expenses.map((item, index) => ({ ...item, type: 'out', order: item.createdAt || index }))
    ]
      .sort((a, b) => {
        const dateCompare = (b.date || '').localeCompare(a.date || '');
        if (dateCompare !== 0) return dateCompare;
        return (b.order || 0) - (a.order || 0);
      })
      .slice(0, 15);

    if (ledgerEntries.length === 0) {
      ledgerList.innerHTML = '<p class="empty-hint">Noch keine Einträge vorhanden.</p>';
    } else {
      ledgerList.innerHTML = ledgerEntries.map(item => `
        <div class="ledger-row">
          <div class="l-left">
            <span class="ledger-tag ${item.type}">${item.type === 'in' ? 'Einnahmen' : 'Ausgaben'}</span>
            <span>${escapeHtml(item.name)}</span>
            <span class="ledger-date">${item.date ? escapeHtml(formatDate(item.date)) : ''}</span>
          </div>
          <span class="amount ${item.type}">${item.type === 'in' ? '+' : '−'} ${bkmpFormatCurrency(item.amount)}</span>
        </div>
      `).join('');
    }

    /* ============================================================
       SW-Besucher-Statistik fuer /sw bk (29.08.2026) - siehe die reinen
       Berechnungs-Helfer (bkmpSw*) in app.js. Betrifft ausschliesslich den
       eigenen Shop, keine Konkurrenzdaten (Auftrag Abschnitt 28 - das
       Datenmodell selbst kennt gar keine fremden Shops).
       ============================================================ */
    (function renderSwStatsSection() {
      const section = document.getElementById('swStatsSection');
      if (!section) return;
      const swList = Array.isArray(data.swStats) ? data.swStats : [];
      if (swList.length === 0) { section.innerHTML = ''; return; }

      const todayIso = bkmpToIsoDate(new Date());
      const yesterdayIso = bkmpAddDaysIso(todayIso, -1);
      const weekStart = bkmpAddDaysIso(todayIso, -6);
      const prevWeekEnd = bkmpAddDaysIso(todayIso, -7);
      const prevWeekStart = bkmpAddDaysIso(todayIso, -13);

      const todayRow = bkmpSwFindRow(swList, todayIso);
      const yesterdayRow = bkmpSwFindRow(swList, yesterdayIso);
      const dayBeforeYesterdayIso = bkmpAddDaysIso(todayIso, -2);
      const dayBeforeYesterdayRow = bkmpSwFindRow(swList, dayBeforeYesterdayIso);

      /* "Aktueller Status" (Hero/Stärkster CB/Verteilung/Ranglistenstatus):
         bevorzugt einen echten todayRow, faellt aber automatisch auf
         yesterdayRow zurueck, sobald keiner existiert. Nutzer-Erklärung
         29.08.2026: der Eintrag für einen abgeschlossenen Tag entsteht real
         erst kurz NACH dessen Ende ("wenn ich es eintrage ist 0 uhr vom
         vortag") - im normalen Tagesablauf ist "todayRow" dadurch praktisch
         immer leer, bis der naechste Tag beginnt. Label passt sich dynamisch
         an, damit nie "heute" behauptet wird, waehrend eigentlich "gestern"
         gezeigt wird. */
      const displayRow = todayRow || yesterdayRow;
      const displayDateLabel = todayRow ? 'heute' : 'gestern';
      const displayPrevRow = todayRow ? yesterdayRow : dayBeforeYesterdayRow;
      const displayPrevLabel = todayRow ? 'gestern' : 'vorgestern';
      const displayTotal = bkmpSwRowTotal(displayRow);

      // Auftrag Abschnitt 23: fehlt der Vergleichs-Eintrag komplett, ist das
      // etwas anderes als "war 0" - die generische Change-Formel darf hier
      // nicht blind mit 0 rechnen.
      const todayChange = !displayPrevRow
        ? { pct: null, diffAbs: 0, direction: 'flat', label: `Kein Vergleich (${displayPrevLabel} nicht erfasst)` }
        : bkmpCalculatePeriodChange(displayTotal, bkmpSwRowTotal(displayPrevRow));

      const weekTotal = bkmpSwSumInRange(swList, weekStart, todayIso);
      const prevWeekTotal = bkmpSwSumInRange(swList, prevWeekStart, prevWeekEnd);
      const weekChange = bkmpCalculatePeriodChange(weekTotal, prevWeekTotal);

      const avg7 = bkmpSwAverage(swList, weekStart, todayIso);
      const bestDay = bkmpSwBestDay(swList);
      const strongestToday = bkmpSwStrongestCb(displayRow);
      const rankStatus = bkmpSwRankStatus(displayRow);

      function dirArrow(dir) { return dir === 'up' ? '↗' : dir === 'down' ? '↘' : '→'; }
      function changeLabel(change) { return change.pct === null ? change.label : bkmpFormatPercent(change.pct); }

      /* ---------------- Sekundaere KPI-Zeile (wiederverwendet .kpi-row/.kpi-card) ---------------- */
      function kpiCard(label, value, sub) {
        return `<div class="kpi-card"><div class="kpi-label">${escapeHtml(label)}</div><div class="kpi-value">${value}</div>${sub ? `<div class="kpi-sub">${sub}</div>` : ''}</div>`;
      }
      const kpiRowHtml = [
        kpiCard('Diese Woche', weekTotal.toLocaleString('de-DE'), `<span class="${weekChange.direction}">${dirArrow(weekChange.direction)} ${escapeHtml(changeLabel(weekChange))}</span> ggü. Vorwoche`),
        kpiCard('Ø Besucher/Tag', avg7 === null ? '–' : Math.round(avg7).toLocaleString('de-DE'), 'letzte 7 Tage, nur erfasste Tage'),
        kpiCard('Rekordtag', bestDay ? bestDay.total.toLocaleString('de-DE') : '–', bestDay ? escapeHtml(formatDate(bestDay.date)) : 'Noch keine Daten'),
        kpiCard('Stärkster CB', strongestToday ? BKMP_SW_CB_LABELS[strongestToday.cb] : '–', strongestToday ? `${strongestToday.visitors.toLocaleString('de-DE')} Besucher${strongestToday.sharePct !== null ? ' · ' + bkmpFormatPercent(strongestToday.sharePct).replace(/^[+−±]/, '') : ''}` : 'Noch keine Daten'),
        kpiCard('Top-5-Platzierungen', rankStatus.top5Count + ' von 6', `CityBuilds ${displayDateLabel} in Top 5`)
      ].join('');

      /* ---------------- 30-Tage-Chart mit CB-Filter (Auftrag Abschnitt 15) ---------------- */
      // Nur tatsaechlich vorhandene Tage (keine erfundenen 0-Tage fuer
      // Luecken) - identisches Prinzip wie buildRevenueSeries() beim
      // bestehenden Umsatzchart weiter oben in dieser Datei.
      const swSorted = [...swList].sort((a, b) => a.stat_date.localeCompare(b.stat_date));
      function swSeriesFor(mode) {
        const points = swSorted.slice(-30).map(row => ({
          date: row.stat_date,
          shortDate: new Date(row.stat_date + 'T00:00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }),
          amount: mode === 'total' ? bkmpSwRowTotal(row) : (Number(row[mode + '_visitors']) || 0)
        }));
        return points;
      }
      function renderSwChart(mode) {
        const points = swSeriesFor(mode);
        const maxAmount = Math.max(...points.map(p => p.amount), 1);
        // Gleicher Max/Ø/Min-Block wie beim Umsatzchart oben (Nutzer-Wunsch
        // 29.08.2026, konsistent auf beide Charts angewendet).
        const minAmount = points.length ? Math.min(...points.map(p => p.amount)) : 0;
        const avgAmount = points.length ? points.reduce((sum, p) => sum + p.amount, 0) / points.length : 0;
        const linePoints = points.length === 1
          ? [{ ...points[0], x: 50, y: 50 }]
          : points.map((p, i) => ({ ...p, x: points.length > 1 ? 10 + (i / (points.length - 1)) * 80 : 50, y: 82 - (p.amount / maxAmount) * 66 }));
        const areaPath = linePoints.length
          ? `M ${linePoints[0].x.toFixed(2)} 86 L ${linePoints.map(p => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' L ')} L ${linePoints[linePoints.length - 1].x.toFixed(2)} 86 Z`
          : '';
        const linePath = linePoints.length ? `M ${linePoints.map(p => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' L ')}` : '';
        const labelStep = Math.max(1, Math.ceil(linePoints.length / 7));
        const pointHtml = linePoints.map((p, i) => {
          const flipBelow = p.y < 32;
          return `<button class="line-point${flipBelow ? ' line-point-flip-below' : ''}" style="left:${p.x}%; top:${p.y}%;" type="button" aria-label="${p.date}: ${p.amount} Besucher"><span>${escapeHtml(p.shortDate)}: ${p.amount.toLocaleString('de-DE')} Besucher</span></button>`;
        }).join('');
        const labelHtml = linePoints.map((p, i) => (i === 0 || i === linePoints.length - 1 || i % labelStep === 0) ? `<span class="line-date-label" style="left:${p.x}%">${escapeHtml(p.shortDate)}</span>` : '').join('');
        const tabDef = [['total', 'Gesamt'], ...BKMP_SW_CB_KEYS.map(k => [k, BKMP_SW_CB_LABELS[k]])];
        const tabsHtml = tabDef.map(([val, label]) => `<button class="${val === mode ? 'active' : ''}" type="button" data-sw-chart-mode="${val}">${escapeHtml(label)}</button>`).join('');
        return `
          <div class="sw-chart-card" id="swChartCard">
            <div class="sw-chart-head">
              <h3>SW-Besucher – letzte 30 Tage</h3>
              <div class="line-mode-tabs sw-cb-tabs" aria-label="CityBuild auswählen">${tabsHtml}</div>
            </div>
            <div class="mini-line-chart" aria-label="SW-Besucher-Verlauf">
              <div class="line-axis-info">
                <div class="line-axis-row is-max"><span class="line-axis-label">Max</span><span class="line-axis-value">${maxAmount.toLocaleString('de-DE')}</span></div>
                <div class="line-axis-row is-avg"><span class="line-axis-label">Ø</span><span class="line-axis-value">${Math.round(avgAmount).toLocaleString('de-DE')}</span></div>
                <div class="line-axis-row is-min"><span class="line-axis-label">Min</span><span class="line-axis-value">${minAmount.toLocaleString('de-DE')}</span></div>
              </div>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <path class="line-area" d="${areaPath}"></path>
                <path class="line-stroke" d="${linePath}"></path>
              </svg>
              ${pointHtml}
              <div class="line-date-row">${labelHtml}</div>
            </div>
          </div>`;
      }
      function bindSwChartTabs() {
        section.querySelectorAll('[data-sw-chart-mode]').forEach(btn => {
          btn.addEventListener('click', () => {
            const card = document.getElementById('swChartCard');
            if (!card) return;
            card.outerHTML = renderSwChart(btn.dataset.swChartMode);
            bindSwChartTabs();
          });
        });
      }

      /* ---------------- Verteilung + Ranglistenstatus (Abschnitt 14/17/19) ---------------- */
      const distribution = bkmpSwDistribution(displayRow);
      const maxVisitors = Math.max(...distribution.map(d => d.visitors), 1);
      const distributionHtml = displayRow ? distribution.map(d => `
        <div class="sw-distribution-row">
          <span class="sw-distribution-cb">${BKMP_SW_CB_LABELS[d.cb]}</span>
          <span class="sw-distribution-track"><span class="sw-distribution-fill" style="width:${Math.max(2, (d.visitors / maxVisitors) * 100)}%"></span></span>
          <span class="sw-distribution-value">${d.visitors.toLocaleString('de-DE')}${d.sharePct !== null ? ' · ' + bkmpFormatPercent(d.sharePct).replace(/^[+−±]/, '') : ''}</span>
        </div>`).join('') : `<p class="empty-hint">Noch keine Daten für ${displayDateLabel} eingetragen.</p>`;

      const rankRowsHtml = BKMP_SW_CB_KEYS.map(key => {
        const rank = displayRow ? displayRow[key + '_rank'] : null;
        const badgeClass = !rank ? 'unset' : rank === 'not_in_top5' ? 'not-top5' : 'in-top5';
        const badgeLabel = !rank ? 'Nicht eingetragen' : BKMP_SW_RANK_LABELS[rank];
        const history = bkmpSwCbRankHistory(swList, key);
        const bestHint = history.bestRank ? `Beste Platzierung: #${history.bestRank}${history.bestRankDate ? ' am ' + formatDate(history.bestRankDate) : ''}` : '';
        return `<div class="sw-rank-row"><span class="sw-rank-cb">${BKMP_SW_CB_LABELS[key]}</span><span><span class="sw-rank-badge ${badgeClass}">${escapeHtml(badgeLabel)}</span>${bestHint ? `<span class="sw-rank-best">${escapeHtml(bestHint)}</span>` : ''}</span></div>`;
      }).join('');

      /* ---------------- Monatsstatistik (Abschnitt 22, optional) ---------------- */
      /* Nutzer-Wunsch 29.08.2026: die "Besucher & Umsatz"-Karte (Umsatz pro
         SW-Besuch/Wochenvergleiche) wurde ersatzlos entfernt - der Bezug
         zwischen SW-Besuchen und Umsatz war ohnehin nur ein indirekter
         Performance-Indikator ohne echten Kausalitätsnachweis. */
      const monthStats = bkmpSwMonthStats(swList, new Date());

      const extraHtml = `
        <div class="sw-extra-grid">
          <div class="sw-extra-card">
            <h4>Diesen Monat</h4>
            ${monthStats.hasData ? `
              <div class="sw-extra-row"><span>Besucher gesamt</span><strong>${monthStats.total.toLocaleString('de-DE')}</strong></div>
              <div class="sw-extra-row"><span>Ø pro Tag</span><strong>${monthStats.avgPerDay === null ? '–' : Math.round(monthStats.avgPerDay).toLocaleString('de-DE')}</strong></div>
              <div class="sw-extra-row"><span>Bester Tag</span><strong>${monthStats.bestDay ? monthStats.bestDay.total.toLocaleString('de-DE') : '–'}</strong></div>
              <div class="sw-extra-row"><span>Stärkster CB</span><strong>${monthStats.strongestCb ? BKMP_SW_CB_LABELS[monthStats.strongestCb.cb] : '–'}</strong></div>
              <div class="sw-extra-row"><span>Vs. Vormonat</span><strong class="${monthStats.change.direction}">${dirArrow(monthStats.change.direction)} ${escapeHtml(changeLabel(monthStats.change))}</strong></div>
            ` : '<p class="empty-hint">Noch keine Daten für diesen Monat.</p>'}
          </div>
        </div>`;

      section.innerHTML = `
        <h2 class="panel-title sw-stats-title">🚩 SW-Besucher <span>/sw bk</span></h2>
        <div class="sw-stats-hero">
          <span class="sw-stats-hero-value">${displayTotal.toLocaleString('de-DE')} Besucher ${displayDateLabel}</span>
          <span class="sw-stats-hero-change ${todayChange.direction}">${dirArrow(todayChange.direction)} ${escapeHtml(changeLabel(todayChange))} vs. ${displayPrevLabel}</span>
        </div>
        <div class="kpi-row">${kpiRowHtml}</div>
        ${renderSwChart('total')}
        <div class="sw-secondary-grid">
          <div class="sw-distribution-card"><h4>Verteilung (${displayDateLabel})</h4>${distributionHtml}</div>
          <div class="sw-rank-card"><h4>Ranglistenstatus</h4>${rankRowsHtml}<div class="sw-rank-summary"><strong>${rankStatus.top5Count} von 6</strong> CityBuilds ${displayDateLabel} in den Top 5</div></div>
        </div>
        ${extraHtml}
      `;
      bindSwChartTabs();
    })();

    /* Bugfix 29.08.2026 (Nutzer-Meldung: "wird viel von der Seite auf einmal
       abgeschnitten") - bkmpSyncPanelHeight() (siehe ganz oben in dieser
       Datei) setzt die Höhe von #panelsViewport explizit auf die aktuelle
       scrollHeight des sichtbaren Panels, wird bisher aber NUR bei echtem
       Tab-Wechsel (goTo()) und Fenster-Resize erneut aufgerufen. Da
       renderFinancialSections() (u.a. via Realtime-Update oder - wie beim
       eigenen Testen - durch manuelles Nachladen neuer Daten) die Höhe von
       #panel-main jederzeit auch OHNE Tab-Wechsel spürbar verändern kann
       (z.B. wenn #swStatsSection/#bookStatsSection von leer auf gefüllt
       wechselt), blieb die vorher gemessene, jetzt zu niedrige Höhe stehen -
       der überschüssige Inhalt wurde von #panelsViewport's overflow:hidden
       einfach unsichtbar abgeschnitten, unabhängig vom "Positivmodus"-
       Easter-Egg (der hat den Effekt nur sichtbarer gemacht, da er die Seite
       zusätzlich scroll-sperrt). Bewusst KEIN ResizeObserver (siehe
       Kommentar bei bkmpSyncPanelHeight() - Rückkopplungsrisiko), sondern
       derselbe einfache "direkt + einmal verzögert"-Aufruf wie bei goTo(). */
    if (typeof bkmpSyncPanelHeight === 'function') {
      bkmpSyncPanelHeight();
      setTimeout(bkmpSyncPanelHeight, 400);
    }
    }
    renderFinancialSections();

    /* Auszahlungsbeweis-Foto vergroessern (28.07.2026) - identisches Prinzip
       wie beim Donut-Chart-Easter-Egg direkt darunter: #investorGrid selbst
       wird bei jedem Re-Render nur per innerHTML neu befuellt, nie ersetzt -
       ein Delegations-Listener EINMAL hier (ausserhalb von
       renderFinancialSections()) statt bei jedem Render neu anzuhaengen,
       sonst sammeln sich bei jedem Live-Update weitere Listener an. */
    const investorGridEl = document.getElementById('investorGrid');
    const investorPayoutViewerOverlay = document.getElementById('investorPayoutViewerOverlay');
    if (investorGridEl && investorPayoutViewerOverlay) {
      investorGridEl.addEventListener('click', e => {
        const thumb = e.target.closest('.investor-payout-thumb');
        if (!thumb) return;
        document.getElementById('investorPayoutViewerImg').src = thumb.dataset.full || thumb.src;
        document.getElementById('investorPayoutViewerTitle').textContent = `📷 Auszahlungsbeweis: ${thumb.dataset.investorName || ''}`;
        investorPayoutViewerOverlay.classList.add('visible');
      });
      const closeInvestorPayoutViewer = () => investorPayoutViewerOverlay.classList.remove('visible');
      const investorPayoutViewerCloseBtn = document.getElementById('investorPayoutViewerCloseBtn');
      if (investorPayoutViewerCloseBtn) investorPayoutViewerCloseBtn.addEventListener('click', closeInvestorPayoutViewer);
      investorPayoutViewerOverlay.addEventListener('click', e => { if (e.target === investorPayoutViewerOverlay) closeInvestorPayoutViewer(); });
    }

    /* Auszahlungs-Beantragen-Prank (23.08.2026, Nutzeridee, Nachbesserung
       "erst nach 10 Sekunden ein Schliess-Button"): pro Investor im
       Admin-Panel scharf schaltbarer "Auszahlung beantragen"-Knopf - echt
       wirkendes Ja/Nein ueber das bereits bestehende bkmpConfirmDialog()
       (603), bei "Ja" ein kurzer "wird bearbeitet"-Zwischenschritt (baut
       Spannung auf statt sofort aufzufliegen), danach der Rickroll. Der
       Schliessen-Knopf bleibt die ersten 10 Sekunden nach dem Reveal
       versteckt UND alle drei Schliess-Wege (Knopf/Hintergrund-Klick/Escape)
       sind waehrend dieser Zeit gesperrt (`prankCloseAllowed`) - sonst
       waere "erst nach 10 Sekunden schliessbar" durch einen einzelnen
       Escape-Druck sofort wirkungslos. Gleiches Delegations-Prinzip wie der
       Auszahlungsbeweis-Viewer direkt darueber - #investorGrid wird nur per
       innerHTML neu befuellt, der Listener sitzt EINMAL hier aussen. */
    const investorPayoutPrankOverlay = document.getElementById('investorPayoutPrankOverlay');
    if (investorGridEl && investorPayoutPrankOverlay) {
      const prankProcessing = document.getElementById('investorPayoutPrankProcessing');
      const prankReveal = document.getElementById('investorPayoutPrankReveal');
      const prankIframe = document.getElementById('investorPayoutPrankIframe');
      const prankCloseBtn = document.getElementById('investorPayoutPrankCloseBtn');
      const prankCaption = document.getElementById('investorPayoutPrankCaption');
      let prankCaptionTimer = null;
      let prankRevealTimer = null;
      let prankCloseUnlockTimer = null;
      let prankCloseAllowed = false;
      let prankPreloaded = false;
      let prankPlayer = null;
      let prankPlayerReady = false;
      let prankPendingPlay = false;
      const PRANK_VIDEO_ID = 'dQw4w9WgXcQ';

      /* Fake-Sicherheitspruefung (06.09.2026, Nutzerauftrag "erweitern wir
         das bereits bestehende Feature") - läuft NACH dem Ja/Nein-Dialog
         und VOR dem obigen Rickroll-Reveal, als eigene, komplett getrennte
         Ueberlagerung (#investorSecurityCheckOverlay). Ruft am Ende
         AUSSCHLIESSLICH die bestehende triggerPrankReveal() (siehe unten,
         aus dem bisherigen Inline-setTimeout-Koerper von
         openInvestorPayoutPrank extrahiert, Verhalten unveraendert) auf -
         kein zweiter/neuer Rickroll, keine geänderte Video-ID/URL. */
      const investorSecurityCheckOverlay = document.getElementById('investorSecurityCheckOverlay');
      const investorSecurityStageEl = document.getElementById('investorSecurityStage');
      const investorSecurityStepLabelEl = document.getElementById('investorSecurityStepLabel');
      const investorSecurityProgressFillEl = document.getElementById('investorSecurityProgressFill');
      /* Hier laesst sich das Stufe-1-Bild jederzeit austauschen - einfach
         einen anderen Pfad unter assets/ eintragen. */
      const INVESTOR_SECURITY_STAGE1_IMAGE = 'assets/plushies/Opphil.png';
      /* 22.09.2026: WIP-Screenshot von ChronoYakshas Texturwunsch-Drache
         (Blockbench) - hier einfach austauschen, sobald sie ein neueres
         Bild hat. Bewusst in einem eigenen assets/dragons/wip/-Unterordner,
         nicht neben den echten, live genutzten Drachen-Arten-Assets, um
         eine spaetere Verwechslung mit einer tatsaechlichen Spielart
         auszuschliessen.
         WICHTIG (Live-Fund, Nutzer-Meldung "Immernoch das alte Bild" trotz
         per curl bestaetigtem, korrekt ausgeliefertem neuen Bild): der
         Server erlaubt Browsern, dieses Bild bis zu 24h ungeprueft aus dem
         eigenen Cache zu zeigen (Cache-Control: max-age=86400) - OHNE
         Versions-Kennung im Pfad bleibt ein Browser, der die Datei schon
         einmal geladen hatte, bei der alten Version haengen, obwohl der
         Server laengst die neue ausliefert. Bei JEDEM kuenftigen Bild-
         Tausch hier zwingend den ?v=-Wert hochzaehlen (gleiches Prinzip
         wie das etablierte Cache-Busting fuer CSS/JS in diesem Projekt). */
      // 01.10.2026: zwei neue WIP-Ansichten ersetzen das bisherige einzelne
      // Bild - Array statt einer einzelnen Konstante, Render-Stelle baut
      // daraus mehrere <img>-Tags (siehe renderSecStageYaksha()). Bei jedem
      // kuenftigen Bild-Tausch hier zwingend den ?v=-Wert JEDES Eintrags
      // hochzaehlen (gleiches Cache-Busting-Prinzip wie bei CSS/JS).
      const INVESTOR_SECURITY_YAKSHA_IMAGES = [
        'assets/dragons/wip/yaksha-texturwunsch-top.png?v=20261001-1',
        'assets/dragons/wip/yaksha-texturwunsch-head.png?v=20261001-1',
      ];
      let secActive = false; // Doppel-Start-Schutz (schnelles Mehrfach-Klicken) - bleibt bis unmittelbar vor dem eigentlichen Reveal true
      let secOnComplete = null;
      let secTimers = []; // saemtliche setTimeout/setInterval-IDs der aktuell laufenden Stufe(n) - IMMER vor jedem Stufenwechsel/Abschluss geleert
      /* Auszahlungs-Buerokratie (02.10.2026, js/easter-eggs/bkmp-payout-
         bureaucracy.js): solange die Engine laeuft, ist secEngineActive true.
         Die bestehenden Stufen-Renderer bleiben unveraendert - ihr eigener
         "naechste Stufe"-Aufruf (goToSecStage) meldet dann nur noch "fertig"
         an die Engine zurueck (secEngineLegacyDone), statt selbst weiter-
         zuschalten. Ohne Engine (Datei fehlt) laeuft alles exakt wie bisher. */
      let secEngineActive = false;
      let secEngineLegacyDone = null;
      /* Statusmeldungen der Abschluss-Stufe - aus renderSecStage7() hierher
         gezogen, damit die Engine dieselben Zeilen im neuen Finale
         wiederverwendet (eine Quelle statt zwei Kopien). */
      const INVESTOR_SECURITY_PROCESSING_MESSAGES = [
        'Bankverbindung wird überprüft…',
        'Investmenthistorie wird geladen…',
        'Dayman Chicken Nuggets Verbrennen.',
        'Meme-Schutz wird initialisiert…',
        'Lukas Hobby Horse Pferd heißt Charlie.',
        'Byte ist der wahre Präsident.',
        'Phil-Authentizität wird final geprüft…',
        'Errrooorr.. Joke lädt noch.',
        'Kontostand wird gezählt…',
        'Phil vergisst niemals Giveaway Auszahlungen..',
        'Serverhamster wird motiviert…',
        'Letzte Task Fehlgeschlagen..',
        'Sicherheitsstufe erhöht…',
        '64/65 Giveaway vergessen auszahlen.',
        'Auszahlungspaket wird freigegeben…',
        'Letzte Verbindung wird hergestellt…',
        'Videomodul wird geladen…'
      ];

      /* Nutzer-Meldung 23.08.2026 ("bis das Video laedt ist so ein 5
         Sekunden Ladezeit... kriegen wir das schon vorher geladen"): das
         iframe bekam seine src bisher erst GENAU beim Reveal (kalter Start -
         YouTube-Player-Bundle + Video-Puffer muessen dann live nachladen).
         Jetzt wird das Video schon beim Klick auf den Auszahlung-Knopf
         (also VOR dem Ja/Nein-Dialog, mit reichlich Vorlauf bis zum
         eigentlichen Reveal) OHNE Autoplay geladen (`autoplay=0` - der
         Player initialisiert/puffert bereits, spielt aber nicht los, sonst
         waere die Position beim echten Reveal schon vorgerueckt).

         NACHBESSERUNG (Nutzer-Screenshot "Jetzt startet es garnicht mehr
         direkt"): der erste Versuch schickte beim Reveal ein rohes, nicht
         ueber die offizielle API laufendes postMessage("playVideo") an das
         iframe - YouTubes eingebetteter Player verarbeitet solche rohen
         Kommandos nachweislich NICHT zuverlaessig, wenn kein vorheriger
         "onReady"-Handschlag stattgefunden hat (kein Fehler, das Kommando
         verpufft einfach lautlos - der Player zeigte danach nur noch den
         Standard-Thumbnail mit manuellem Play-Knopf). Fix: die offizielle
         YouTube-IFrame-Player-API (laedt einmalig youtube.com/iframe_api,
         NUR wenn tatsaechlich vorgeladen wird - kein Dauerlast fuer Besucher
         ohne aktiven Prank-Knopf) - new YT.Player(bestehendesIframe,...)
         uebernimmt das SCHON GELADENE iframe unveraendert (kein erneutes
         Laden), das onReady-Event bestaetigt zuverlaessig, wann .playVideo()
         tatsaechlich wirkt statt blind zu hoffen. */
      function preloadInvestorPayoutPrankVideo() {
        if (prankPreloaded) return;
        prankPreloaded = true;
        prankIframe.src = `https://www.youtube.com/embed/${PRANK_VIDEO_ID}?enablejsapi=1&autoplay=0&rel=0`;
        function createPlayer() {
          prankPlayer = new YT.Player(prankIframe, {
            events: {
              onReady: () => {
                prankPlayerReady = true;
                if (prankPendingPlay) { prankPlayer.playVideo(); prankPendingPlay = false; }
              }
            }
          });
        }
        if (window.YT && window.YT.Player) {
          createPlayer();
        } else {
          const previousCallback = window.onYouTubeIframeAPIReady;
          window.onYouTubeIframeAPIReady = function() {
            if (typeof previousCallback === 'function') previousCallback();
            createPlayer();
          };
          if (!document.getElementById('bkmpYoutubeIframeApiScript')) {
            const apiScript = document.createElement('script');
            apiScript.id = 'bkmpYoutubeIframeApiScript';
            apiScript.src = 'https://www.youtube.com/iframe_api';
            document.head.appendChild(apiScript);
          }
        }
      }

      function closeInvestorPayoutPrank() {
        if (!prankCloseAllowed) return;
        investorPayoutPrankOverlay.classList.remove('visible');
        document.body.classList.remove('modal-open');
        clearTimeout(prankRevealTimer);
        clearTimeout(prankCloseUnlockTimer);
        clearTimeout(prankCaptionTimer);
        if (prankCaption) { prankCaption.hidden = true; prankCaption.textContent = ''; }
        prankIframe.src = ''; // stoppt Ton/Wiedergabe sofort beim Schliessen
        prankPreloaded = false; // beim naechsten Mal wieder frisch vorladen
        prankPlayer = null;
        prankPlayerReady = false;
        prankPendingPlay = false;
      }
      /* Der projektweite ESC-Sweep (BKMP_OVERLAY_CLOSERS, weiter unten in
         dieser Datei) entfernt bei JEDEM .joke-overlay.visible ohne
         eingetragenen Closer einfach direkt die "visible"-Klasse - das
         wuerde die 10-Sekunden-Sperre komplett umgehen. Ueber window
         freigeben, damit der Sweep stattdessen durch diese (gegatete)
         Funktion geht, statt sie zu ignorieren. */
      window.bkmpCloseInvestorPayoutPrank = closeInvestorPayoutPrank;

      /* Aus dem urspruenglichen Inline-setTimeout-Koerper von
         openInvestorPayoutPrank extrahiert (Verhalten 1:1 unveraendert) -
         damit sowohl der normale Weg (nach den 7 Sicherheitsstufen) als
         auch ein Notfall-Fallback (falls das neue Overlay aus irgendeinem
         Grund fehlt, siehe openInvestorPayoutPrank unten) dieselbe,
         einzige Reveal-Logik nutzen - kein zweiter Rickroll-Codepfad. */
      function triggerPrankReveal() {
        prankCloseAllowed = false;
        prankCloseBtn.hidden = true;
        prankProcessing.hidden = true;
        prankReveal.hidden = false;
        document.body.classList.add('modal-open');
        investorPayoutPrankOverlay.classList.add('visible');
        if (prankPlayer && prankPlayerReady) {
          prankPlayer.playVideo(); // bereits geladen+bereit -> startet sofort, kein Neuladen
        } else if (prankPlayer) {
          prankPendingPlay = true; // Player existiert, onReady ist nur noch nicht durch - wird dort nachgeholt
        } else {
          // Sicherheitsnetz, falls das Vorladen aus irgendeinem Grund nie
          // griff (z.B. YouTube-IFrame-API blockiert/nicht erreichbar) -
          // dann eben doch der alte, etwas langsamere Kaltstart statt
          // gar kein Video.
          prankIframe.src = `https://www.youtube.com/embed/${PRANK_VIDEO_ID}?autoplay=1&rel=0`;
        }
        prankCloseUnlockTimer = setTimeout(() => {
          prankCloseAllowed = true;
          prankCloseBtn.hidden = false;
        }, 10000);
        /* 02.10.2026 (Auszahlungs-Buerokratie, Auftrag Abschnitt 57):
           trockene Nachbemerkung unter dem Video, rein textlich. */
        if (prankCaption) {
          prankCaption.hidden = true;
          prankCaption.textContent = '';
          clearTimeout(prankCaptionTimer);
          prankCaptionTimer = setTimeout(() => {
            prankCaption.hidden = false;
            prankCaption.textContent = 'Auszahlung erfolgreich.';
            prankCaptionTimer = setTimeout(() => {
              prankCaption.textContent = 'Auszahlung erfolgreich. Also theoretisch.';
            }, 1800);
          }, 6000);
        }
      }

      /* ====================================================================
         Fake-Sicherheitspruefung, 7 Stufen (06.09.2026) - siehe Datei-
         kopf-Kommentar oben bei investorSecurityCheckOverlay fuer die
         Architektur-Begruendung. Jede Stufe ist eine reine Render-Funktion
         (baut HTML + verdrahtet ihre eigenen, stufenlokalen Listener ueber
         Closures - keine globalen Stufen-spezifischen Variablen noetig).
         goToSecStage() raeumt VOR jedem Wechsel saemtliche Timer der
         vorherigen Stufe auf (clearSecTimers) - erfuellt Punkt 8 der
         Anforderung ("alle Timer beim Unmount sauber entfernen") ohne ein
         echtes Komponenten-Framework. ==================================== */

      function clearSecTimers() {
        secTimers.forEach(id => { clearTimeout(id); clearInterval(id); });
        secTimers = [];
      }

      function secSetProgress(stage) {
        investorSecurityStepLabelEl.textContent = `Schritt ${stage} von 8`;
        investorSecurityProgressFillEl.style.width = `${Math.round(((stage - 1) / 8) * 100)}%`;
      }

      /* Kurzes Fade+Slide beim Stufenwechsel (Anforderung "schoene kleine
         Uebergaenge") - blendet die aktuelle Stufe aus, tauscht danach den
         Inhalt aus und blendet wieder ein. */
      function secRenderTransition(html, setup) {
        // Im Engine-Betrieb passt "X/8" in den Ueberschriften der alten
        // Stufen nicht mehr zur dynamischen Gesamtzahl - nur die Zaehlung
        // entfernen, der Stufen-Inhalt bleibt unveraendert.
        if (secEngineActive) html = html.replace(/(<h3>[^<]*?)\s+\d+\/8(<\/h3>)/, '$1$2');
        investorSecurityStageEl.classList.add('is-transitioning');
        const t = setTimeout(() => {
          investorSecurityStageEl.innerHTML = html;
          investorSecurityStageEl.classList.remove('is-transitioning');
          if (typeof setup === 'function') setup();
        }, 170);
        secTimers.push(t);
      }

      /* ---- Stufe 1: Bild drehen ---- */
      function renderSecStage1() {
        const startRotations = [90, 180, 270];
        let rotation = startRotations[Math.floor(Math.random() * startRotations.length)];
        let aligned = false;
        const html = `
          <h3>Identitätsprüfung 1/8</h3>
          <p class="investor-security-lead">Bitte richte das Bild korrekt aus, um fortzufahren.</p>
          <div class="investor-security-rotate-frame">
            <img id="investorSecurityRotateImg" src="${INVESTOR_SECURITY_STAGE1_IMAGE}" alt="Identitätsbild" draggable="false">
          </div>
          <p class="investor-security-feedback" id="investorSecurityRotateFeedback" hidden></p>
          <div class="joke-buttons investor-security-rotate-controls">
            <button type="button" class="btn-nein" id="investorSecurityRotateLeft">↺ Links drehen</button>
            <button type="button" class="btn-nein" id="investorSecurityRotateRight">↻ Rechts drehen</button>
          </div>
          <div class="joke-buttons">
            <button type="button" class="btn-ja" id="investorSecurityRotateConfirm">Bestätigen</button>
          </div>
        `;
        secRenderTransition(html, () => {
          const img = document.getElementById('investorSecurityRotateImg');
          const feedback = document.getElementById('investorSecurityRotateFeedback');
          const leftBtn = document.getElementById('investorSecurityRotateLeft');
          const rightBtn = document.getElementById('investorSecurityRotateRight');
          const confirmBtn = document.getElementById('investorSecurityRotateConfirm');
          img.style.transform = `rotate(${rotation}deg)`;
          leftBtn.addEventListener('click', () => {
            if (aligned) return;
            rotation = (rotation - 90 + 360) % 360;
            img.style.transform = `rotate(${rotation}deg)`;
          });
          rightBtn.addEventListener('click', () => {
            if (aligned) return;
            rotation = (rotation + 90) % 360;
            img.style.transform = `rotate(${rotation}deg)`;
          });
          confirmBtn.addEventListener('click', () => {
            if (!aligned) {
              if (rotation !== 0) {
                feedback.hidden = false;
                feedback.className = 'investor-security-feedback is-error';
                feedback.textContent = 'Das Bild ist noch nicht korrekt ausgerichtet.';
                return;
              }
              aligned = true;
              feedback.hidden = false;
              feedback.className = 'investor-security-feedback is-success';
              feedback.textContent = 'Bild erfolgreich ausgerichtet. Identität teilweise bestätigt.';
              leftBtn.hidden = true;
              rightBtn.hidden = true;
              confirmBtn.textContent = 'Weiter';
              return;
            }
            goToSecStage(2);
          });
        });
      }

      /* ---- Stufe 2: Button gedrueckt halten ---- */
      function renderSecStage2() {
        const html = `
          <h3>Sicherheitsprüfung 2/8</h3>
          <p class="investor-security-lead">Halte den Button gedrückt, bis die Verifizierung abgeschlossen ist.</p>
          <div class="investor-security-progress2-track"><div class="investor-security-progress2-fill" id="investorSecurityHoldFill"></div></div>
          <p class="investor-security-progress2-pct" id="investorSecurityHoldPct">0%</p>
          <p class="investor-security-feedback" id="investorSecurityHoldFeedback" hidden></p>
          <button type="button" class="btn-ja investor-security-hold-btn" id="investorSecurityHoldBtn">Zur Verifizierung gedrückt halten</button>
        `;
        secRenderTransition(html, () => {
          const fill = document.getElementById('investorSecurityHoldFill');
          const pct = document.getElementById('investorSecurityHoldPct');
          const feedback = document.getElementById('investorSecurityHoldFeedback');
          const btn = document.getElementById('investorSecurityHoldBtn');
          let value = 0;
          let phase = 1; // 1 = 0 -> ~98 (dann Ruecksprung auf 71), 2 = 71 -> 100
          let paused = false; // waehrend der kurzen "Zusatz-Scan"-Pause
          let pointerDown = false;
          let completed = false;

          function setValue(v) {
            value = v;
            fill.style.width = `${value}%`;
            pct.textContent = `${Math.round(value)}%`;
          }

          function tick() {
            if (completed || paused || !pointerDown) return;
            if (phase === 1) {
              if (value < 98) setValue(Math.min(98, value + (98 - value) * 0.16 + 1.5));
              if (value >= 97.5) {
                setValue(98);
                paused = true;
                feedback.hidden = false;
                feedback.className = 'investor-security-feedback is-error';
                feedback.textContent = 'Ungewöhnliche Phil-Aura erkannt. Zusätzlicher Scan erforderlich.';
                const t = setTimeout(() => {
                  setValue(71);
                  phase = 2;
                  paused = false;
                  feedback.hidden = true;
                }, 1100);
                secTimers.push(t);
              }
            } else {
              if (value < 100) setValue(Math.min(100, value + (100 - value) * 0.18 + 1.8));
              if (value >= 99.5) {
                setValue(100);
                completed = true;
                feedback.hidden = false;
                feedback.className = 'investor-security-feedback is-success';
                feedback.textContent = 'Zweitscan erfolgreich.';
                btn.textContent = 'Weiter';
              }
            }
          }
          const intervalId = setInterval(tick, 90);
          secTimers.push(intervalId);

          function onDown(e) {
            e.preventDefault();
            if (completed) { goToSecStage(3); return; }
            pointerDown = true;
            try { btn.setPointerCapture(e.pointerId); } catch (err) { /* nicht jeder Browser unterstuetzt das - unkritisch */ }
          }
          function onUp() { pointerDown = false; }
          btn.addEventListener('pointerdown', onDown);
          ['pointerup', 'pointercancel', 'pointerleave'].forEach(evt => btn.addEventListener(evt, onUp));
        });
      }

      /* ---- Stufe 3: Custom Sicherheitsfrage ---- */
      function renderSecStage3() {
        const html = `
          <h3>Wissensprüfung 3/8</h3>
          <p class="investor-security-lead">Bitte beantworte die Sicherheitsfrage korrekt.</p>
          <p class="investor-security-question">Wer ist dir wichtiger? Dayman oder Lukas?</p>
          <div class="joke-buttons investor-security-answer-row">
            <button type="button" class="btn-ja investor-security-answer-btn" id="investorSecurityAnswerDayman">Dayman</button>
            <button type="button" class="btn-ja investor-security-answer-btn" id="investorSecurityAnswerLukas">Lukas</button>
          </div>
          <p class="investor-security-feedback" id="investorSecurityAnswerFeedback" hidden></p>
          <div class="joke-buttons" id="investorSecurityAnswerContinueWrap" hidden>
            <button type="button" class="btn-ja" id="investorSecurityAnswerContinue">Weiter</button>
          </div>
        `;
        secRenderTransition(html, () => {
          const daymanBtn = document.getElementById('investorSecurityAnswerDayman');
          const lukasBtn = document.getElementById('investorSecurityAnswerLukas');
          const feedback = document.getElementById('investorSecurityAnswerFeedback');
          const continueWrap = document.getElementById('investorSecurityAnswerContinueWrap');
          function answer(text) {
            daymanBtn.disabled = true;
            lukasBtn.disabled = true;
            feedback.hidden = false;
            feedback.className = 'investor-security-feedback is-success';
            feedback.textContent = text;
            const t = setTimeout(() => {
              feedback.textContent = `${text} Menschlichkeit weiterhin wahrscheinlich.`;
              continueWrap.hidden = false;
            }, 900);
            secTimers.push(t);
          }
          daymanBtn.addEventListener('click', () => answer('Antwort registriert. Lukas wird darüber informiert.'));
          lukasBtn.addEventListener('click', () => answer('Antwort registriert. Dayman wird darüber informiert.'));
          document.getElementById('investorSecurityAnswerContinue').addEventListener('click', () => goToSecStage(4));
        });
      }

      /* ---- Stufe 4: Vertrauens-Slider ---- */
      function renderSecStage4() {
        const startValue = 50;
        const html = `
          <h3>Vertrauensabgleich 4/8</h3>
          <p class="investor-security-lead">Wie sehr vertraust du Kora bei dieser Auszahlung?</p>
          <p class="investor-security-trust-value" id="investorSecurityTrustValue">Vertrauen: ${startValue}%</p>
          <input type="range" min="0" max="100" value="${startValue}" class="investor-security-slider" id="investorSecurityTrustSlider">
          <p class="investor-security-feedback" id="investorSecurityTrustFeedback" hidden></p>
          <div class="joke-buttons">
            <button type="button" class="btn-ja" id="investorSecurityTrustContinue">Weiter</button>
          </div>
        `;
        secRenderTransition(html, () => {
          const slider = document.getElementById('investorSecurityTrustSlider');
          const valueLabel = document.getElementById('investorSecurityTrustValue');
          const feedback = document.getElementById('investorSecurityTrustFeedback');
          const continueBtn = document.getElementById('investorSecurityTrustContinue');
          let locked = false;
          slider.addEventListener('input', () => { valueLabel.textContent = `Vertrauen: ${slider.value}%`; });
          continueBtn.addEventListener('click', () => {
            if (locked) return;
            if (Number(slider.value) < 100) {
              feedback.hidden = false;
              feedback.className = 'investor-security-feedback is-error';
              feedback.textContent = 'Zu wenig Vertrauen. Bitte erneut bewerten.';
              return;
            }
            locked = true;
            slider.disabled = true;
            feedback.hidden = false;
            feedback.className = 'investor-security-feedback is-error';
            feedback.textContent = 'Verdächtig hohe Zustimmung erkannt.';
            const t = setTimeout(() => {
              feedback.className = 'investor-security-feedback is-success';
              feedback.textContent = 'Trotzdem akzeptiert.';
              const t2 = setTimeout(() => goToSecStage(5), 900);
              secTimers.push(t2);
            }, 1000);
            secTimers.push(t);
          });
        });
      }

      /* ---- Stufe 5: Auszahlungsvoraussetzungen (Checkboxen) ---- */
      function renderSecStage5() {
        const items = [
          'Ich bin wirklich Phil',
          'Ich bin kein Bot',
          'Ich fordere mein Investment aus freiem Willen an',
          'Ich akzeptiere die psychischen Nebenwirkungen dieses Auszahlungsprozesses',
          'Ich erkenne Kora als absolut seriöse Auszahlungsinstanz an'
        ];
        const html = `
          <h3>Rechtliche Bestätigung 5/8</h3>
          <p class="investor-security-lead">Bitte bestätige alle Auszahlungsvoraussetzungen.</p>
          <div class="investor-security-checklist">
            ${items.map((label, i) => `
              <label class="investor-security-check-row">
                <input type="checkbox" class="investor-security-checkbox" data-idx="${i}">
                <span>${escapeHtml(label)}</span>
              </label>
            `).join('')}
          </div>
          <p class="investor-security-feedback" id="investorSecurityLegalFeedback" hidden></p>
          <div class="joke-buttons">
            <button type="button" class="btn-ja" id="investorSecurityLegalContinue" disabled>Bedingungen akzeptieren</button>
          </div>
        `;
        secRenderTransition(html, () => {
          const boxes = Array.from(investorSecurityStageEl.querySelectorAll('.investor-security-checkbox'));
          const continueBtn = document.getElementById('investorSecurityLegalContinue');
          const feedback = document.getElementById('investorSecurityLegalFeedback');
          function sync() { continueBtn.disabled = !boxes.every(b => b.checked); }
          boxes.forEach(b => b.addEventListener('change', sync));
          continueBtn.addEventListener('click', () => {
            if (continueBtn.disabled) return;
            continueBtn.disabled = true;
            feedback.hidden = false;
            feedback.className = 'investor-security-feedback is-success';
            feedback.textContent = 'Rechtliche Zustimmung erfolgreich dokumentiert.';
            const t = setTimeout(() => goToSecStage(6), 1000);
            secTimers.push(t);
          });
        });
      }

      /* ---- Stufe 6: Fake-Fingerabdruckscanner ---- */
      function renderSecStage6() {
        const html = `
          <h3>Biometrische Prüfung 6/8</h3>
          <p class="investor-security-lead">Lege deinen Finger auf den Scanner und halte still.</p>
          <button type="button" class="investor-security-fp-scanner" id="investorSecurityFpScanner" aria-label="Fingerabdruckscanner">
            <span class="investor-security-fp-ring" id="investorSecurityFpRing">
              <svg class="investor-security-fp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
                <path d="M12 3c4 0 7 2.5 7 6.5 0 2-.5 3.5-1 5"/>
                <path d="M12 3C8 3 5 5.5 5 9.5c0 4 1 7 3 9.5"/>
                <path d="M12 6.2c2.6 0 4.6 1.7 4.6 4.6 0 2.5-.6 4.2-1.4 5.8"/>
                <path d="M12 6.2c-2.6 0-4.6 1.7-4.6 4.6 0 3.4 1 5.7 2.6 7.6"/>
                <path d="M12 9.4c1.3 0 2.3.9 2.3 2.4 0 1.6-.3 2.9-.9 4"/>
                <path d="M12 9.4c-1.3 0-2.3.9-2.3 2.4 0 2.3.8 3.9 2 5.4"/>
                <path d="M9.5 20.5c1 .6 1.9 1 2.5 1"/>
              </svg>
              <span class="investor-security-fp-scanline" id="investorSecurityFpScanline" hidden></span>
            </span>
          </button>
          <p class="investor-security-fp-pct" id="investorSecurityFpPct">0%</p>
          <p class="investor-security-feedback" id="investorSecurityFpFeedback" hidden></p>
          <div class="joke-buttons" id="investorSecurityFpActionWrap" hidden>
            <button type="button" class="btn-ja" id="investorSecurityFpAction">Erneut scannen</button>
          </div>
        `;
        secRenderTransition(html, () => {
          const scanner = document.getElementById('investorSecurityFpScanner');
          const ring = document.getElementById('investorSecurityFpRing');
          const scanline = document.getElementById('investorSecurityFpScanline');
          const pctEl = document.getElementById('investorSecurityFpPct');
          const feedback = document.getElementById('investorSecurityFpFeedback');
          const actionWrap = document.getElementById('investorSecurityFpActionWrap');
          const actionBtn = document.getElementById('investorSecurityFpAction');

          const ATTEMPTS = [
            { steps: [13, 39, 67, 91], success: false },
            { steps: [22, 58, 81, 100], success: true }
          ];
          let attemptIndex = 0;
          let stepIndex = 0;
          let pointerDown = false;
          let busy = false; // waehrend der Erfolg-/Fehlschlag-Meldungen ablaufen

          function setPct(v) {
            pctEl.textContent = `${v}%`;
            ring.style.setProperty('--fp-pct', v);
          }
          setPct(0);

          function stepTick() {
            if (busy || !pointerDown) return;
            const attempt = ATTEMPTS[attemptIndex];
            if (stepIndex >= attempt.steps.length) return;
            setPct(attempt.steps[stepIndex]);
            stepIndex++;
            if (stepIndex >= attempt.steps.length) {
              busy = true;
              scanline.hidden = true;
              if (attempt.success) {
                const t = setTimeout(() => {
                  feedback.hidden = false;
                  feedback.className = 'investor-security-feedback is-success';
                  feedback.textContent = 'Biometrische Signatur erfolgreich erkannt.';
                  actionBtn.textContent = 'Weiter zur Endprüfung';
                  actionWrap.hidden = false;
                }, 500);
                secTimers.push(t);
              } else {
                const t1 = setTimeout(() => {
                  feedback.hidden = false;
                  feedback.className = 'investor-security-feedback is-error';
                  feedback.textContent = 'Scan fehlgeschlagen.';
                  const t2 = setTimeout(() => {
                    feedback.textContent = 'Finger zu philartig.';
                    actionBtn.textContent = 'Erneut scannen';
                    actionWrap.hidden = false;
                  }, 700);
                  secTimers.push(t2);
                }, 500);
                secTimers.push(t1);
              }
            }
          }
          const intervalId = setInterval(stepTick, 420);
          secTimers.push(intervalId);

          function onDown(e) {
            e.preventDefault();
            if (busy) return;
            pointerDown = true;
            scanline.hidden = false;
            try { scanner.setPointerCapture(e.pointerId); } catch (err) { /* unkritisch */ }
          }
          function onUp() { pointerDown = false; scanline.hidden = true; }
          scanner.addEventListener('pointerdown', onDown);
          ['pointerup', 'pointercancel', 'pointerleave'].forEach(evt => scanner.addEventListener(evt, onUp));

          actionBtn.addEventListener('click', () => {
            if (attemptIndex === 0) {
              attemptIndex = 1;
              stepIndex = 0;
              busy = false;
              setPct(0);
              feedback.hidden = true;
              actionWrap.hidden = true;
            } else {
              goToSecStage(7);
            }
          });
        });
      }

      /* ---- Stufe 7 (22.09.2026, Nutzerwunsch "eine weitere Frage
         hinzufuegen", zuletzt von Position 4/8 -> 7/8 -> 6/8 -> 7/8
         verschoben, direkt nach der Fingerabdruck-Stufe):
         ChronoYaksha-Texturwunsch-Frage ---- Beide Antwort-Knoepfe sagen
         bewusst dasselbe ("Ja") - identischer Witz wie Stufe 3 (Dayman/
         Lukas): egal was man klickt, die "richtige" Antwort ist ohnehin
         vorgegeben. Bild-Assets: siehe INVESTOR_SECURITY_YAKSHA_IMAGES
         weiter oben - dort einfach austauschen/ergaenzen, sobald Yaksha
         neuere WIP-Bilder hat. */
      function renderSecStageYaksha() {
        const html = `
          <h3>Zustimmungsprüfung 7/8</h3>
          <p class="investor-security-lead">Bitte beantworte die Sicherheitsfrage korrekt.</p>
          <p class="investor-security-question">Darf deine Creatorin ChronoYaksha ihren selbst designten Texturwunsch-Drachen einlösen, mit deiner Erlaubnis?</p>
          <div class="joke-buttons investor-security-answer-row">
            <button type="button" class="btn-ja investor-security-answer-btn" id="investorSecurityYakshaYes1">Ja</button>
            <button type="button" class="btn-ja investor-security-answer-btn" id="investorSecurityYakshaYes2">Ja</button>
          </div>
          <p class="investor-security-feedback" id="investorSecurityYakshaFeedback" hidden></p>
          <details class="investor-security-spoiler" id="investorSecurityYakshaSpoiler" hidden>
            <summary>🔍 Spoiler: Yakshas Arbeit bereits ansehen</summary>
            <div class="investor-security-spoiler-gallery">
              ${INVESTOR_SECURITY_YAKSHA_IMAGES.map(src => `<img class="investor-security-spoiler-img" src="${src}" alt="Yakshas Texturwunsch-Drache (Work in Progress)">`).join('')}
            </div>
          </details>
          <div class="joke-buttons" id="investorSecurityYakshaContinueWrap" hidden>
            <button type="button" class="btn-ja" id="investorSecurityYakshaContinue">Weiter</button>
          </div>
        `;
        secRenderTransition(html, () => {
          const yes1 = document.getElementById('investorSecurityYakshaYes1');
          const yes2 = document.getElementById('investorSecurityYakshaYes2');
          const feedback = document.getElementById('investorSecurityYakshaFeedback');
          const spoiler = document.getElementById('investorSecurityYakshaSpoiler');
          const continueWrap = document.getElementById('investorSecurityYakshaContinueWrap');
          function answer() {
            yes1.disabled = true;
            yes2.disabled = true;
            feedback.hidden = false;
            feedback.className = 'investor-security-feedback is-success';
            feedback.textContent = 'Erlaubnis erteilt. Yaksha wird informiert.';
            spoiler.hidden = false;
            const t = setTimeout(() => { continueWrap.hidden = false; }, 900);
            secTimers.push(t);
          }
          yes1.addEventListener('click', answer);
          yes2.addEventListener('click', answer);
          document.getElementById('investorSecurityYakshaContinue').addEventListener('click', () => goToSecStage(8));
        });
      }

      /* ---- Stufe 8 (Funktionsname weiterhin "Stage7" aus der Zeit vor der
         Yaksha-Frage - nur die Aufruf-Position in SEC_STAGE_RENDERERS
         wurde verschoben): Fake Auszahlung wird bearbeitet -> bestehender
         Rickroll ---- */
      function renderSecStage7() {
        /* 10.09.2026 (Nutzerwunsch, Nachbesserung) - zusaetzliche Meme-Zeilen
           zwischen die urspruenglich "seriösen" Statusmeldungen gemischt.
           Bewusst NICHT alle ans Ende gehaengt, sondern verteilt - haelt
           den vom Auftrag gewuenschten Rhythmus (erst offiziell wirkend,
           danach zunehmend absurd) aufrecht, waehrend "Auszahlungspaket
           wird freigegeben…"/"Letzte Verbindung wird hergestellt…"/
           "Videomodul wird geladen…" bewusst als letzte drei Zeilen
           stehen bleiben - genau die ruhigere Landung kurz vor dem
           Rickroll-Uebergang, die der urspruengliche Auftrag fuer Stufe 7
           wollte. */
        const messages = INVESTOR_SECURITY_PROCESSING_MESSAGES;
        const html = `
          <h3>Auszahlung wird vorbereitet 8/8</h3>
          <div class="investor-payout-prank-spinner" aria-hidden="true"></div>
          <p class="investor-security-stage7-headline">Bitte warten. Auszahlung wird bearbeitet…</p>
          <div class="investor-security-stage7-track"><div class="investor-security-stage7-fill" id="investorSecurityStage7Fill"></div></div>
          <ul class="investor-security-stage7-log" id="investorSecurityStage7Log"></ul>
        `;
        secRenderTransition(html, () => {
          const fill = document.getElementById('investorSecurityStage7Fill');
          const log = document.getElementById('investorSecurityStage7Log');
          let i = 0;
          function playNext() {
            if (i >= messages.length) {
              const t = setTimeout(() => finishInvestorSecurityCheck(), 500);
              secTimers.push(t);
              return;
            }
            const prevCurrent = log.querySelector('.is-current');
            if (prevCurrent) { prevCurrent.classList.remove('is-current'); prevCurrent.classList.add('is-done'); }
            const li = document.createElement('li');
            li.className = 'is-current';
            li.textContent = messages[i];
            log.appendChild(li);
            log.scrollTop = log.scrollHeight;
            i++;
            fill.style.width = `${Math.round((i / messages.length) * 100)}%`;
            const delay = i >= messages.length ? 480 : 560 + Math.random() * 260;
            const t = setTimeout(playNext, delay);
            secTimers.push(t);
          }
          const startTimer = setTimeout(playNext, 300);
          secTimers.push(startTimer);
        });
      }

      const SEC_STAGE_RENDERERS = {
        1: renderSecStage1, 2: renderSecStage2, 3: renderSecStage3, 4: renderSecStage4,
        5: renderSecStage5, 6: renderSecStage6, 7: renderSecStageYaksha, 8: renderSecStage7
      };

      function goToSecStage(stage) {
        if (secEngineActive) {
          // Alte Stufe meldet "fertig" -> Engine entscheidet, was als
          // Naechstes kommt (siehe Kommentar bei secEngineActive).
          const done = secEngineLegacyDone;
          secEngineLegacyDone = null;
          if (typeof done === 'function') done();
          return;
        }
        clearSecTimers();
        secSetProgress(stage);
        const renderer = SEC_STAGE_RENDERERS[stage];
        if (renderer) renderer();
      }

      /* Startet die 7-stufige Pruefung - Doppel-Start-Schutz (Punkt 10 der
         Anforderung) über secActive, bleibt bis UNMITTELBAR vor dem
         eigentlichen Reveal-Aufruf true (nicht schon beim Schliessen dieses
         Overlays), damit ein sehr schnelles zweites Klicken genau in der
         kurzen Ausblend-Pause danach ebenfalls sicher ignoriert wird. */
      function startInvestorSecurityCheck(name, amountLabel, onComplete) {
        if (secActive) return;
        secActive = true;
        secOnComplete = onComplete;
        document.body.classList.add('modal-open');
        investorSecurityCheckOverlay.classList.add('visible');
        const engine = window.BkmpPayoutBureaucracy;
        if (engine && typeof engine.start === 'function') {
          secEngineActive = true;
          secEngineLegacyDone = null;
          const legacyRenderers = {
            rotate: renderSecStage1, hold: renderSecStage2, daymanLukas: renderSecStage3,
            trust: renderSecStage4, legal: renderSecStage5, fingerprint: renderSecStage6
          };
          try {
            engine.start({
              investorName: name,
              amountLabel,
              overlayEl: investorSecurityCheckOverlay,
              cardEl: investorSecurityCheckOverlay.querySelector('.investor-security-card'),
              headerEl: investorSecurityCheckOverlay.querySelector('.investor-security-header'),
              eyebrowEl: investorSecurityCheckOverlay.querySelector('.investor-security-eyebrow'),
              stageEl: investorSecurityStageEl,
              stepLabelEl: investorSecurityStepLabelEl,
              progressFillEl: investorSecurityProgressFillEl,
              render: secRenderTransition,
              addTimer: id => secTimers.push(id),
              clearTimers: clearSecTimers,
              runLegacy: (key, onDone) => {
                const renderer = legacyRenderers[key];
                if (!renderer) { onDone(); return; }
                secEngineLegacyDone = onDone;
                renderer();
              },
              yakshaImages: INVESTOR_SECURITY_YAKSHA_IMAGES,
              processingMessages: INVESTOR_SECURITY_PROCESSING_MESSAGES,
              // Einziger Ausgang zum Rickroll - unveraenderte bestehende Logik.
              finish: () => {
                secEngineActive = false;
                secEngineLegacyDone = null;
                finishInvestorSecurityCheck();
              },
              // Echte Pause (Anti-Frust), Stand bleibt in der Engine gespeichert.
              pause: () => {
                secEngineActive = false;
                secEngineLegacyDone = null;
                clearSecTimers();
                investorSecurityCheckOverlay.classList.remove('visible');
                document.body.classList.remove('modal-open');
                secOnComplete = null;
                secActive = false;
              }
            });
            return;
          } catch (e) {
            console.error('Auszahlungs-Buerokratie konnte nicht starten - Rueckfall auf die 8 Stufen.', e);
            secEngineActive = false;
            secEngineLegacyDone = null;
          }
        }
        goToSecStage(1);
      }

      function finishInvestorSecurityCheck() {
        clearSecTimers();
        investorSecurityCheckOverlay.classList.remove('visible');
        document.body.classList.remove('modal-open');
        const onComplete = secOnComplete;
        secOnComplete = null;
        // Kurze Pause auf dunklem Grund fuer einen sauberen Uebergang zum
        // bestehenden Rickroll-Overlay, das direkt danach selbst wieder
        // "modal-open" setzt - bewusst NICHT in secTimers verfolgt (die
        // Liste ist gerade geleert worden), aber unkritisch kurzlebig.
        setTimeout(() => {
          secActive = false;
          if (typeof onComplete === 'function') onComplete();
        }, 220);
      }

      async function openInvestorPayoutPrank(name, amountLabel) {
        preloadInvestorPayoutPrankVideo(); // startet sofort, laeuft waehrend der Ja/Nein-Entscheidung im Hintergrund weiter
        const ok = await bkmpConfirmDialog(
          'Auszahlung beantragen',
          `Möchtest du deine komplette Summe (${amountLabel}) jetzt vollständig auszahlen lassen?`,
          'Ja, auszahlen',
          'Abbrechen'
        );
        if (!ok) return;
        if (investorSecurityCheckOverlay) {
          startInvestorSecurityCheck(name, amountLabel, triggerPrankReveal);
        } else {
          // Notfall-Fallback, falls das neue Overlay aus irgendeinem Grund
          // fehlt (z.B. noch nicht ausgeliefertes HTML) - direkt der alte,
          // unveraenderte Rickroll, damit der Knopf nie komplett ins Leere
          // laeuft.
          triggerPrankReveal();
        }
      }

      investorGridEl.addEventListener('click', e => {
        const btn = e.target.closest('.investor-payout-request-btn');
        if (!btn) return;
        openInvestorPayoutPrank(btn.dataset.investorName || '', btn.dataset.payoutAmount || '');
      });
      if (prankCloseBtn) prankCloseBtn.addEventListener('click', closeInvestorPayoutPrank);
      investorPayoutPrankOverlay.addEventListener('click', e => { if (e.target === investorPayoutPrankOverlay) closeInvestorPayoutPrank(); });
      // ESC laeuft ausschliesslich ueber den projektweiten Sweep (siehe
      // BKMP_OVERLAY_CLOSERS.investorPayoutPrankOverlay) - kein eigener,
      // zweiter Escape-Listener hier, sonst zwei konkurrierende Wege.
    }

    /* Easter Egg: Donut-Chart oft klicken -> dreht sich immer schneller, Farben
       mischen sich zu Regenbogen, am Ende Feuerwerk + Erfolg.
       FEHLER-FIX (Perf-Audit 15.07.): diese Verkabelung lag vorher INNERHALB
       von renderFinancialSections() - #chartArea selbst wird bei jedem
       Re-Render nur mit neuem innerHTML befuellt, nie neu erstellt, also
       sammelten sich bei jedem Live-Update (Realtime-Aenderung an
       incomes/expenses/investors, siehe oben, oder der 10-Minuten-Poll)
       weitere mousedown/click-Listener auf demselben Knoten an - ein Klick
       loeste dadurch mehrere unabhaengige Zaehler gleichzeitig aus (Donut
       drehte sich zu weit, Feuerwerk/Sound mehrfach). Jetzt einmalig hier,
       ausserhalb der Render-Funktion, verkabelt. */
    const chartArea = document.getElementById('chartArea');
    const BKMP_DONUT_MAX_CLICKS = 18;
    let bkmpDonutClickCount = 0;
    let bkmpDonutSpinDeg = 0;
    let bkmpDonutClickResetTimer = null;

    function bkmpPlayFireworkChime() {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.frequency.value = freq;
          osc.type = 'triangle';
          gain.gain.setValueAtTime(0.22, ctx.currentTime + i * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.5);
          osc.connect(gain).connect(ctx.destination);
          osc.start(ctx.currentTime + i * 0.08);
          osc.stop(ctx.currentTime + i * 0.08 + 0.55);
        });
        setTimeout(() => ctx.close(), 900);
      } catch (e) {}
    }

    function bkmpSpawnFirework(centerX, centerY) {
      const overlay = document.createElement('div');
      overlay.className = 'bkmp-firework';
      overlay.style.left = centerX + 'px';
      overlay.style.top = centerY + 'px';
      const colors = ['#ff5e5e', '#ffd166', '#4ade80', '#38bdf8', '#a78bfa', '#f472b6'];
      overlay.innerHTML = Array.from({ length: 30 }, (_, i) => {
        const angle = Math.round((i / 30) * 360 + Math.random() * 8);
        const distance = Math.round(80 + Math.random() * 80);
        const color = colors[i % colors.length];
        return `<span style="--angle:${angle}deg; --distance:${distance}px; background:${color};"></span>`;
      }).join('');
      document.body.appendChild(overlay);
      setTimeout(() => overlay.remove(), 1400);
    }

    function bkmpResetDonutSpin(donut) {
      bkmpDonutClickCount = 0;
      bkmpDonutSpinDeg = 0;
      donut.classList.remove('bkmp-donut-mixing');
      donut.style.setProperty('--bkmp-rainbow-mix', '0');
      donut.style.transition = 'transform 0.7s ease-out';
      donut.style.transform = 'rotate(0deg)';
    }

    function triggerBkmpRainbowDonut(donut) {
      const rect = donut.getBoundingClientRect();
      bkmpSpawnFirework(rect.left + rect.width / 2, rect.top + rect.height / 2);
      bkmpPlayFireworkChime();
      donut.classList.add('bkmp-donut-firework');
      setTimeout(() => donut.classList.remove('bkmp-donut-firework'), 700);
      if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('rainbow');
      bkmpResetDonutSpin(donut);
    }

    if (chartArea) {
      chartArea.addEventListener('mousedown', e => {
        if (e.target.closest('.donut')) e.preventDefault();
      });
      chartArea.addEventListener('click', e => {
        const donut = e.target.closest('.donut');
        if (!donut) return;
        bkmpDonutClickCount++;
        clearTimeout(bkmpDonutClickResetTimer);
        bkmpDonutClickResetTimer = setTimeout(() => bkmpResetDonutSpin(donut), 2200);

        if (bkmpDonutClickCount >= BKMP_DONUT_MAX_CLICKS) {
          triggerBkmpRainbowDonut(donut);
          return;
        }

        const spinAmount = 55 + bkmpDonutClickCount * 35;
        bkmpDonutSpinDeg += spinAmount;
        const duration = Math.max(0.12, 1.1 - bkmpDonutClickCount * 0.055);
        donut.classList.add('bkmp-donut-mixing');
        donut.style.setProperty('--bkmp-rainbow-mix', Math.min(1, bkmpDonutClickCount / BKMP_DONUT_MAX_CLICKS).toFixed(2));
        donut.style.transition = `transform ${duration}s cubic-bezier(0.22, 0.7, 0.3, 1)`;
        donut.style.transform = `rotate(${bkmpDonutSpinDeg}deg)`;
      });
    }

    let streamerLiveCache = { checkedAt: 0, live: {} };
    let liveToastTimer = null;
    let liveToastHideTimer = null;
    let liveToastIndex = 0;

    function getTwitchUsername(url) {
      const raw = String(url || '').trim();
      if (!raw) return '';
      try {
        const parsed = new URL(raw.startsWith('http') ? raw : 'https://' + raw);
        if (!parsed.hostname.includes('twitch.tv')) return '';
        return (parsed.pathname.split('/').filter(Boolean)[0] || '').toLowerCase();
      } catch (e) {
        return raw.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/').filter(Boolean).pop()?.toLowerCase() || '';
      }
    }

    function applyStreamerLiveState(liveMap) {
      document.querySelectorAll('[data-twitch-user]').forEach(item => {
        const user = item.dataset.twitchUser;
        const live = Boolean(liveMap && liveMap[user]);
        item.classList.toggle('is-live', live);
        const label = item.querySelector('.streamer-live-label');
        if (label) label.textContent = live ? 'Live' : 'Offline';
        item.title = live ? `${item.textContent.trim()} ist gerade live` : `${item.textContent.trim()} ist gerade offline`;
      });
      updateLiveToastCycle(liveMap);
    }

    function hideLiveToast() {
      const toast = document.getElementById('liveToast');
      if (!toast) return;
      toast.classList.remove('visible');
      toast.setAttribute('aria-hidden', 'true');
    }

    function showLiveToast(streamer) {
      const toast = document.getElementById('liveToast');
      if (!toast || !streamer) return;
      const url = String(streamer.url || '').startsWith('http') ? streamer.url : 'https://' + streamer.url;
      toast.innerHTML = `
        <span class="live-toast-kicker"><span></span> Gerade live auf Twitch</span>
        <strong>${escapeHtml(streamer.name)}</strong>
        <a href="${url}" target="_blank" rel="noopener" data-streamer-id="${escapeHtml(streamer.id)}">Stream öffnen</a>
      `;
      toast.classList.add('visible');
      toast.setAttribute('aria-hidden', 'false');
      clearTimeout(liveToastHideTimer);
      liveToastHideTimer = setTimeout(hideLiveToast, 9000);
    }

    function updateLiveToastCycle(liveMap) {
      const streamers = Array.isArray(data.streamers) ? data.streamers.filter(item => liveMap && liveMap[getTwitchUsername(item.url)]) : [];
      clearInterval(liveToastTimer);
      clearTimeout(liveToastHideTimer);
      if (!streamers.length || document.hidden) {
        hideLiveToast();
        return;
      }
      liveToastIndex = liveToastIndex % streamers.length;
      showLiveToast(streamers[liveToastIndex]);
      liveToastIndex = (liveToastIndex + 1) % streamers.length;
      liveToastTimer = setInterval(() => {
        if (document.hidden) {
          hideLiveToast();
          return;
        }
        showLiveToast(streamers[liveToastIndex]);
        liveToastIndex = (liveToastIndex + 1) % streamers.length;
      }, 60000);
    }

    function refreshStreamerLiveStatus(streamers) {
      const users = [...new Set(streamers.map(item => getTwitchUsername(item.url)).filter(Boolean))];
      if (!users.length) return;
      const now = Date.now();
      if (now - streamerLiveCache.checkedAt < 60000) {
        applyStreamerLiveState(streamerLiveCache.live);
        return;
      }
      const run = () => {
        fetch('/api/twitch-live?users=' + encodeURIComponent(users.join(',')), { cache: 'no-store' })
          .then(response => response.ok ? response.json() : null)
          .then(payload => {
            if (!payload || !payload.live) return;
            streamerLiveCache = { checkedAt: Date.now(), live: payload.live };
            applyStreamerLiveState(payload.live);
          })
          .catch(() => {
            applyStreamerLiveState(streamerLiveCache.live);
          });
      };
      if ('requestIdleCallback' in window) {
        requestIdleCallback(run, { timeout: 2200 });
      } else {
        setTimeout(run, 900);
      }
    }

    function renderStreamers() {
      const marquee = document.getElementById('streamerMarquee');
      const track = document.getElementById('streamerMarqueeTrack');
      if (!marquee || !track) return;
      const streamers = Array.isArray(data.streamers) ? data.streamers.filter(item => item.name && item.url) : [];
      const signature = JSON.stringify(streamers.map(item => [item.id, item.name, item.url, item.color || 'purple', item.countsForAchievement !== false]));
      if (streamers.length === 0) {
        const strip = document.getElementById('streamerStrip');
        if (strip) strip.style.display = 'none';
        track.innerHTML = '';
        track.dataset.signature = '';
        return;
      }
      const strip = document.getElementById('streamerStrip');
      if (strip) strip.style.display = 'flex';
      if (track.dataset.signature === signature) {
        refreshStreamerLiveStatus(streamers);
        return;
      }
      const itemsHtml = streamers.map(item => {
        const url = String(item.url || '').startsWith('http') ? item.url : 'https://' + item.url;
        const twitchUser = getTwitchUsername(url);
        return `<a class="streamer-pill streamer-${item.color || 'purple'}" href="${url}" target="_blank" rel="noopener" data-twitch-user="${escapeHtml(twitchUser)}" data-streamer-id="${escapeHtml(item.id)}"><span class="streamer-live-dot" aria-hidden="true"></span><span class="streamer-name">${escapeHtml(item.name)}</span><span class="streamer-live-label">Offline</span></a>`;
      }).join('');
      const repeatCount = Math.max(2, Math.ceil(18 / streamers.length));
      const loopHtml = Array(repeatCount).fill(itemsHtml).join('');
      track.dataset.signature = signature;
      track.innerHTML = `<div class="streamer-marquee-group">${loopHtml}</div><div class="streamer-marquee-group" aria-hidden="true">${loopHtml}</div>`;
      refreshStreamerLiveStatus(streamers);
      // bkmpAchievementSystemReady ist erst true, NACHDEM BKMP_ACHIEVEMENTS/
      // BKMP_TITLES weiter unten im Skript initialisiert wurden. Der ALLERERSTE
      // renderStreamers()-Aufruf passiert schon vorher (beim initialen Laden) -
      // ohne diese Absicherung wuerde der Rebuild-Versuch dort abstuerzen
      // (Zugriff auf "let"-Variablen vor ihrer Deklaration).
      if (bkmpAchievementSystemReady) {
        BKMP_ACHIEVEMENTS = bkmpBuildAchievementsList();
        BKMP_TITLES = bkmpBuildTitlesList();
        renderAchievementBadge();
      }
    }
    document.addEventListener('click', e => {
      const streamerLink = e.target.closest('[data-streamer-id]');
      if (!streamerLink) return;
      // Zaehlt nur, wenn der Creator zum Klick-Zeitpunkt WIRKLICH live war.
      // Die Twitch-Leisten-Pille bekommt die Klasse "is-live" nur bei
      // echtem Live-Status (siehe applyStreamerLiveState); der Link im
      // "Gerade live"-Popup unten existiert sowieso nur, waehrend jemand
      // live ist.
      const isLive = streamerLink.classList.contains('is-live') || Boolean(streamerLink.closest('#liveToast'));
      if (isLive) bkmpMarkStreamerClicked(streamerLink.dataset.streamerId);
    });
    renderStreamers();

    function renderAboutBlocks() {
      const aboutPage = document.getElementById('aboutPage');
      if (!aboutPage) return;
      const blocks = Array.isArray(data.aboutBlocks)
        ? [...data.aboutBlocks].sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0))
        : [];
      if (blocks.length === 0) {
        aboutPage.innerHTML = '<p class="empty-hint">Hier entsteht bald mehr &uuml;ber BKMP.</p>';
        return;
      }
      aboutPage.innerHTML = blocks.map(block => {
        const title = block.title ? `<h3>${escapeHtml(block.title)}</h3>` : '';
        const text = block.content ? `<p>${escapeHtml(block.content).replace(/\n/g, '<br>')}</p>` : '';
        const image = block.image ? `<img data-bkmp-img src="${escapeHtml(block.image)}" alt="${escapeHtml(block.title || 'BKMP Bild')}" loading="lazy" decoding="async">` : '';
        const widthCls = block.width === 'half' ? ' about-block-half' : '';
        if (block.type === 'heading') return `<section class="about-block about-heading${widthCls}">${title}${text}</section>`;
        if (block.type === 'image') return `<section class="about-block about-image${widthCls}">${image}${title}</section>`;
        if (block.type === 'image_text') return `<section class="about-block about-split${widthCls}">${image}<div>${title}${text}</div></section>`;
        if (block.type === 'team') return `<section class="about-block about-team-card${widthCls}">${image}<div>${title}${text}</div></section>`;
        if (block.type === 'gallery') {
          const images = (block.images && block.images.length ? block.images : (block.image ? [block.image] : []));
          return `<section class="about-block about-gallery${widthCls}">${title}<div>${images.map(src => `<img data-bkmp-img src="${escapeHtml(src)}" alt="" loading="lazy" decoding="async">`).join('')}</div>${text}</section>`;
        }
        return `<section class="about-block about-text${widthCls}">${title}${text}</section>`;
      }).join('');
      if (window.bkmpEnhanceImages) window.bkmpEnhanceImages(aboutPage);
    }
    renderAboutBlocks();

    /* PartnerShops (30.08.2026, visuelles Redesign - siehe CLAUDE.md fuer
       die vollstaendige Auftragsdoku). Datenquelle/Kategorien-Logik/Karten-
       Feldnutzung sind UNVERAENDERT dieselbe Businesslogik wie vorher - nur
       Hero-Statistik, Suche, Empty-State und das neue "Shop im Spotlight"
       kamen dazu. */
    const partnerFilter = document.getElementById('partnerFilter');
    const partnerGrid = document.getElementById('partnerGrid');
    const partnerHeroStatsEl = document.getElementById('partnerHeroStats');
    const partnerEmptyStateEl = document.getElementById('partnerEmptyState');
    const partnerSearchInput = document.getElementById('partnerSearch');
    /* Zeigt jetzt auf den GLOBALEN Spotlight im /sw-bk-Bannerkopf (lebt
       einmalig in index.html ausserhalb von .panels-viewport, siehe dortiger
       Kommentar) statt eines Seiten-lokalen Elements - dieselbe eine
       Rotation ist dadurch auf JEDEM Tab sichtbar, ohne dass beim
       Tab-Wechsel ein zweiter Timer entsteht (30.08.2026, Nutzerwunsch
       "Spotlight global statt nur auf PartnerShops"). */
    const partnerSpotlightEl = document.getElementById('globalPartnerSpotlight');
    let activePartnerCategory = 'Alle';
    let partnerSearchQuery = '';

    function bkmpPartnerShopHref(shop) {
      return shop.link ? (String(shop.link).startsWith('http') ? shop.link : 'https://' + shop.link) : '';
    }
    /* Suche (Auftrag Abschnitt 5) - rein clientseitig ueber die bereits im
       Frontend vorhandenen Felder, keine neue Datenbankfunktion. */
    function bkmpPartnerShopMatchesSearch(shop, query) {
      if (!query) return true;
      // Abschnitt 29: durchsucht zusaetzlich die strukturierten CB/Warp-
      // Standorte, falls bereits vom Admin gepflegt (Array leer, solange
      // nur der Legacy-location-Text existiert - haengt sich einfach
      // nichts an den Haystack).
      const locationTokens = Array.isArray(shop.locations) ? shop.locations.map(l => `${l.citybuild} ${l.shopWarp}`) : [];
      const haystack = [shop.name, shop.location, shop.category, shop.contact, shop.description, ...locationTokens]
        .filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(query);
    }

    /* ---------------- Shop im Spotlight (jetzt GLOBAL, 30.08.2026 Nachbesserung) ----------------
       Ursprünglich (erste Fassung desselben Tages) eine grosse Karte in der
       PartnerShops-Hero - auf Nutzerwunsch stattdessen in den globalen
       /sw-bk-Bannerkopf verschoben (index.html, `#globalPartnerSpotlight`,
       lebt AUSSERHALB von .panels-viewport, also auf JEDEM Tab sichtbar).
       Die Rotationslogik selbst ist UNVERAENDERT dieselbe wie vorher - nur
       das Render-Ziel (`partnerSpotlightEl`) wurde umgehaengt. Eigener, von
       renderPartnerShops() bewusst entkoppelter Rotations-Zyklus: nur EIN
       200ms-Intervall aktualisiert ausschliesslich die Fortschrittsleiste/
       den Countdown-Text (2 kleine DOM-Schreibvorgaenge), ein voller Shop-
       Wechsel (Fade + Inhalt neu aufbauen) passiert nur alle 60s bzw. beim
       allerersten Laden - die grosse Shopliste/das Grid werden davon nie
       beruehrt (Auftrag Abschnitt 11). Da `#globalPartnerSpotlight` (wie das
       gesamte `<header class="hero hero-banner-wrap">`) nur EIN EINZIGES Mal
       im gesamten Dokument existiert (nicht pro Panel dupliziert - alle 10
       Tabs teilen sich denselben, immer im DOM vorhandenen Bannerkopf), gibt
       es strukturell auch nur EINEN Timer/EINE Rotation fuer die ganze
       Seite - ein Tab-Wechsel kann dadurch nie einen zweiten Timer erzeugen,
       ohne dass dafuer eine zusaetzliche Sicherung noetig waere. Bewusst VOR
       renderPartnerShops() definiert (nicht nur textuell, sondern wirklich
       zuerst AUSGEFUEHRT) - renderPartnerShops() ruft sich selbst weiter
       unten sofort synchron auf und braucht diesen ganzen Block (inkl. der
       let-Variablen, die sonst bis zu ihrer eigenen Zeile im "Temporal Dead
       Zone"-Zustand waeren) schon beim allerersten Durchlauf. */
    const BKMP_PARTNER_SPOTLIGHT_DURATION_MS = 60000;
    let bkmpPartnerSpotlightShops = [];
    let bkmpPartnerSpotlightQueue = [];
    let bkmpPartnerSpotlightCurrent = null;
    let bkmpPartnerSpotlightRemainingMs = BKMP_PARTNER_SPOTLIGHT_DURATION_MS;
    let bkmpPartnerSpotlightPaused = false;
    let bkmpPartnerSpotlightTimerId = null;
    let bkmpPartnerSpotlightLastTick = 0;

    function bkmpPartnerSpotlightShuffle(arr) {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
      }
      return out;
    }
    /* "Ein Shop soll innerhalb einer Rotation nicht mehrfach erscheinen. Erst
       wenn alle verfuegbaren Shops einmal gezeigt wurden, beginnt eine neue
       Rotation." - Warteschlange wird leer gezogen, bei Erschoepfung neu
       gemischt; verhindert zusaetzlich denselben Shop zweimal HINTEREINANDER
       am Rotationsuebergang. */
    function bkmpPartnerSpotlightPickNext() {
      if (bkmpPartnerSpotlightShops.length === 0) return null;
      if (bkmpPartnerSpotlightQueue.length === 0) {
        bkmpPartnerSpotlightQueue = bkmpPartnerSpotlightShuffle(bkmpPartnerSpotlightShops.map(s => s.id));
        if (bkmpPartnerSpotlightQueue.length > 1 && bkmpPartnerSpotlightCurrent &&
            bkmpPartnerSpotlightQueue[0] === bkmpPartnerSpotlightCurrent.id) {
          const tmp = bkmpPartnerSpotlightQueue[0];
          bkmpPartnerSpotlightQueue[0] = bkmpPartnerSpotlightQueue[1];
          bkmpPartnerSpotlightQueue[1] = tmp;
        }
      }
      const nextId = bkmpPartnerSpotlightQueue.shift();
      return bkmpPartnerSpotlightShops.find(s => s.id === nextId) || bkmpPartnerSpotlightShops[0];
    }
    /* Kompaktes Anzeigen-Layout (Nachbesserung 30.08.2026 - Spotlight lebt
       jetzt im /sw-bk-Bannerkopf statt einer grossen Seiten-Karte, zweite
       Nachbesserung selben Tages: deutlich groesser + kein Sekunden-Countdown-
       Text mehr, nur noch der Fortschrittsbalken darunter reicht als
       Zeitanzeige). Badge oben, dann Bild+Name/Ort/Kategorie in einer Zeile,
       dann optional der Link, dann der duenne Fortschrittsbalken - bewusst
       OHNE Beschreibung/Kontakt (keine erfundenen Daten, nur nicht mehr
       gerendert - beide Felder bleiben unveraendert in `shop` selbst
       erhalten). */
    function bkmpPartnerSpotlightPaint(shop) {
      const wrap = partnerSpotlightEl.querySelector('.partner-spotlight-inner');
      if (!wrap) return;
      const href = bkmpPartnerShopHref(shop);
      wrap.innerHTML = `
        <div class="partner-spotlight-badge">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2Z"/></svg>
          Shop im Spotlight
        </div>
        <div class="partner-spotlight-main-row">
          <div class="partner-spotlight-image-frame" data-bkmp-image-wrap data-empty-label="Kein Bild">
            ${shop.image ? `<img data-bkmp-img src="${shop.image}" alt="${escapeHtml(shop.name)}" loading="eager" decoding="async">` : '<div class="partner-image-empty">Kein Bild</div>'}
          </div>
          <div class="partner-spotlight-body">
            <h3>${escapeHtml(shop.name)}${shop.verified ? ' <span class="partner-verified-badge" title="Verifizierter PartnerShop">✔</span>' : ''}</h3>
            ${Array.isArray(shop.locations) && shop.locations.length ? `<div class="partner-cb-chips">${shop.locations.map(loc => `<span class="partner-cb-chip">${escapeHtml(loc.citybuild)}</span>`).join('')}</div>` : ''}
            ${shop.location ? `<div class="partner-location">${escapeHtml(shop.location)}</div>` : ''}
            <span class="partner-category">${escapeHtml(shop.category || 'Partner')}</span>
          </div>
        </div>
        ${href ? `<div class="partner-spotlight-footer"><a class="partner-spotlight-link" href="${href}" target="_blank" rel="noopener">Shop ansehen →</a></div>` : ''}
        <div class="partner-spotlight-progress"><div class="partner-spotlight-progress-fill" id="partnerSpotlightProgressFill"></div></div>`;
      if (window.bkmpEnhanceImages) window.bkmpEnhanceImages(wrap);
      wrap.classList.remove('is-fading');
    }
    /* Sanfter Fade statt hartem Umschalten (Auftrag: "sanfter Fade/Slide,
       keine wilden Animationen"). */
    function bkmpPartnerSpotlightApplyShop(shop, immediate) {
      bkmpPartnerSpotlightCurrent = shop;
      bkmpPartnerSpotlightRemainingMs = BKMP_PARTNER_SPOTLIGHT_DURATION_MS;
      if (!partnerSpotlightEl) return;
      let wrap = partnerSpotlightEl.querySelector('.partner-spotlight-inner');
      if (!wrap) {
        partnerSpotlightEl.innerHTML = '<div class="partner-spotlight-inner"></div>';
        wrap = partnerSpotlightEl.querySelector('.partner-spotlight-inner');
      }
      if (immediate) {
        bkmpPartnerSpotlightPaint(shop);
      } else {
        wrap.classList.add('is-fading');
        window.setTimeout(() => bkmpPartnerSpotlightPaint(shop), 260);
      }
    }
    function bkmpPartnerSpotlightAdvance(immediate) {
      const next = bkmpPartnerSpotlightPickNext();
      if (next) bkmpPartnerSpotlightApplyShop(next, immediate);
    }
    /* Kein Sekunden-Countdown-Text mehr (Nutzerwunsch 30.08.2026: "Und dieses
       60 sec timer kann weg nur dieser zeit Balken dadrunter reicht") - der
       Fortschrittsbalken ist die einzige verbleibende Zeitanzeige. */
    function bkmpPartnerSpotlightUpdateProgressUi() {
      if (!partnerSpotlightEl) return;
      const fillEl = partnerSpotlightEl.querySelector('#partnerSpotlightProgressFill');
      const pct = Math.max(0, Math.min(100, (1 - bkmpPartnerSpotlightRemainingMs / BKMP_PARTNER_SPOTLIGHT_DURATION_MS) * 100));
      if (fillEl) fillEl.style.width = pct.toFixed(1) + '%';
    }
    function bkmpPartnerSpotlightTick() {
      const now = Date.now();
      const elapsed = bkmpPartnerSpotlightLastTick ? now - bkmpPartnerSpotlightLastTick : 0;
      bkmpPartnerSpotlightLastTick = now;
      if (!bkmpPartnerSpotlightPaused && bkmpPartnerSpotlightShops.length > 0) {
        bkmpPartnerSpotlightRemainingMs -= elapsed;
        if (bkmpPartnerSpotlightRemainingMs <= 0) bkmpPartnerSpotlightAdvance(false);
      }
      bkmpPartnerSpotlightUpdateProgressUi();
    }
    /* Klick auf den Spotlight -> zur PartnerShops-Seite wechseln + den
       passenden Shop dort kurz aufleuchten lassen, als Orientierung wo er
       in der Liste steht (Nutzerwunsch 30.08.2026). Nutzt den ECHTEN
       Tab-Button (nie goTo() direkt aufrufen, gleiches Prinzip wie ueberall
       sonst in diesem Projekt) - per `aria-controls` gefunden statt eines
       hartkodierten Tab-Index, robust gegen eine kuenftige Umsortierung der
       Tabs. Setzt Kategorie-Filter/Suche auf der PartnerShops-Seite bewusst
       zurueck, bevor gesucht wird - sonst waere der Shop evtl. gar nicht in
       der aktuell gefilterten Ansicht auffindbar. */
    function bkmpPartnerSpotlightGoToShop(shop) {
      if (!shop) return;
      const partnerTabBtn = document.querySelector('.tab-btn[aria-controls="panel-partners"]');
      if (partnerTabBtn) partnerTabBtn.click();
      activePartnerCategory = 'Alle';
      partnerSearchQuery = '';
      if (partnerSearchInput) partnerSearchInput.value = '';
      renderPartnerShops();
      window.requestAnimationFrame(() => {
        const card = partnerGrid ? partnerGrid.querySelector(`[data-shop-id="${CSS.escape(String(shop.id))}"]`) : null;
        if (!card) return;
        /* Echter, im Test gefundener Bug (Nutzer-Meldung 30.08.2026:
           "alles verschiebt sich" nach mehrfachem Klicken): #panelsViewport
           (overflow:hidden, seine Hoehe wird von goTo()/bkmpSyncPanelHeight()
           staendig exakt auf die Hoehe des aktiven Panels synchronisiert -
           u.a. per 400ms-verzoegerter Nachkorrektur) kann in einem kurzen
           Zeitfenster direkt nach dem Tab-Wechsel (bevor diese Korrektur
           gelaufen ist) eine zu NIEDRIGE Hoehe haben, waehrend der
           Filter-Reset oben den Panel-Inhalt bereits verlaengert hat - ein
           `card.scrollIntoView()` in genau diesem Moment erkennt diesen
           kurzlebigen, echten internen Ueberlauf und scrollt STATTDESSEN
           #panelsViewport selbst (setzt dessen .scrollTop), nicht die
           Seite. Dieser Wert wird von goTo() nie zurueckgesetzt und bleibt
           fuer den Rest der Sitzung "verschoben" haengen, auch nachdem sich
           die Hoehe kurz danach korrigiert - jeder weitere Panel-Wechsel
           zeigt seinen Inhalt dann um genau diesen Betrag nach oben
           abgeschnitten. Fix: die Zielposition wird manuell berechnet und
           NUR die echte Seite gescrollt (window.scrollTo), statt der
           automatischen (und hier fehlanfaelligen) Ancestor-Suche von
           scrollIntoView() - #panelsViewport.scrollTop bleibt dadurch
           garantiert immer 0. Der Reset ganz am Anfang heilt zusaetzlich
           eine bereits VOR diesem Fix in derselben Sitzung entstandene
           Verschiebung wieder aus. */
        const viewport = document.getElementById('panelsViewport');
        if (viewport) viewport.scrollTop = 0;
        const rect = card.getBoundingClientRect();
        const targetY = Math.max(0, window.scrollY + rect.top - (window.innerHeight / 2) + (rect.height / 2));
        window.scrollTo({ top: targetY, behavior: 'smooth' });
        card.classList.add('partner-card-highlight');
        window.setTimeout(() => card.classList.remove('partner-card-highlight'), 1700);
      });
    }
    function bkmpUpdatePartnerSpotlightShopList(allShops) {
      // OPBK 1.1 PartnerShops-Update (13.09.2026, Abschnitt 21): der
      // Spotlight-Teilnehmerkreis ist ein STRENGERER Filter als die normale
      // Shop-Liste - ein Shop kann `spotlightEnabled=false` haben und
      // trotzdem normal im Grid durchsuchbar bleiben, nimmt dann aber nicht
      // an der Rotation teil. Die Filterung sitzt bewusst HIER (nicht an
      // jeder Aufrufstelle einzeln), damit kein Aufrufer das vergessen kann.
      const shops = (Array.isArray(allShops) ? allShops : []).filter(s => s.spotlightEnabled !== false);
      bkmpPartnerSpotlightShops = shops;
      if (!partnerSpotlightEl) return;
      if (shops.length === 0) {
        partnerSpotlightEl.innerHTML = '';
        partnerSpotlightEl.hidden = true;
        if (bkmpPartnerSpotlightTimerId) { window.clearInterval(bkmpPartnerSpotlightTimerId); bkmpPartnerSpotlightTimerId = null; }
        return;
      }
      partnerSpotlightEl.hidden = false;
      bkmpPartnerSpotlightQueue = bkmpPartnerSpotlightQueue.filter(id => shops.some(s => s.id === id));
      if (bkmpPartnerSpotlightCurrent && !shops.some(s => s.id === bkmpPartnerSpotlightCurrent.id)) {
        bkmpPartnerSpotlightCurrent = null;
      }
      if (!bkmpPartnerSpotlightTimerId) {
        /* Erster Aufbau ueberhaupt - "beim ersten Laden darf direkt ein
           zufaelliger Shop erscheinen" (unabhaengig von der Warteschlange). */
        const initial = shops[Math.floor(Math.random() * shops.length)];
        bkmpPartnerSpotlightApplyShop(initial, true);
        bkmpPartnerSpotlightLastTick = Date.now();
        bkmpPartnerSpotlightTimerId = window.setInterval(bkmpPartnerSpotlightTick, 200);
        partnerSpotlightEl.addEventListener('mouseenter', () => { bkmpPartnerSpotlightPaused = true; });
        partnerSpotlightEl.addEventListener('mouseleave', () => { bkmpPartnerSpotlightPaused = false; });
        /* Klick auf die Karte (aber NICHT auf den externen "Shop ansehen"-
           Link selbst, der oeffnet weiterhin normal in einem neuen Tab) -
           Nutzerwunsch 30.08.2026: automatisch zur PartnerShops-Seite
           wechseln und den passenden Shop dort kurz aufleuchten lassen.
           Listener wird (wie mouseenter/mouseleave) nur EINMAL beim ersten
           Aufbau angehaengt, nicht bei jedem Re-Paint neu. */
        partnerSpotlightEl.addEventListener('click', e => {
          if (e.target.closest('.partner-spotlight-link')) return;
          bkmpPartnerSpotlightGoToShop(bkmpPartnerSpotlightCurrent);
        });
      } else if (!bkmpPartnerSpotlightCurrent) {
        bkmpPartnerSpotlightAdvance(true);
      }
      bkmpPartnerSpotlightUpdateProgressUi();
    }

    function renderPartnerShops() {
      if (!partnerFilter || !partnerGrid) return;
      const allShops = (Array.isArray(data.partnerShops) ? data.partnerShops : []).filter(shop =>
        (!shop.status || shop.status === 'approved') && shop.active !== false
      );

      /* Hero-Statistik (Auftrag Abschnitt 1) - nur Werte, die sich sauber
         aus echten Daten ergeben. Bewusst KEINE "X CityBuilds"-Kennzahl: es
         gibt kein eigenes CB-Feld auf einem PartnerShop (nur das freie
         "location"-Feld, Formular-Platzhalter "/sw Beispiel CB2" - eine
         CB-Zahl daraus herauszuparsen waere Rateweg statt einer echten
         Berechnung und haette leicht falsche Werte erzeugen koennen). */
      if (partnerHeroStatsEl) {
        if (allShops.length === 0) {
          partnerHeroStatsEl.innerHTML = '';
        } else {
          const categoryCount = new Set(allShops.map(s => s.category || 'Sonstige')).size;
          partnerHeroStatsEl.innerHTML = `
            <div class="partner-hero-stat"><strong>${allShops.length}</strong><span>PartnerShop${allShops.length === 1 ? '' : 's'}</span></div>
            <div class="partner-hero-stat"><strong>${categoryCount}</strong><span>Kategorie${categoryCount === 1 ? '' : 'n'}</span></div>`;
        }
      }

      if (allShops.length === 0) {
        partnerFilter.innerHTML = '';
        partnerGrid.innerHTML = '<p class="empty-hint">Noch keine PartnerShops eingetragen.</p>';
        if (partnerEmptyStateEl) partnerEmptyStateEl.hidden = true;
        bkmpUpdatePartnerSpotlightShopList([]);
        return;
      }

      const categories = ['Alle', ...new Set(allShops.map(shop => shop.category || 'Sonstige'))];
      if (!categories.includes(activePartnerCategory)) activePartnerCategory = 'Alle';
      partnerFilter.innerHTML = categories.map(category => `
        <button class="${category === activePartnerCategory ? 'active' : ''}" type="button" data-partner-category="${escapeHtml(category)}">${escapeHtml(category)}</button>
      `).join('');

      const searchQuery = partnerSearchQuery.trim().toLowerCase();
      const visible = allShops.filter(shop =>
        (activePartnerCategory === 'Alle' || (shop.category || 'Sonstige') === activePartnerCategory) &&
        bkmpPartnerShopMatchesSearch(shop, searchQuery)
      );

      /* Empty-State (Auftrag Abschnitt 9) - unterscheidet bewusst "gar keine
         Shops eingetragen" (Zeile oben) von "Filter/Suche treffen nichts". */
      if (visible.length === 0) {
        partnerGrid.innerHTML = '';
        if (partnerEmptyStateEl) {
          partnerEmptyStateEl.hidden = false;
          partnerEmptyStateEl.innerHTML = `
            <p class="partner-empty-title">Keine Shops gefunden</p>
            <p class="partner-empty-text">Versuche eine andere Kategorie oder einen anderen Suchbegriff.</p>
            <button class="partner-empty-reset" id="partnerFilterReset" type="button">Filter zurücksetzen</button>`;
        }
        bkmpUpdatePartnerSpotlightShopList(allShops);
        return;
      }
      if (partnerEmptyStateEl) { partnerEmptyStateEl.hidden = true; partnerEmptyStateEl.innerHTML = ''; }

      const newShopBadge = bkmpNewBadgeChecker('partnershops');
      partnerGrid.innerHTML = visible.map(shop => {
        const href = bkmpPartnerShopHref(shop);
        // OPBK 1.1 PartnerShops-Update (13.09.2026): strukturierte
        // Standorte (falls bereits vom Admin gepflegt) als kleine CB-
        // Chips, NEBEN dem unveraenderten Legacy-location-Freitext (wird
        // absichtlich nie ersetzt, siehe Abschnitt 20 - ein Shop ohne
        // strukturierte Standorte bleibt weiterhin nur ueber den Text
        // sichtbar).
        const locations = Array.isArray(shop.locations) ? shop.locations : [];
        const cbChips = locations.length
          ? `<div class="partner-cb-chips">${locations.map(loc => `<span class="partner-cb-chip">${escapeHtml(loc.citybuild)}</span>`).join('')}</div>`
          : '';
        return `
          <article class="partner-card" data-shop-id="${escapeHtml(String(shop.id))}">
            ${newShopBadge(shop.id)}
            ${shop.verified ? '<span class="partner-verified-badge" title="Verifizierter PartnerShop">✔ Verifiziert</span>' : ''}
            <div class="partner-image-frame" data-bkmp-image-wrap data-empty-label="Kein Bild">
              ${shop.image ? `<img data-bkmp-img src="${shop.image}" alt="${escapeHtml(shop.name)}" loading="lazy" fetchpriority="low" decoding="async">` : '<div class="partner-image-empty">Kein Bild</div>'}
            </div>
            <div class="partner-body">
              <span class="partner-category">${escapeHtml(shop.category || 'Partner')}</span>
              <h3>${escapeHtml(shop.name)}</h3>
              ${cbChips}
              ${shop.location ? `<div class="partner-location">${escapeHtml(shop.location)}</div>` : ''}
              ${shop.description ? `<p>${escapeHtml(shop.description)}</p>` : ''}
              <div class="partner-actions">
                ${href ? `<a href="${href}" target="_blank" rel="noopener">Shop öffnen →</a>` : ''}
                ${shop.contact ? `<span>${escapeHtml(shop.contact)}</span>` : ''}
              </div>
            </div>
          </article>`;
      }).join('');
      if (window.bkmpEnhanceImages) window.bkmpEnhanceImages(partnerGrid);
      window.requestAnimationFrame(() => {
        partnerGrid.querySelectorAll('img[data-bkmp-img]').forEach(img => {
          if (!img.complete && img.dataset.originalSrc) img.src = img.dataset.originalSrc;
        });
      });
      bkmpMarkAllSeen('partnershops', allShops.map(s => s.id));

      /* Der GLOBALE Spotlight im Bannerkopf wird bewusst NICHT hier neu
         AUFGEBAUT, nur mit der aktuellen Shopliste versorgt - er haengt an
         einem eigenen, von Filter/Suche komplett unabhaengigen Rotations-
         Zyklus (soll JEDEM Partner regelmaessig Sichtbarkeit geben, nicht
         nur den auf DIESER Seite gerade gefilterten; "keine unnoetigen
         Re-Renders durch den Timer" - ein Suche-Tastendruck darf die
         laufende Spotlight-Rotation nicht unterbrechen). Dieser Aufruf
         laeuft unveraendert bei jedem Laden/Realtime-Sync von
         data.partnerShops (auch wenn die PartnerShops-Seite gerade gar
         nicht sichtbar ist - renderPartnerShops() selbst ist nicht an das
         aktive Panel gebunden, laeuft immer im Hintergrund mit), haelt den
         globalen Spotlight dadurch auf JEDEM Tab aktuell. */
      bkmpUpdatePartnerSpotlightShopList(allShops);
    }
    renderPartnerShops();
    if (partnerFilter) {
      partnerFilter.addEventListener('click', e => {
        const btn = e.target.closest('[data-partner-category]');
        if (!btn) return;
        activePartnerCategory = btn.dataset.partnerCategory;
        renderPartnerShops();
      });
    }
    if (partnerSearchInput) {
      partnerSearchInput.addEventListener('input', () => {
        partnerSearchQuery = partnerSearchInput.value;
        renderPartnerShops();
      });
    }
    if (partnerEmptyStateEl) {
      partnerEmptyStateEl.addEventListener('click', e => {
        if (!e.target.closest('#partnerFilterReset')) return;
        activePartnerCategory = 'Alle';
        partnerSearchQuery = '';
        if (partnerSearchInput) partnerSearchInput.value = '';
        renderPartnerShops();
      });
    }

    /* ============================================================
       Shardhaendler - Heute (GLOBAL im /sw-bk-Bannerkopf, 31.08.2026)
       Direkt unter dem PartnerShop-Spotlight (siehe oben) - gleiches
       Architekturprinzip: lebt EINMAL im globalen Header
       (#globalShardMerchant, index.html, Kind von
       .global-header-side-stack), dadurch auf JEDEM Tab sichtbar, EIN
       gemeinsamer Timer, keine Pro-Seiten-Duplizierung, komplett
       unabhaengig von `data`/Supabase (eigene Server-Proxys).

       Datenquelle: api/opsucht/merchant.js + api/opsucht/market.js -
       lesen die OEFFENTLICHEN OPSUCHT-APIs server-seitig (CORS-sicher,
       Vercel-Edge-Cache via Cache-Control: s-maxage=45). Client-seitig
       zusaetzlich ein eigener `checkedAt`-Cache-Waechter (identisches
       Muster wie refreshStreamerLiveStatus() weiter oben) - verhindert
       echte Doppel-Anfragen, wenn die Funktion aus mehreren Stellen
       (Erstladung + periodischer Timer) aufgerufen wird. ============================================================ */
    const BKMP_SHARD_REFRESH_MS = 60000;
    const shardMerchantEl = document.getElementById('globalShardMerchant');
    const shardMerchantMobileSlot = document.getElementById('globalShardMerchantMobileSlot');
    const shardMerchantHomeStack = document.querySelector('.global-header-side-stack');
    /* Natuerlicher Eltern-Knoten von .global-header-side-stack (die
       .hero-banner-picture) - einmalig VOR jedem moeglichen appendChild()
       gemerkt, damit der Stack jederzeit sicher wieder "nach Hause"
       verschoben werden kann, egal wo er gerade lebt. */
    const shardMerchantHomeStackParent = shardMerchantHomeStack ? shardMerchantHomeStack.parentElement : null;
    /* Echter, per Live-Messung gefundener Bug (31.08.2026, siehe CLAUDE.md
       fuer die volle Herleitung inkl. aller gemessenen Werte): der Bereich
       passt bei mittleren/schmalen Fensterbreiten - selbst minimal
       komprimiert und sogar bei echten Handy-Breiten wie 320px - NICHT
       mehr als Banner-Overlay, ohne die Tab-Navigation darunter zu
       ueberlappen (der Banner ist dort durch sein festes Seitenverhaeltnis
       zu kurz). Sogar der GESCHLOSSENE Zustand (Spotlight + alle 5 Zeilen,
       das ist seit der Popover-Umstellung weiter unten - siehe
       bkmpShardMerchantOpenCalcPopover() - der EINZIGE Zustand, den die
       Karte je annimmt) passt erst ab etwa ~1550px Fensterbreite sicher
       in die Banner-Hoehe - bei 1024px waren es +92px Ueberlapp, bei
       1366px nur noch +1px (praktisch die Kante), erst ab ~1440-1600px
       echte Luft (18-61px, je nach Breite). Ursache: der Stack enthaelt
       IMMER Spotlight+Shardhaendler ZUSAMMEN - beide zusammen brauchen
       schlicht mehr Hoehe, als die meisten realistischen Desktop-/
       Laptop-Breiten (1024-1440px) an Bannerhoehe hergeben. Die
       Fluchtschwelle liegt deshalb grosszuegig (mit echter
       Sicherheitsmarge, nicht nur exakt an der Kante) bei <=1600px. Der
       Name "...MobileQuery" ist seit diesem Fund nicht mehr woertlich zu
       nehmen (deckt laengst auch normale Laptop-/Desktop-Breiten ab,
       nicht nur Handys) - bewusst NICHT umbenannt, um keine
       grossflaechige, risikoreiche Umbenennung ueber CSS/HTML/Doku
       hinweg fuer eine reine Namenskosmetik auszuloesen.

       Nachbesserung 31.08.2026, Teil 2 (Nutzer-Screenshot: "wenn ich den
       Rechner oeffne geht das komplette Fenster tiefer... die Spotlight/
       Haendler rutschen nach unten"): eine fruehere Fassung liess die
       Flucht ZUSAETZLICH bei JEDER Breite greifen, sobald ein Rechner
       offen war (da ein inline aufklappender Rechner die Karte auf bis
       zu ~580px Hoehe anwachsen liess) - das verschob dabei aber die
       GESAMTE Seite (Navigation + kompletter Seiteninhalt darunter) um
       genau diesen Betrag nach unten, ein grosser, verwirrender Sprung.
       Der Rechner ist seitdem ein eigenstaendiges, frei schwebendes
       Popover (siehe bkmpShardMerchantOpenCalcPopover() weiter unten,
       `position:fixed`, ausserhalb des Dokumentflusses) - die Karte
       SELBST wird durch das Oeffnen/Schliessen eines Rechners nicht mehr
       hoeher/breiter, `bkmpShardMerchantExpandedId` beeinflusst diese
       Fluchtlogik dadurch nicht mehr - Flucht haengt jetzt wieder
       AUSSCHLIESSLICH von der Fensterbreite ab.

       Verschoben wird der GESAMTE .global-header-side-stack (Spotlight +
       Shardhaendler zusammen), nicht nur der Shardhaendler allein - beide
       bleiben dadurch in jedem Zustand exakt gleich breit/als sichtbares
       Paar zusammen, identisches "Portal"-Prinzip wie bereits an
       mehreren anderen Stellen in diesem Projekt fuer denselben Bugtyp
       verwendet (z.B. bkmpProtoChudEscapeToOverlay). `appendChild()` auf
       ein bereits im DOM vorhandenes Element VERSCHIEBT es nur (keine
       Zerstoerung, keine verlorenen Event-Listener/keine Neuerzeugung -
       jede Referenz in diesem Block funktioniert dadurch unveraendert
       weiter, unabhaengig davon, wo das Element gerade lebt). */
    const bkmpShardMerchantMobileQuery = window.matchMedia('(max-width: 1600px)');
    function bkmpShardMerchantSyncPlacement() {
      if (!shardMerchantHomeStack || !shardMerchantMobileSlot || !shardMerchantHomeStackParent) return;
      if (bkmpShardMerchantMobileQuery.matches) {
        if (shardMerchantHomeStack.parentElement !== shardMerchantMobileSlot) shardMerchantMobileSlot.appendChild(shardMerchantHomeStack);
      } else if (shardMerchantHomeStack.parentElement !== shardMerchantHomeStackParent) {
        shardMerchantHomeStackParent.appendChild(shardMerchantHomeStack);
      }
    }
    bkmpShardMerchantSyncPlacement();
    if (bkmpShardMerchantMobileQuery.addEventListener) {
      bkmpShardMerchantMobileQuery.addEventListener('change', bkmpShardMerchantSyncPlacement);
    } else if (bkmpShardMerchantMobileQuery.addListener) {
      bkmpShardMerchantMobileQuery.addListener(bkmpShardMerchantSyncPlacement); // aeltere Browser
    }
    /* Zusaetzliches, debounced resize-Sicherheitsnetz (identisches Prinzip
       wie an mehreren anderen Stellen dieses Projekts fuer denselben
       Bugtyp - z.B. bkmpIdleSyncTabOverflowForViewport) - matchMedia()s
       eigenes change-Event ist in echten Browsern zuverlaessig, deckt
       aber ab, falls es aus irgendeinem Grund doch nicht feuert.
       bkmpShardMerchantSyncPlacement() selbst ist ein reines appendChild()
       (keine DOM-Zerstoerung), daher jederzeit gefahrlos wiederholbar. Ein
       offenes Rechner-Popover wird bei einem Resize sicherheitshalber
       geschlossen (position:fixed-Koordinaten waeren sonst relativ zur
       verschobenen Ankerzeile falsch, siehe bkmpShardMerchantClosePopover()). */
    let bkmpShardMerchantResizeTimer = null;
    window.addEventListener('resize', () => {
      bkmpShardMerchantCloseCalcPopover();
      clearTimeout(bkmpShardMerchantResizeTimer);
      bkmpShardMerchantResizeTimer = setTimeout(bkmpShardMerchantSyncPlacement, 200);
    });

    let bkmpShardMerchantResources = [];
    let bkmpShardMerchantPrices = {};
    let bkmpShardMerchantExpandedId = null;
    let bkmpShardMerchantLastError = null;
    let bkmpShardMerchantCheckedAt = 0;
    /* Zuletzt eingegebener Anzahl-Text je Ressourcen-Id - bleibt ueber
       einen periodischen Neu-Aufbau der Liste (alle 60s) hinweg
       erhalten, damit ein gerade offener Rechner nicht mitten in der
       Eingabe zurueckgesetzt wird. */
    const bkmpShardMerchantQtyDrafts = {};
    /* Das schwebende Rechner-Popover selbst (siehe
       bkmpShardMerchantOpenCalcPopover() weiter unten) - lebt als eigenes,
       bei jedem Oeffnen frisch erzeugtes Element in document.body (Portal-
       Muster, identisches Prinzip wie das bereits bestehende Gilden-
       Technologie-Beitrags-Modal), NICHT als Kind von #globalShardMerchant
       - dadurch beeinflusst es weder dessen Breite/Hoehe noch die
       .global-header-side-stack-Fluchtlogik oben. */
    let bkmpShardMerchantPopoverEl = null;
    let bkmpShardMerchantPopoverAnchor = null;

    function bkmpShardFormatShards(value) {
      return new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
    }
    function bkmpShardFormatMoney(value) {
      return '$' + new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format(value);
    }
    function bkmpShardFormatPct(value) {
      const sign = value > 0 ? '+' : '';
      return sign + new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value) + ' %';
    }

    /* Reine Rechenfunktion, von Render UND Live-Update (Tastatureingabe)
       gemeinsam genutzt - keine doppelte Formel. Leeres/ungueltiges Feld
       liefert ueberall `null` statt NaN (Auftrag Abschnitt 7: "keine
       kaputte NaN-Anzeige"). */
    function bkmpShardMerchantComputeCalc(res) {
      const draft = bkmpShardMerchantQtyDrafts[res.id] || '';
      const qty = draft ? Number(String(draft).replace(',', '.')) : NaN;
      const validQty = Number.isFinite(qty) && qty > 0;
      const totalShards = validQty ? qty * res.exchangeRate : null;
      const price = res.marketId ? bkmpShardMerchantPrices[res.marketId] : null;
      const hasMarket = Boolean(price && typeof price.sellPrice === 'number');
      const marketValue = validQty && hasMarket ? qty * price.sellPrice : null;
      const perShardValue = totalShards && marketValue ? marketValue / totalShards : null;
      return { totalShards, marketValue, perShardValue, hasMarket };
    }

    /* Reine Zeilen-Darstellung (Name/Kurs/Prozent) - der Rechner selbst
       lebt seit der Popover-Umstellung NICHT mehr inline in der Zeile
       (siehe bkmpShardMerchantOpenCalcPopover() weiter unten). */
    function bkmpShardMerchantResourceRowHtml(res) {
      const isOpen = bkmpShardMerchantExpandedId === res.id;
      const pctCls = res.changePct == null ? 'is-flat' : res.changePct > 0.05 ? 'is-pos' : res.changePct < -0.05 ? 'is-neg' : 'is-flat';
      const pctText = res.changePct == null ? '–' : bkmpShardFormatPct(res.changePct);
      return `
        <div class="shard-merchant-row${isOpen ? ' is-open' : ''}" data-resource-id="${escapeHtml(res.id)}">
          <button class="shard-merchant-row-head" type="button" data-shard-toggle="${escapeHtml(res.id)}" aria-expanded="${isOpen ? 'true' : 'false'}" aria-haspopup="dialog">
            <span class="shard-merchant-row-name">${escapeHtml(res.name)}</span>
            <span class="shard-merchant-row-rate">${bkmpShardFormatShards(res.exchangeRate)} Shards</span>
            <span class="shard-merchant-row-pct ${pctCls}">${pctText}</span>
          </button>
        </div>`;
    }

    /* Baut den Innenhalt des Rechner-Popovers auf (Titel+Schliessen-Knopf,
       Kurs, Eingabefeld, Ergebniszeilen) - genutzt sowohl beim erstmaligen
       Oeffnen als auch, um ein bereits offenes Popover nach einem
       periodischen Datenabgleich (bkmpShardMerchantRender(), alle 60s) mit
       frischen Werten neu zu befuellen, ohne es zu schliessen/neu zu
       positionieren. */
    function bkmpShardMerchantPaintPopoverContent(res) {
      if (!bkmpShardMerchantPopoverEl) return;
      const calc = bkmpShardMerchantComputeCalc(res);
      const draft = bkmpShardMerchantQtyDrafts[res.id] || '';
      bkmpShardMerchantPopoverEl.setAttribute('aria-label', 'Shard-Rechner: ' + res.name);
      bkmpShardMerchantPopoverEl.innerHTML = `
        <div class="shard-merchant-calc-popover-head">
          <span class="shard-merchant-calc-popover-title">${escapeHtml(res.name)}</span>
          <button type="button" class="shard-merchant-calc-popover-close" data-shard-calc-close aria-label="Rechner schließen">✕</button>
        </div>
        <div class="shard-merchant-calc-rate">${bkmpShardFormatShards(res.exchangeRate)} Shards / Stück</div>
        <label class="shard-merchant-calc-label" for="shardQty-${escapeHtml(res.id)}">Anzahl</label>
        <input class="shard-merchant-calc-input" type="number" min="1" step="1" inputmode="numeric" id="shardQty-${escapeHtml(res.id)}" data-shard-qty="${escapeHtml(res.id)}" value="${escapeHtml(draft)}" placeholder="0">
        <div class="shard-merchant-calc-result">
          <span>Gesamt</span>
          <strong data-shard-total="${escapeHtml(res.id)}">${calc.totalShards != null ? bkmpShardFormatShards(calc.totalShards) + ' Shards' : '–'}</strong>
        </div>
        ${res.marketId ? `
          <div class="shard-merchant-calc-result">
            <span>Marktwert</span>
            <strong data-shard-marketvalue="${escapeHtml(res.id)}">${calc.hasMarket ? (calc.marketValue != null ? bkmpShardFormatMoney(calc.marketValue) : '–') : 'nicht verfügbar'}</strong>
          </div>
          <div class="shard-merchant-calc-note" data-shard-pershare="${escapeHtml(res.id)}">${calc.perShardValue != null ? `1 Shard ≈ ${bkmpShardFormatMoney(calc.perShardValue)} Materialwert` : ''}</div>
        ` : `
          <div class="shard-merchant-calc-note">Kein Marktpreis verfügbar (Shardhändler-exklusiv)</div>
        `}`;
    }

    /* Positioniert das (bereits befuellte, also korrekt vermessbare)
       Popover relativ zur angeklickten Zeile: bevorzugt darunter,
       rechtsbuendig zur Zeile - klappt bei zu wenig Platz nach oben um,
       wird an allen vier Seiten innerhalb des sichtbaren Fensters
       gehalten (kein Abschneiden am Bildschirmrand, kein horizontaler
       Overflow). Rein geometrische Berechnung, `position:fixed` - daher
       Koordinaten relativ zum Viewport, nicht zum Dokument. */
    function bkmpShardMerchantPositionPopover(popoverEl, anchorEl) {
      const anchorRect = anchorEl.getBoundingClientRect();
      const popRect = popoverEl.getBoundingClientRect();
      const gap = 8;
      const edge = 8;
      const viewportW = window.innerWidth;
      const viewportH = window.innerHeight;
      let top = anchorRect.bottom + gap;
      if (top + popRect.height > viewportH - edge) {
        const topAbove = anchorRect.top - gap - popRect.height;
        top = topAbove >= edge ? topAbove : Math.max(edge, viewportH - popRect.height - edge);
      }
      let left = anchorRect.right - popRect.width;
      left = Math.min(left, viewportW - popRect.width - edge);
      left = Math.max(edge, left);
      popoverEl.style.top = top + 'px';
      popoverEl.style.left = left + 'px';
    }

    /* Oeffnet den Rechner fuer `id` als freischwebendes Popover (Portal in
       document.body, `position:fixed`) - beeinflusst dadurch NIE die
       Groesse/Position von #globalShardMerchant selbst oder den Rest der
       Seite (siehe Kommentar an bkmpShardMerchantMobileQuery weiter oben:
       genau das war der Grund fuer die Umstellung von einem inline
       aufklappenden Bereich auf ein Popover). */
    function bkmpShardMerchantOpenCalcPopover(id, anchorEl) {
      const res = bkmpShardMerchantResources.find(r => r.id === id);
      if (!res || !anchorEl) return;
      bkmpShardMerchantExpandedId = id;
      bkmpShardMerchantPopoverAnchor = anchorEl;
      anchorEl.setAttribute('aria-expanded', 'true');
      const row = anchorEl.closest('.shard-merchant-row');
      if (row) row.classList.add('is-open');

      const pop = document.createElement('div');
      pop.className = 'shard-merchant-calc-popover';
      pop.setAttribute('role', 'dialog');
      document.body.appendChild(pop);
      bkmpShardMerchantPopoverEl = pop;

      pop.addEventListener('input', e => {
        const qtyInput = e.target.closest('[data-shard-qty]');
        if (!qtyInput) return;
        const rid = qtyInput.dataset.shardQty;
        bkmpShardMerchantQtyDrafts[rid] = qtyInput.value;
        bkmpShardMerchantUpdateCalcOutputs(rid);
      });
      pop.addEventListener('click', e => {
        if (e.target.closest('[data-shard-calc-close]')) bkmpShardMerchantCloseCalcPopover();
      });

      bkmpShardMerchantPaintPopoverContent(res);
      bkmpShardMerchantPositionPopover(pop, anchorEl);
      requestAnimationFrame(() => { if (bkmpShardMerchantPopoverEl === pop) pop.classList.add('is-visible'); });

      const input = pop.querySelector('[data-shard-qty]');
      if (input) input.focus({ preventScroll: true });
    }

    /* Schliesst ein offenes Popover sofort (kein Ausblend-Uebergang noetig
       - anders als beim fruaeheren inline-Akkordeon ist ein Popover ein
       kurzlebiges, temporaeres Element wie ein Dropdown/Tooltip, ein
       hartes Schliessen ist dafuer ein etabliertes, akzeptiertes Muster).
       Gibt den Fokus an die ausloesende Zeile zurueck (Tastatur-
       Zugaenglichkeit - identisches Prinzip wie beim Schliessen eines
       Dropdowns). */
    function bkmpShardMerchantCloseCalcPopover() {
      if (bkmpShardMerchantPopoverEl) {
        bkmpShardMerchantPopoverEl.remove();
        bkmpShardMerchantPopoverEl = null;
      }
      const anchor = bkmpShardMerchantPopoverAnchor;
      if (anchor) {
        anchor.setAttribute('aria-expanded', 'false');
        const row = anchor.closest('.shard-merchant-row');
        if (row) row.classList.remove('is-open');
      }
      const hadOpen = Boolean(bkmpShardMerchantExpandedId);
      bkmpShardMerchantExpandedId = null;
      bkmpShardMerchantPopoverAnchor = null;
      if (hadOpen && anchor && document.body.contains(anchor)) anchor.focus({ preventScroll: true });
    }

    function bkmpShardMerchantRender() {
      if (!shardMerchantEl) return;
      if (!bkmpShardMerchantResources.length) {
        if (bkmpShardMerchantLastError) {
          shardMerchantEl.hidden = false;
          shardMerchantEl.innerHTML = `
            <div class="shard-merchant-badge">Shardhändler · Heute</div>
            <div class="shard-merchant-error">Shardkurse derzeit nicht verfügbar</div>`;
        } else {
          shardMerchantEl.hidden = true;
          shardMerchantEl.innerHTML = '';
        }
        bkmpShardMerchantCloseCalcPopover();
        return;
      }
      shardMerchantEl.hidden = false;
      shardMerchantEl.innerHTML = `
        <div class="shard-merchant-badge">Shardhändler · Heute</div>
        <div class="shard-merchant-list">
          ${bkmpShardMerchantResources.map(bkmpShardMerchantResourceRowHtml).join('')}
        </div>`;
      /* Der `innerHTML`-Neuaufbau oben ersetzt jede Zeile durch einen
         frischen DOM-Knoten - ein bereits offenes Popover haette dadurch
         eine tote `anchorEl`-Referenz auf einen entfernten Knoten. Neue
         Ankerzeile fuer dieselbe Ressource erneut suchen, Popover-Inhalt
         mit den frisch geladenen Werten neu befuellen + neu positionieren
         (die Zeile selbst traegt dank `isOpen` in
         bkmpShardMerchantResourceRowHtml() bereits korrekt `.is-open`). */
      if (bkmpShardMerchantExpandedId) {
        const res = bkmpShardMerchantResources.find(r => r.id === bkmpShardMerchantExpandedId);
        const newAnchor = shardMerchantEl.querySelector('[data-shard-toggle="' + bkmpShardMerchantExpandedId + '"]');
        if (res && newAnchor && bkmpShardMerchantPopoverEl) {
          bkmpShardMerchantPopoverAnchor = newAnchor;
          bkmpShardMerchantPaintPopoverContent(res);
          bkmpShardMerchantPositionPopover(bkmpShardMerchantPopoverEl, newAnchor);
        } else {
          bkmpShardMerchantCloseCalcPopover();
        }
      }
    }

    /* Live-Neuberechnung waehrend der Eingabe (Auftrag Abschnitt 7/15:
       "live waehrend der Eingabe", "darf nicht komplette Seite neu
       rendern") - aktualisiert NUR die drei Ausgabe-Elemente im
       Popover direkt per textContent, OHNE innerHTML neu aufzubauen -
       das <input>-Element (inkl. Fokus/Cursor-Position) bleibt dadurch
       waehrend des Tippens komplett unangetastet. */
    function bkmpShardMerchantUpdateCalcOutputs(id) {
      const res = bkmpShardMerchantResources.find(r => r.id === id);
      if (!res || !bkmpShardMerchantPopoverEl) return;
      const calc = bkmpShardMerchantComputeCalc(res);
      const totalEl = bkmpShardMerchantPopoverEl.querySelector('[data-shard-total="' + id + '"]');
      if (totalEl) totalEl.textContent = calc.totalShards != null ? bkmpShardFormatShards(calc.totalShards) + ' Shards' : '–';
      const marketEl = bkmpShardMerchantPopoverEl.querySelector('[data-shard-marketvalue="' + id + '"]');
      if (marketEl) marketEl.textContent = calc.hasMarket ? (calc.marketValue != null ? bkmpShardFormatMoney(calc.marketValue) : '–') : 'nicht verfügbar';
      const noteEl = bkmpShardMerchantPopoverEl.querySelector('[data-shard-pershare="' + id + '"]');
      if (noteEl) noteEl.textContent = calc.perShardValue != null ? `1 Shard ≈ ${bkmpShardFormatMoney(calc.perShardValue)} Materialwert` : '';
    }

    async function bkmpShardMerchantFetchMerchant() {
      try {
        const res = await fetch('/api/opsucht/merchant', { cache: 'no-store' });
        const body = await res.json().catch(() => null);
        if (!body || !body.ok || !Array.isArray(body.resources)) {
          bkmpShardMerchantLastError = 'merchant';
          return;
        }
        bkmpShardMerchantResources = body.resources;
        bkmpShardMerchantLastError = null;
      } catch (e) {
        bkmpShardMerchantLastError = 'merchant';
      }
    }

    async function bkmpShardMerchantFetchMarket() {
      const ids = [...new Set(bkmpShardMerchantResources.map(r => r.marketId).filter(Boolean))];
      if (!ids.length) return;
      try {
        const res = await fetch('/api/opsucht/market?ids=' + encodeURIComponent(ids.join(',')), { cache: 'no-store' });
        const body = await res.json().catch(() => null);
        if (body && body.ok && body.prices) bkmpShardMerchantPrices = body.prices;
      } catch (e) {
        /* Marktpreise sind ergaenzend (Auftrag Abschnitt 11: "Website darf
           nicht kaputtgehen") - die Shardkurse selbst bleiben bei einem
           Marktpreis-Fehler trotzdem sichtbar, nur ohne Marktwert-Zeile. */
      }
    }

    async function bkmpShardMerchantRefresh(force) {
      const now = Date.now();
      if (!force && now - bkmpShardMerchantCheckedAt < BKMP_SHARD_REFRESH_MS) return;
      bkmpShardMerchantCheckedAt = now;
      await bkmpShardMerchantFetchMerchant();
      await bkmpShardMerchantFetchMarket();
      bkmpShardMerchantRender();
    }

    if (shardMerchantEl) {
      /* Klick auf eine Ressourcenzeile -> Rechner-Popover oeffnen/
         schliessen (siehe bkmpShardMerchantOpenCalcPopover()/
         -CloseCalcPopover() weiter oben). Immer nur EINE Ressource
         gleichzeitig offen (Auftrag Abschnitt 5) - ein Klick auf eine
         ANDERE Zeile schliesst automatisch das vorherige Popover, bevor
         das neue oeffnet. */
      shardMerchantEl.addEventListener('click', e => {
        const toggleBtn = e.target.closest('[data-shard-toggle]');
        if (!toggleBtn) return;
        const id = toggleBtn.dataset.shardToggle;
        if (bkmpShardMerchantExpandedId === id) {
          bkmpShardMerchantCloseCalcPopover();
        } else {
          bkmpShardMerchantCloseCalcPopover();
          bkmpShardMerchantOpenCalcPopover(id, toggleBtn);
        }
      });
    }
    /* Popover schliessen bei Klick ausserhalb (nicht auf das Popover
       selbst und nicht auf die aufrufende Zeile - letztere hat bereits
       ihre eigene Toggle-Logik oben), bei Escape, und beim Scrollen
       (identisches, bewusst einfaches Verhalten wie ein natives <select>-
       Dropdown - `position:fixed`-Koordinaten wuerden beim Scrollen sonst
       relativ zur Ankerzeile falsch, eine Nachverfolgung waere unnoetig
       komplex fuer ein derart kurzlebiges Element). Beide Listener sind
       IMMER aktiv (kein Hinzufuegen/Entfernen pro Oeffnen/Schliessen -
       simpler, kein Leck-Risiko), pruefen aber selbst zuerst, ob ueberhaupt
       ein Popover offen ist. */
    document.addEventListener('click', e => {
      if (!bkmpShardMerchantPopoverEl) return;
      if (bkmpShardMerchantPopoverEl.contains(e.target)) return;
      if (bkmpShardMerchantPopoverAnchor && bkmpShardMerchantPopoverAnchor.contains(e.target)) return;
      bkmpShardMerchantCloseCalcPopover();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && bkmpShardMerchantPopoverEl) bkmpShardMerchantCloseCalcPopover();
    });
    window.addEventListener('scroll', () => {
      if (bkmpShardMerchantPopoverEl) bkmpShardMerchantCloseCalcPopover();
    }, true);

    bkmpShardMerchantRefresh(true);
    /* Vercel-Traffic-Fix (02.10.2026, per `vercel metrics` belegt: ~10.000
       Aufrufe/Tag JE Endpunkt merchant+market): im Hintergrund-Tab (andere
       Registerkarte, minimiert) sieht niemand die Kurse - dort NICHT mehr
       abfragen. Beim Zurueckkehren sofort nachholen, falls der letzte Stand
       aelter als das normale Intervall ist (bkmpShardMerchantRefresh()
       prueft das selbst ueber bkmpShardMerchantCheckedAt). */
    window.setInterval(() => { if (!document.hidden) bkmpShardMerchantRefresh(false); }, BKMP_SHARD_REFRESH_MS);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) bkmpShardMerchantRefresh(false); });

    const cardsaleGrid = document.getElementById('cardsaleGrid');
    const cardSaleGridCountEl = document.getElementById('cardSaleGridCount');
    const cardSaleKpiRowEl = document.getElementById('cardSaleKpiRow');
    const cardSaleSellerDashEl = document.getElementById('cardSaleSellerDash');

    /* Bekannt, sobald bkmpRefreshCardSaleSellerDash() einmal gelaufen ist
       (Session-Wiederherstellung/Login-Erfolg, siehe Aufrufstellen weiter
       unten im File) - steuert sowohl die "Deine Karte"-Hervorhebung im
       oeffentlichen Grid als auch die Sichtbarkeit von #cardSaleSellerDash.
       bkmpCardSaleMyStatus wird bewusst zwischengespeichert (nicht bei
       jedem renderCardSales()-Aufruf neu per RPC geholt), damit ein
       simpler card_sales-Realtime-Refresh nicht bei JEDEM Tick eine neue
       Auszahlungs-RPC ausloest - siehe bkmpRefreshCardSaleSellerDash()
       fuer die Stellen, an denen die RPC tatsaechlich neu aufgerufen wird. */
    let bkmpCardSaleMyAuthUserId = null;
    let bkmpCardSaleMyStatus = null;

    function renderCardSales() {
      if (!cardsaleGrid) return;
      const items = Array.isArray(data.cardSales) ? data.cardSales : [];
      if (cardSaleGridCountEl) {
        cardSaleGridCountEl.textContent = items.length ? `${items.length} Karte${items.length === 1 ? '' : 'n'} verfügbar` : '';
      }
      if (items.length === 0) {
        cardsaleGrid.innerHTML = '<p class="empty-hint">Noch keine Karten im Verkauf.</p>';
      } else {
        cardsaleGrid.innerHTML = items.map(item => {
          const earned = Number(item.soldCount || 0) * BKMP_CARD_SALE_SELLER_SHARE;
          const isMine = Boolean(bkmpCardSaleMyAuthUserId) && item.authUserId === bkmpCardSaleMyAuthUserId;
          return `
            <article class="cardsale-card${isMine ? ' is-mine' : ''}">
              ${isMine ? '<span class="cardsale-mine-badge">Deine Karte</span>' : ''}
              <div class="cardsale-image-frame" data-bkmp-image-wrap data-empty-label="Kein Bild">
                ${item.image ? `<img data-bkmp-img src="${item.image}" alt="Karte von ${escapeHtml(item.playerName)}" loading="lazy" decoding="async">` : '<div class="cardsale-image-empty">Kein Bild</div>'}
              </div>
              <div class="cardsale-body">
                <h3>${escapeHtml(item.playerName)}</h3>
                <div class="cardsale-stats">
                  <div><span>Verkauft</span><strong>${Number(item.soldCount || 0)}x</strong></div>
                  <div><span>Bereits verdient</span><strong class="gold">${bkmpFormatCurrency(earned)}</strong></div>
                </div>
                <div class="cardsale-price-row"><span>Preis</span><strong>${bkmpFormatCurrency(150000)}</strong></div>
              </div>
            </article>`;
        }).join('');
        if (window.bkmpEnhanceImages) window.bkmpEnhanceImages(cardsaleGrid);
      }
      // Deine-Karten-Liste im Verkaeufer-Dashboard haengt ebenfalls an
      // data.cardSales - bei jedem Grid-Refresh (Realtime/Deferred-Load)
      // gleich mit mit-aktualisieren, ohne dafuer erneut die RPC zu rufen.
      if (bkmpCardSaleMyStatus) bkmpPaintCardSaleSellerDash(bkmpCardSaleMyStatus);
    }
    renderCardSales();

    /* ---------------- Kartenverkauf: oeffentliche KPIs ----------------
       Zeigte bis 01.09.2026 zusaetzlich ein 30-Tage-Balkendiagramm
       (#cardSaleChartCard) - auf Nutzerwunsch entfernt: mit nur wenigen
       echten card_sale_events (der historische Bulk der Backfill-Migration
       liegt alle auf einem einzigen Tag) ergab die Tages-Bucketierung
       optisch nur 1-2 riesige, gleich hohe Balken ohne echte Aussagekraft -
       kein Bug, aber solange nicht genug echte, ueber die Zeit verteilte
       Verkaeufe vorliegen, nur verwirrend. getCardSaleDailyEarnings()/
       get_card_sale_daily_earnings() bleiben unangetastet in supabase.js/
       der Live-DB bestehen (harmlos ungenutzt) - falls der Chart spaeter,
       mit mehr echten Datenpunkten, wieder gewuenscht wird, kann er ohne
       neue SQL wieder angeschlossen werden. */
    async function renderCardSaleStatsAndChart() {
      if (typeof getCardSalePublicStats !== 'function' || !cardSaleKpiRowEl) return;
      let stats = null;
      try { stats = await getCardSalePublicStats(); } catch (e) { console.warn('Kartenverkauf-Statistiken konnten nicht geladen werden.', e); }
      if (!stats) {
        cardSaleKpiRowEl.innerHTML = '';
        return;
      }
      const kpis = [
        ['Von Verkäufern verdient', bkmpFormatCurrency(stats.totalEarned)],
        ['Ausgezahlt', bkmpFormatCurrency(stats.totalPaidOut)],
        ['Karten verkauft', String(stats.totalSoldCount)],
        ['Aktuell im Verkauf', String(stats.activeListings)],
        ['Diese Woche verdient', bkmpFormatCurrency(stats.earnedThisWeek)]
      ];
      cardSaleKpiRowEl.innerHTML = kpis.map(([label, value]) => `
        <div class="cardsale-kpi">
          <strong>${escapeHtml(value)}</strong>
          <span>${escapeHtml(label)}</span>
        </div>`).join('');
    }
    renderCardSaleStatsAndChart();

    /* ---------------- Kartenverkauf: persönlicher Verkäuferbereich ---------------- */
    function bkmpCardSalePayoutStatusHtml(st) {
      if (!st || !st.latestStatus) return '';
      const badges = { pending: ['is-pending', 'Ausstehend'], paid: ['is-paid', 'Ausgezahlt'], rejected: ['is-rejected', 'Abgelehnt'] };
      const info = badges[st.latestStatus];
      if (!info) return '';
      const amountText = st.latestAmount != null ? bkmpFormatCurrency(st.latestAmount) : '';
      let message = '';
      if (st.latestStatus === 'pending') {
        message = `${amountText} Auszahlung angefragt. Die Auszahlung wird von BK Investment geprüft und anschließend ingame ausgezahlt.`;
      } else if (st.latestStatus === 'paid') {
        const dateStr = st.latestProcessedAt ? new Date(st.latestProcessedAt).toLocaleDateString('de-DE') : '';
        message = `${amountText} ausgezahlt${dateStr ? ' am ' + dateStr : ''}.`;
      } else if (st.latestStatus === 'rejected') {
        message = `Auszahlung abgelehnt${st.latestRejectReason ? ': ' + escapeHtml(st.latestRejectReason) : '.'}`;
      }
      return `<div class="cardsale-payout-status"><span class="cardsale-payout-badge ${info[0]}">${info[1]}</span><p>${message}</p></div>`;
    }

    function bkmpPaintCardSaleSellerDash(status) {
      if (!cardSaleSellerDashEl) return;
      const myCards = (Array.isArray(data.cardSales) ? data.cardSales : []).filter(c => c.authUserId === bkmpCardSaleMyAuthUserId);
      const canRequest = status.available > 0;
      cardSaleSellerDashEl.innerHTML = `
        <div class="cardsale-seller-head"><h3>Deine Verkäufe</h3></div>
        <div class="cardsale-seller-stats">
          <div><span>Karten aktiv</span><strong>${myCards.length}</strong></div>
          <div><span>Verkäufe</span><strong>${myCards.reduce((sum, c) => sum + Number(c.soldCount || 0), 0)}</strong></div>
          <div><span>Verdient</span><strong class="gold">${bkmpFormatCurrency(status.totalEarned)}</strong></div>
          <div><span>Ausgezahlt</span><strong>${bkmpFormatCurrency(status.totalPaid)}</strong></div>
          <div><span>Verfügbar</span><strong class="gold">${bkmpFormatCurrency(status.available)}</strong></div>
        </div>
        ${bkmpCardSalePayoutStatusHtml(status)}
        <button type="button" class="btn-ja cardsale-payout-btn" id="cardSalePayoutBtn" ${canRequest ? '' : 'disabled'}>
          ${canRequest ? bkmpFormatCurrency(status.available) + ' Auszahlung anfordern' : 'Keine Auszahlung verfügbar'}
        </button>
        ${myCards.length ? `
        <div class="cardsale-seller-cards">
          <span class="cardsale-seller-cards-label">Deine Karten</span>
          ${myCards.map(c => `
            <div class="cardsale-seller-card-row">
              <span>${escapeHtml(c.playerName)}</span>
              <span>${Number(c.soldCount || 0)}× verkauft</span>
              <span class="gold">${bkmpFormatCurrency(Number(c.soldCount || 0) * BKMP_CARD_SALE_SELLER_SHARE)} verdient</span>
            </div>`).join('')}
        </div>` : ''}
      `;
      const payoutBtn = document.getElementById('cardSalePayoutBtn');
      if (payoutBtn && canRequest) {
        payoutBtn.addEventListener('click', () => {
          payoutBtn.disabled = true;
          payoutBtn.textContent = 'Wird angefragt...';
          requestCardSalePayout().then(() => {
            bkmpRefreshCardSaleSellerDash();
          }).catch(e => {
            console.error('Auszahlung konnte nicht angefragt werden.', e);
            alert('Die Auszahlung konnte nicht angefragt werden: ' + (e && e.message === 'nothing_available' ? 'Aktuell steht kein Betrag zur Auszahlung bereit.' : (e && e.message) || e));
            bkmpRefreshCardSaleSellerDash();
          });
        });
      }
    }

    /* Erfolge "BK-Mod & Shops" (02.10.2026): eigene angenommene Mod-
       Karteneinreichungen + ob mindestens eine Mod verbunden ist. Beide
       Abfragen laufen ueber die Spieler-Session (RLS: nur eigene Zeilen).
       Ein Fehler in einer der beiden laesst den jeweils anderen Wert
       unangetastet, nichts davon blockiert die Seite. Bereits erreichte
       Erfolge bleiben ohnehin dauerhaft (bkmpAchievementUnlocked - sticky). */
    let bkmpModAchievementStatsSeq = 0;
    async function bkmpRefreshMyModAchievementStats(userId) {
      const seq = ++bkmpModAchievementStatsSeq;
      bkmpMyAchievementAuthUserId = userId || null;
      if (!userId) {
        bkmpMyModAchievementStats = { modCardsApproved: 0, modLinked: false };
        if (typeof renderAchievementBadge === 'function') renderAchievementBadge();
        return;
      }
      const next = { ...bkmpMyModAchievementStats };
      try {
        const counts = typeof bkmpLoadMyCardSubmissionCounts === 'function' ? await bkmpLoadMyCardSubmissionCounts() : null;
        if (counts) next.modCardsApproved = counts.approved;
      } catch (e) { console.warn('Mod-Einreichungen fuer Erfolge konnten nicht geladen werden.', e); }
      try {
        const connections = typeof bkmpLoadMyModConnections === 'function' ? await bkmpLoadMyModConnections() : [];
        next.modLinked = connections.some(c => !c.revoked_at);
      } catch (e) { console.warn('Mod-Verbindungen fuer Erfolge konnten nicht geladen werden.', e); }
      // Ueberholt (z.B. Logout waehrend des Ladens)? Dann nichts mehr anwenden.
      if (seq !== bkmpModAchievementStatsSeq) return;
      bkmpMyModAchievementStats = next;
      if (typeof renderAchievementBadge === 'function') renderAchievementBadge();
    }

    // Zentrale Refresh-Funktion - siehe Aufrufstellen: Session-
    // Wiederherstellung beim Laden, Login-Erfolg, und der bestehende
    // card_sales-Realtime-Handler (ein neuer Verkauf soll auch den
    // eigenen verfuegbaren Betrag zeitnah aktualisieren).
    async function bkmpRefreshCardSaleSellerDash() {
      if (!cardSaleSellerDashEl) return;
      const client = typeof bkmpGetPlayerAuthClient === 'function' ? bkmpGetPlayerAuthClient() : null;
      let userId = null;
      if (client) {
        try {
          const { data: sessionData } = await client.auth.getSession();
          userId = sessionData && sessionData.session && sessionData.session.user ? sessionData.session.user.id : null;
        } catch (e) { userId = null; }
      }
      bkmpCardSaleMyAuthUserId = userId;
      /* Mitgenutzt fuer die "BK-Mod & Shops"-Erfolge: diese Funktion ist
         bereits DER zentrale Haken fuer jeden Login-Zustandswechsel (Login,
         Session-Restore, Logout, Realtime, Seitenload) - eigener, vom
         Verkaeufer-Dashboard unabhaengiger Fehlerpfad (fire-and-forget). */
      bkmpRefreshMyModAchievementStats(userId);
      if (!userId) {
        bkmpCardSaleMyStatus = null;
        cardSaleSellerDashEl.hidden = true;
        renderCardSales();
        return;
      }
      try {
        const status = typeof getMyCardSaleStatus === 'function' ? await getMyCardSaleStatus() : null;
        if (!status || status.cardCount <= 0) {
          bkmpCardSaleMyStatus = null;
          cardSaleSellerDashEl.hidden = true;
          renderCardSales();
          return;
        }
        bkmpCardSaleMyStatus = status;
        cardSaleSellerDashEl.hidden = false;
        renderCardSales();
      } catch (e) {
        console.warn('Verkäufer-Status konnte nicht geladen werden.', e);
        bkmpCardSaleMyStatus = null;
        cardSaleSellerDashEl.hidden = true;
        renderCardSales();
      }
    }

    /* ---------------- Kartendatenbank ---------------- */
    const cardCatalogGrid = document.getElementById('cardCatalogGrid');
    const cardCatalogCategoryFilterEl = document.getElementById('cardCatalogCategoryFilter');
    const cardCatalogShopFilterEl = document.getElementById('cardCatalogShopFilter');
    const cardCatalogSearchEl = document.getElementById('cardCatalogSearch');
    let activeCardCatalogCategory = 'Alle';
    let activeCardCatalogShop = 'Alle';

    function renderCardCatalog() {
      if (!cardCatalogGrid) return;
      /* Admins sehen per RLS auch "pending"/"rejected" Eintraege (fuer die
         Moderation im Admin-Panel), aber auf der oeffentlichen Seite duerfen
         nur freigegebene Karten sichtbar sein - auch wenn ein Admin gerade
         in diesem Browser eingeloggt ist und die Seite besucht. */
      const items = (Array.isArray(data.cardCatalog) ? data.cardCatalog : []).filter(item => !item.status || item.status === 'approved');
      if (items.length === 0) {
        if (cardCatalogCategoryFilterEl) cardCatalogCategoryFilterEl.innerHTML = '';
        if (cardCatalogShopFilterEl) cardCatalogShopFilterEl.innerHTML = '';
        cardCatalogGrid.innerHTML = '<p class="empty-hint">Noch keine Karten eingetragen — sei der/die Erste!</p>';
        return;
      }

      const categories = ['Alle', ...new Set(items.map(item => item.category || 'Sonstige'))];
      if (!categories.includes(activeCardCatalogCategory)) activeCardCatalogCategory = 'Alle';
      const shops = ['Alle', ...new Set(items.map(item => (item.shopName || 'Unbekannt').toUpperCase()))];
      if (!shops.includes(activeCardCatalogShop)) activeCardCatalogShop = 'Alle';

      if (cardCatalogCategoryFilterEl) {
        cardCatalogCategoryFilterEl.innerHTML = categories.map(cat => `
          <button class="${cat === activeCardCatalogCategory ? 'active' : ''}" type="button" data-cardcatalog-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>
        `).join('');
      }
      if (cardCatalogShopFilterEl) {
        cardCatalogShopFilterEl.innerHTML = shops.map(shop => `
          <button class="${shop === activeCardCatalogShop ? 'active' : ''}" type="button" data-cardcatalog-shop="${escapeHtml(shop)}">${escapeHtml(shop)}</button>
        `).join('');
      }

      const searchQuery = cardCatalogSearchEl ? cardCatalogSearchEl.value.trim().toLowerCase() : '';
      const visible = items.filter(item => {
        const matchesCategory = activeCardCatalogCategory === 'Alle' || (item.category || 'Sonstige') === activeCardCatalogCategory;
        const matchesShop = activeCardCatalogShop === 'Alle' || (item.shopName || 'Unbekannt').toUpperCase() === activeCardCatalogShop;
        const matchesSearch = !searchQuery || (item.name || '').toLowerCase().includes(searchQuery);
        return matchesCategory && matchesShop && matchesSearch;
      });

      if (visible.length === 0) {
        cardCatalogGrid.innerHTML = '<p class="empty-hint">Keine Karten für diese Auswahl gefunden.</p>';
        return;
      }

      cardCatalogGrid.innerHTML = visible.map(item => `
        <article class="cardcatalog-card" data-card-id="${escapeHtml(item.id || '')}" role="button" tabindex="0">
          <div class="cardcatalog-image-frame" data-bkmp-image-wrap data-empty-label="Kein Bild">
            ${item.image ? `<img data-bkmp-img src="${item.image}" alt="${escapeHtml(item.name)}" loading="lazy" decoding="async">` : '<div class="cardcatalog-image-empty">Kein Bild</div>'}
          </div>
          <div class="cardcatalog-body">
            ${item.category ? `<span class="cardcatalog-category">${escapeHtml(item.category)}</span>` : ''}
            <h3>${escapeHtml(item.name)}</h3>
            ${(() => {
              const parts = [item.shopName ? item.shopName.toUpperCase() : '', item.cb || '', item.size || ''].filter(Boolean);
              return parts.length ? `<div class="cardcatalog-shop">${parts.map(escapeHtml).join(' · ')}</div>` : '';
            })()}
            ${item.description ? `<p>${escapeHtml(item.description)}</p>` : ''}
            ${item.submittedBy ? `<div class="cardcatalog-submitter">Eingetragen von ${escapeHtml(item.submittedBy)}</div>` : ''}
          </div>
        </article>
      `).join('');
      if (window.bkmpEnhanceImages) window.bkmpEnhanceImages(cardCatalogGrid);
    }
    renderCardCatalog();

    /* ---------------- Teleport-Tracking/Trending (05.09.2026) ----------------
       Echte, aus tatsaechlichen OPBK-Shop-Teleports berechnete Rangliste -
       siehe api/cards.js's "sort=trending_*"-Sonderfall (ruft
       public.get_trending_cards() auf, liefert denselben {cards:[...]}-
       Umschlag wie eine normale Kartenanfrage) und
       api/card-teleport-stats.js (Statistik EINER Karte, fuer die
       Detailansicht unten). Client rechnet nirgends selbst aus Rohdaten
       (Auftrag Abschnitt 75) - beide Werte kommen fertig aggregiert vom
       Server. */
    const cardCatalogTrendingGrid = document.getElementById('cardCatalogTrendingGrid');
    const cardCatalogTrendingTabsEl = document.getElementById('cardCatalogTrendingTabs');
    let activeTrendingPeriod = '24h';
    let trendingRequestToken = 0;

    function trendingPeriodLabel(period) {
      return { '24h': 'heute', '7d': 'diese Woche', '30d': 'diese 30 Tage', all: 'insgesamt' }[period] || period;
    }

    async function renderCardCatalogTrending() {
      if (!cardCatalogTrendingGrid) return;
      const myToken = ++trendingRequestToken;
      // Auftrag Abschnitt 30: dezente Skeletons statt "undefined Teleports".
      cardCatalogTrendingGrid.innerHTML = Array.from({ length: 5 }).map(() => '<div class="cardcatalog-trending-skeleton"></div>').join('');
      let items = [];
      try {
        const res = await fetch(`/api/cards?sort=trending_${activeTrendingPeriod}&limit=5`);
        const json = await res.json();
        if (json && json.ok && Array.isArray(json.cards)) items = json.cards;
      } catch (e) {
        // Netzwerkfehler -> bleibt bei items=[], zeigt unten den normalen Empty-State (Abschnitt 31), kein Fehlertext noetig.
      }
      if (myToken !== trendingRequestToken) return; // eine neuere Anfrage (Tab-Wechsel) ist inzwischen unterwegs - diese veraltete Antwort verwerfen

      if (items.length === 0) {
        cardCatalogTrendingGrid.innerHTML = '<p class="empty-hint">Noch keine Shop-Besuche erfasst.</p>';
        return;
      }

      cardCatalogTrendingGrid.innerHTML = items.map((item, index) => `
        <article class="cardcatalog-card cardcatalog-trending-card${index === 0 ? ' is-top' : ''}" data-card-id="${escapeHtml(item.id || '')}" role="button" tabindex="0">
          ${index === 0 ? '<span class="cardcatalog-trending-rank">🔥 Aktuell meistbesucht</span>' : `<span class="cardcatalog-trending-rank">#${index + 1}</span>`}
          <div class="cardcatalog-image-frame" data-bkmp-image-wrap data-empty-label="Kein Bild">
            ${item.image ? `<img data-bkmp-img src="${item.image}" alt="${escapeHtml(item.name)}" loading="lazy" decoding="async">` : '<div class="cardcatalog-image-empty">Kein Bild</div>'}
          </div>
          <div class="cardcatalog-body">
            ${item.category ? `<span class="cardcatalog-category">${escapeHtml(item.category)}</span>` : ''}
            <h3>${escapeHtml(item.name)}</h3>
            <div class="cardcatalog-trending-count">🔥 ${item.teleportCount || 0} Teleport${item.teleportCount === 1 ? '' : 's'} ${escapeHtml(trendingPeriodLabel(activeTrendingPeriod))}</div>
          </div>
        </article>
      `).join('');
      if (window.bkmpEnhanceImages) window.bkmpEnhanceImages(cardCatalogTrendingGrid);
    }
    renderCardCatalogTrending();

    if (cardCatalogTrendingTabsEl) {
      cardCatalogTrendingTabsEl.addEventListener('click', e => {
        const btn = e.target.closest('[data-trending-period]');
        if (!btn) return;
        activeTrendingPeriod = btn.dataset.trendingPeriod;
        cardCatalogTrendingTabsEl.querySelectorAll('[data-trending-period]').forEach(b => b.classList.toggle('active', b === btn));
        renderCardCatalogTrending();
      });
    }

    /* ---------------- Kartendetailansicht (Klick auf Highlight- ODER normale Kartenkachel, Auftrag Abschnitt 28/32) ---------------- */
    const cardDetailOverlay = document.getElementById('cardDetailOverlay');
    const cardDetailBody = document.getElementById('cardDetailBody');
    const cardDetailClose = document.getElementById('cardDetailClose');

    function closeCardDetail() {
      if (cardDetailOverlay) cardDetailOverlay.classList.remove('visible');
    }

    async function openCardDetailById(cardId) {
      if (!cardDetailOverlay || !cardDetailBody || !cardId) return;
      // Aus bereits geladenen Daten suchen (normale Liste ODER die zuletzt
      // gerenderte Trending-Kachel selbst traegt bereits alle Anzeigefelder
      // im DOM - einfacher: einmal aus data.cardCatalog, das die normale
      // Liste ohnehin schon vollstaendig im Speicher haelt).
      const item = (Array.isArray(data.cardCatalog) ? data.cardCatalog : []).find(c => c.id === cardId);
      const parts = item ? [item.shopName ? item.shopName.toUpperCase() : '', item.cb || '', item.size || ''].filter(Boolean) : [];
      cardDetailBody.innerHTML = `
        <div class="cardcatalog-image-frame cardcatalog-detail-image" data-bkmp-image-wrap data-empty-label="Kein Bild">
          ${item && item.image ? `<img data-bkmp-img src="${item.image}" alt="${escapeHtml(item.name || '')}" loading="lazy" decoding="async">` : '<div class="cardcatalog-image-empty">Kein Bild</div>'}
        </div>
        ${item && item.category ? `<span class="cardcatalog-category">${escapeHtml(item.category)}</span>` : ''}
        <h3>${escapeHtml(item ? item.name : 'Karte')}</h3>
        ${parts.length ? `<div class="cardcatalog-shop">${parts.map(escapeHtml).join(' · ')}</div>` : ''}
        ${item && item.description ? `<p>${escapeHtml(item.description)}</p>` : ''}
        ${item && item.submittedBy ? `<div class="cardcatalog-submitter">Eingetragen von ${escapeHtml(item.submittedBy)}</div>` : ''}
        <div class="cardcatalog-detail-stats" id="cardDetailStats">
          <p class="cardcatalog-detail-stats-loading">Lädt Shop-Besuche…</p>
        </div>
      `;
      if (window.bkmpEnhanceImages) window.bkmpEnhanceImages(cardDetailBody);
      cardDetailOverlay.classList.add('visible');

      // Auftrag Abschnitt 32: kleine Statistik ("Heute/7 Tage/Gesamt"),
      // separat nachgeladen statt die ganze Detailansicht auf diese eine
      // Anfrage warten zu lassen.
      try {
        const res = await fetch(`/api/card-teleport-stats?cardId=${encodeURIComponent(cardId)}`);
        const stats = await res.json();
        const statsEl = document.getElementById('cardDetailStats');
        if (!statsEl) return; // Overlay inzwischen geschlossen/neu befuellt
        const total = stats && stats.ok ? stats.teleportsAllTime : 0;
        if (!stats || !stats.ok || total <= 0) {
          // Auftrag Abschnitt 34: kein "0× meistbesucht" - entweder ehrlicher Hinweis oder ganz weglassen.
          statsEl.innerHTML = '<p class="cardcatalog-detail-stats-empty">Noch keine Shop-Besuche erfasst.</p>';
          return;
        }
        statsEl.innerHTML = `
          <h4>Shop-Besuche</h4>
          <div class="cardcatalog-detail-stats-row">
            <span>Heute<strong>${stats.teleports24h}</strong></span>
            <span>7 Tage<strong>${stats.teleports7d}</strong></span>
            <span>Gesamt<strong>${stats.teleportsAllTime}</strong></span>
          </div>
        `;
      } catch (e) {
        const statsEl = document.getElementById('cardDetailStats');
        if (statsEl) statsEl.innerHTML = '';
      }
    }

    function wireCardGridClicks(gridEl) {
      if (!gridEl) return;
      gridEl.addEventListener('click', e => {
        const card = e.target.closest('[data-card-id]');
        if (!card || !card.dataset.cardId) return;
        openCardDetailById(card.dataset.cardId);
      });
      gridEl.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const card = e.target.closest('[data-card-id]');
        if (!card || !card.dataset.cardId) return;
        e.preventDefault();
        openCardDetailById(card.dataset.cardId);
      });
    }
    wireCardGridClicks(cardCatalogGrid);
    wireCardGridClicks(cardCatalogTrendingGrid);

    if (cardDetailClose) cardDetailClose.addEventListener('click', closeCardDetail);
    if (cardDetailOverlay) {
      cardDetailOverlay.addEventListener('click', e => {
        if (e.target === cardDetailOverlay) closeCardDetail();
      });
    }

    if (cardCatalogCategoryFilterEl) {
      cardCatalogCategoryFilterEl.addEventListener('click', e => {
        const btn = e.target.closest('[data-cardcatalog-category]');
        if (!btn) return;
        activeCardCatalogCategory = btn.dataset.cardcatalogCategory;
        renderCardCatalog();
      });
    }
    if (cardCatalogShopFilterEl) {
      cardCatalogShopFilterEl.addEventListener('click', e => {
        const btn = e.target.closest('[data-cardcatalog-shop]');
        if (!btn) return;
        activeCardCatalogShop = btn.dataset.cardcatalogShop;
        renderCardCatalog();
      });
    }
    if (cardCatalogSearchEl) {
      cardCatalogSearchEl.addEventListener('input', renderCardCatalog);
    }

    const cardCatalogOverlay = document.getElementById('cardCatalogOverlay');
    const openCardCatalogForm = document.getElementById('openCardCatalogForm');
    const cardCatalogCancel = document.getElementById('cardCatalogCancel');
    const cardCatalogSubmit = document.getElementById('cardCatalogSubmit');
    const cardCatalogNameInput = document.getElementById('cardCatalogName');
    const cardCatalogCategoryInput = document.getElementById('cardCatalogCategory');
    const cardCatalogShopInput = document.getElementById('cardCatalogShop');
    const cardCatalogCbInput = document.getElementById('cardCatalogCb');
    const cardCatalogSizeInput = document.getElementById('cardCatalogSize');
    const cardCatalogWhoInput = document.getElementById('cardCatalogWho');
    const cardCatalogDescriptionInput = document.getElementById('cardCatalogDescription');
    const cardCatalogImageFileInput = document.getElementById('cardCatalogImageFile');
    const cardCatalogFormView = document.getElementById('cardCatalogFormView');
    const cardCatalogConfirmView = document.getElementById('cardCatalogConfirmView');
    const cardCatalogConfirmSummary = document.getElementById('cardCatalogConfirmSummary');
    const cardCatalogConfirmBack = document.getElementById('cardCatalogConfirmBack');
    const cardCatalogConfirmYes = document.getElementById('cardCatalogConfirmYes');
    const cardCatalogSuccessView = document.getElementById('cardCatalogSuccessView');
    const cardCatalogSuccessClose = document.getElementById('cardCatalogSuccessClose');
    let cardCatalogConfirmPreviewUrl = null;
    let cardCatalogPendingEntry = null;

    function showCardCatalogView(view) {
      [cardCatalogFormView, cardCatalogConfirmView, cardCatalogSuccessView].forEach(el => {
        if (el) el.style.display = el === view ? '' : 'none';
      });
    }

    function clearCardCatalogForm() {
      cardCatalogNameInput.value = '';
      cardCatalogCategoryInput.value = '';
      cardCatalogShopInput.value = '';
      cardCatalogCbInput.value = '';
      cardCatalogSizeInput.value = '';
      /* Vorausgefuellt mit dem eingeloggten Namen (siehe gleicher Kommentar
         bei resetWishForm) - sonst zaehlten "Kartensammler"-Erfolge nie mit,
         wenn hier ein anderer Name als beim Login eingetippt wurde. */
      cardCatalogWhoInput.value = typeof bkmpGetMcName === 'function' ? bkmpGetMcName() : '';
      cardCatalogDescriptionInput.value = '';
      cardCatalogImageFileInput.value = '';
      if (cardCatalogConfirmPreviewUrl) {
        URL.revokeObjectURL(cardCatalogConfirmPreviewUrl);
        cardCatalogConfirmPreviewUrl = null;
      }
      cardCatalogPendingEntry = null;
      showCardCatalogView(cardCatalogFormView);
    }

    if (openCardCatalogForm) {
      openCardCatalogForm.addEventListener('click', () => {
        clearCardCatalogForm();
        cardCatalogOverlay.classList.add('visible');
      });
    }
    if (cardCatalogCancel) cardCatalogCancel.addEventListener('click', () => cardCatalogOverlay.classList.remove('visible'));

    if (cardCatalogSubmit) {
      cardCatalogSubmit.addEventListener('click', () => {
        const name = cardCatalogNameInput.value.trim();
        if (!name) { cardCatalogNameInput.reportValidity(); return; }
        const file = cardCatalogImageFileInput.files && cardCatalogImageFileInput.files[0];
        if (!file) { cardCatalogImageFileInput.reportValidity(); return; }

        const category = cardCatalogCategoryInput.value.trim();
        const shopName = cardCatalogShopInput.value.trim().toUpperCase();
        const cb = cardCatalogCbInput.value.trim();
        const size = cardCatalogSizeInput.value.trim();
        const submittedBy = cardCatalogWhoInput.value.trim();
        const description = cardCatalogDescriptionInput.value.trim();
        cardCatalogPendingEntry = { name, category, shopName, cb, size, submittedBy, description, file };

        if (cardCatalogConfirmPreviewUrl) URL.revokeObjectURL(cardCatalogConfirmPreviewUrl);
        cardCatalogConfirmPreviewUrl = URL.createObjectURL(file);
        const rows = [
          ['Name', name],
          ['Kategorie', category],
          ['Shop', shopName],
          ['CB', cb],
          ['Größe', size],
          ['Wer trägt ein', submittedBy],
          ['Beschreibung', description]
        ].filter(([, value]) => value);
        cardCatalogConfirmSummary.innerHTML = `
          <img src="${cardCatalogConfirmPreviewUrl}" alt="" class="cardcatalog-confirm-image">
          <dl>${rows.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>
        `;
        showCardCatalogView(cardCatalogConfirmView);
      });
    }

    if (cardCatalogConfirmBack) {
      cardCatalogConfirmBack.addEventListener('click', () => showCardCatalogView(cardCatalogFormView));
    }

    if (cardCatalogConfirmYes) {
      cardCatalogConfirmYes.addEventListener('click', () => {
        if (!cardCatalogPendingEntry) return;
        const cooldown = bkmpSubmitCooldownSecondsLeft('cardcatalog');
        if (cooldown > 0) { alert(`Bitte warte noch ${cooldown} Sekunde(n), bevor du erneut einreichst.`); return; }
        const { name, category, shopName, cb, size, submittedBy, description, file } = cardCatalogPendingEntry;

        cardCatalogConfirmYes.disabled = true;
        cardCatalogConfirmYes.textContent = 'Wird gespeichert...';

        function resetBtn() {
          cardCatalogConfirmYes.disabled = false;
          cardCatalogConfirmYes.textContent = 'Ja, einreichen';
        }

        bkmpCompressImageFile(file).then(image => {
          bkmpSubmitViaApi('card_catalog', { name, category, shop_name: shopName, cb, size, submitted_by: submittedBy, description }, image).then(() => {
            bkmpStartSubmitCooldown('cardcatalog');
            resetBtn();
            clearCardCatalogForm();
            showCardCatalogView(cardCatalogSuccessView);
          }).catch(e => {
            console.error('Karte konnte nicht gespeichert werden.', e);
            resetBtn();
            alert('Die Karte konnte nicht gespeichert werden: ' + (e && e.message || e) + '\n\nBitte versuche es erneut oder mit einem anderen Bild.');
          });
        }).catch(() => {
          resetBtn();
          alert('Das Bild konnte nicht gelesen werden. Bitte versuche es mit einer anderen Datei erneut.');
        });
      });
    }

    if (cardCatalogSuccessClose) {
      cardCatalogSuccessClose.addEventListener('click', () => cardCatalogOverlay.classList.remove('visible'));
    }

    /* ---------------- Kartenverkaufs-Anfrage ---------------- */
    const cardSaleRequestOverlay = document.getElementById('cardSaleRequestOverlay');
    const openCardSaleRequestForm = document.getElementById('openCardSaleRequestForm');
    const cardSaleRequestCancel = document.getElementById('cardSaleRequestCancel');
    const cardSaleRequestSubmit = document.getElementById('cardSaleRequestSubmit');
    const cardSaleRequestNameInput = document.getElementById('cardSaleRequestName');
    const cardSaleRequestDiscordInput = document.getElementById('cardSaleRequestDiscord');
    const cardSaleRequestImageFileInput = document.getElementById('cardSaleRequestImageFile');
    const cardSaleRequestInfoRead = document.getElementById('cardSaleRequestInfoRead');
    const cardSaleRequestFormView = document.getElementById('cardSaleRequestFormView');
    const cardSaleRequestSuccessView = document.getElementById('cardSaleRequestSuccessView');
    const cardSaleRequestSuccessClose = document.getElementById('cardSaleRequestSuccessClose');
    const cardSaleRequestLoginHint = document.getElementById('cardSaleRequestLoginHint');

    function clearCardSaleRequestForm() {
      cardSaleRequestNameInput.value = typeof bkmpGetMcName === 'function' ? bkmpGetMcName() : '';
      cardSaleRequestDiscordInput.value = '';
      cardSaleRequestImageFileInput.value = '';
      cardSaleRequestInfoRead.checked = false;
      if (cardSaleRequestFormView) cardSaleRequestFormView.style.display = '';
      if (cardSaleRequestSuccessView) cardSaleRequestSuccessView.style.display = 'none';
    }

    /* Nutzerwunsch (01.09.2026): Login bleibt optional, aber der Absender
       soll klar sehen, ob seine Karte automatisch zugeordnet wird. Reine
       Anzeige - die eigentliche Zuordnung passiert unabhaengig davon
       serverseitig ueber den Access-Token im Submit-Handler weiter unten
       (nie ueber diesen Text/eine Client-Behauptung). */
    function updateCardSaleRequestLoginHint() {
      if (!cardSaleRequestLoginHint) return;
      const client = typeof bkmpGetPlayerAuthClient === 'function' ? bkmpGetPlayerAuthClient() : null;
      if (!client) { cardSaleRequestLoginHint.textContent = ''; return; }
      client.auth.getSession().then(({ data }) => {
        const user = data && data.session && data.session.user;
        if (user) {
          const name = (typeof bkmpGetMcName === 'function' && bkmpGetMcName()) || 'dir';
          cardSaleRequestLoginHint.innerHTML = `Du bist als <strong>${escapeHtml(name)}</strong> eingeloggt. Deine Karte wird automatisch deinem Verkäuferkonto zugeordnet.`;
          cardSaleRequestLoginHint.classList.add('is-logged-in');
        } else {
          cardSaleRequestLoginHint.textContent = 'Du kannst die Karte auch ohne Login einreichen. Für das persönliche Verkäufer-Dashboard muss sie anschließend deinem Account zugeordnet werden.';
          cardSaleRequestLoginHint.classList.remove('is-logged-in');
        }
      }).catch(() => { cardSaleRequestLoginHint.textContent = ''; });
    }

    if (openCardSaleRequestForm) {
      openCardSaleRequestForm.addEventListener('click', () => {
        clearCardSaleRequestForm();
        updateCardSaleRequestLoginHint();
        cardSaleRequestOverlay.classList.add('visible');
      });
    }
    if (cardSaleRequestCancel) cardSaleRequestCancel.addEventListener('click', () => cardSaleRequestOverlay.classList.remove('visible'));
    if (cardSaleRequestSuccessClose) cardSaleRequestSuccessClose.addEventListener('click', () => cardSaleRequestOverlay.classList.remove('visible'));

    if (cardSaleRequestSubmit) {
      cardSaleRequestSubmit.addEventListener('click', () => {
        const name = cardSaleRequestNameInput.value.trim();
        if (!name) { cardSaleRequestNameInput.reportValidity(); return; }
        const file = cardSaleRequestImageFileInput.files && cardSaleRequestImageFileInput.files[0];
        if (!file) { cardSaleRequestImageFileInput.reportValidity(); return; }
        if (!cardSaleRequestInfoRead.checked) { cardSaleRequestInfoRead.reportValidity(); return; }
        const cooldown = bkmpSubmitCooldownSecondsLeft('cardsalerequest');
        if (cooldown > 0) { alert(`Bitte warte noch ${cooldown} Sekunde(n), bevor du erneut einreichst.`); return; }
        const discord = cardSaleRequestDiscordInput.value.trim();

        cardSaleRequestSubmit.disabled = true;
        cardSaleRequestSubmit.textContent = 'Wird gesendet...';
        function resetBtn() {
          cardSaleRequestSubmit.disabled = false;
          cardSaleRequestSubmit.textContent = 'Anfrage senden';
        }

        bkmpCompressImageFile(file).then(image => {
          /* Login bleibt optional (Nutzerwunsch) - existiert eine Spieler-
             Session, wird ihr Access-Token einfach mitgeschickt, damit
             api/submit-entry.js die Karte serverseitig automatisch dem
             richtigen Verkaeuferkonto zuordnen kann (verifyPlayerAccessToken()
             dort). Ein fehlgeschlagener Token-Abruf blockiert die Einreichung
             NIE - dann laeuft sie einfach wie bisher komplett anonym weiter. */
          const authClient = typeof bkmpGetPlayerAuthClient === 'function' ? bkmpGetPlayerAuthClient() : null;
          const tokenPromise = authClient
            ? authClient.auth.getSession().then(({ data }) => (data && data.session && data.session.access_token) || null).catch(() => null)
            : Promise.resolve(null);
          tokenPromise.then(token => {
            bkmpSubmitViaApi('card_sale_requests', { minecraft_name: name, discord }, image, token ? { playerAccessToken: token } : undefined).then(row => {
              bkmpStartSubmitCooldown('cardsalerequest');
              resetBtn();
              if (row && row.id && typeof bkmpAddPendingRequestId === 'function') bkmpAddPendingRequestId(BKMP_PENDING_CARD_SALE_KEY, row.id);
              if (cardSaleRequestFormView) cardSaleRequestFormView.style.display = 'none';
              if (cardSaleRequestSuccessView) cardSaleRequestSuccessView.style.display = '';
            }).catch(e => {
              console.error('Verkaufsanfrage konnte nicht gespeichert werden.', e);
              resetBtn();
              alert('Die Anfrage konnte nicht gesendet werden: ' + (e && e.message || e) + '\n\nBitte versuche es erneut oder mit einem anderen Bild.');
            });
          });
        }).catch(() => {
          resetBtn();
          alert('Das Bild konnte nicht gelesen werden. Bitte versuche es mit einer anderen Datei erneut.');
        });
      });
    }

    /* ---------------- PartnerShop-Einreichung ---------------- */
    const partnerShopOverlay = document.getElementById('partnerShopOverlay');
    const openPartnerShopForm = document.getElementById('openPartnerShopForm');
    const partnerShopCancel = document.getElementById('partnerShopCancel');
    const partnerShopSubmit = document.getElementById('partnerShopSubmit');
    const partnerShopNameInput = document.getElementById('partnerShopName');
    const partnerShopLocationInput = document.getElementById('partnerShopLocation');
    const partnerShopCategoryInput = document.getElementById('partnerShopCategory');
    const partnerShopCbInput = document.getElementById('partnerShopCb');
    const partnerShopWarpInput = document.getElementById('partnerShopWarp');
    const partnerShopDescriptionInput = document.getElementById('partnerShopDescription');
    const partnerShopLinkInput = document.getElementById('partnerShopLink');
    const partnerShopContactInput = document.getElementById('partnerShopContact');
    const partnerShopImageFileInput = document.getElementById('partnerShopImageFile');
    const partnerShopFormView = document.getElementById('partnerShopFormView');
    const partnerShopConfirmView = document.getElementById('partnerShopConfirmView');
    const partnerShopConfirmSummary = document.getElementById('partnerShopConfirmSummary');
    const partnerShopConfirmBack = document.getElementById('partnerShopConfirmBack');
    const partnerShopConfirmYes = document.getElementById('partnerShopConfirmYes');
    const partnerShopSuccessView = document.getElementById('partnerShopSuccessView');
    const partnerShopSuccessClose = document.getElementById('partnerShopSuccessClose');
    let partnerShopConfirmPreviewUrl = null;
    let partnerShopPendingEntry = null;

    function showPartnerShopView(view) {
      [partnerShopFormView, partnerShopConfirmView, partnerShopSuccessView].forEach(el => {
        if (el) el.style.display = el === view ? '' : 'none';
      });
    }

    function clearPartnerShopForm() {
      partnerShopNameInput.value = '';
      partnerShopLocationInput.value = '';
      partnerShopCategoryInput.value = '';
      if (partnerShopCbInput) partnerShopCbInput.value = '';
      if (partnerShopWarpInput) partnerShopWarpInput.value = '';
      partnerShopDescriptionInput.value = '';
      partnerShopLinkInput.value = '';
      partnerShopContactInput.value = '';
      partnerShopImageFileInput.value = '';
      if (partnerShopConfirmPreviewUrl) {
        URL.revokeObjectURL(partnerShopConfirmPreviewUrl);
        partnerShopConfirmPreviewUrl = null;
      }
      partnerShopPendingEntry = null;
      showPartnerShopView(partnerShopFormView);
    }

    /* 30.08.2026 (PartnerShop-Redesign) - die Seite hat jetzt ZWEI "Shop
       eintragen"-Knöpfe (Hero oben + CTA-Karte unten), beide sollen exakt
       denselben, bereits bestehenden Ablauf öffnen - deshalb aus dem
       ursprünglichen Klick-Handler herausgelöst statt dupliziert. */
    function openPartnerShopModal() {
      clearPartnerShopForm();
      partnerShopOverlay.classList.add('visible');
    }
    if (openPartnerShopForm) openPartnerShopForm.addEventListener('click', openPartnerShopModal);
    const partnerShopCtaBottom = document.getElementById('partnerShopCtaBottom');
    if (partnerShopCtaBottom) partnerShopCtaBottom.addEventListener('click', openPartnerShopModal);
    if (partnerShopCancel) partnerShopCancel.addEventListener('click', () => partnerShopOverlay.classList.remove('visible'));

    if (partnerShopSubmit) {
      partnerShopSubmit.addEventListener('click', () => {
        const name = partnerShopNameInput.value.trim();
        if (!name) { partnerShopNameInput.reportValidity(); return; }

        const location = partnerShopLocationInput.value.trim();
        const category = partnerShopCategoryInput.value.trim();
        const citybuild = partnerShopCbInput ? partnerShopCbInput.value.trim() : '';
        const shopWarp = partnerShopWarpInput ? partnerShopWarpInput.value.trim() : '';
        if (citybuild && !shopWarp) { partnerShopWarpInput.reportValidity(); return; }
        if (shopWarp && !citybuild) { partnerShopCbInput.reportValidity(); return; }
        const description = partnerShopDescriptionInput.value.trim();
        const link = partnerShopLinkInput.value.trim();
        const contact = partnerShopContactInput.value.trim();
        const file = partnerShopImageFileInput.files && partnerShopImageFileInput.files[0];
        partnerShopPendingEntry = { name, location, category, citybuild, shopWarp, description, link, contact, file };

        if (partnerShopConfirmPreviewUrl) URL.revokeObjectURL(partnerShopConfirmPreviewUrl);
        const rows = [
          ['Shopname', name],
          ['Server / Warp', location],
          ['Kategorie', category],
          ['Strukturierter Standort', citybuild && shopWarp ? `${citybuild} · ${shopWarp}` : ''],
          ['Beschreibung', description],
          ['Link', link],
          ['Kontakt', contact]
        ].filter(([, value]) => value);
        const imageHtml = file
          ? (() => { partnerShopConfirmPreviewUrl = URL.createObjectURL(file); return `<img src="${partnerShopConfirmPreviewUrl}" alt="" class="cardcatalog-confirm-image">`; })()
          : '';
        partnerShopConfirmSummary.innerHTML = `
          ${imageHtml}
          <dl>${rows.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>
        `;
        showPartnerShopView(partnerShopConfirmView);
      });
    }

    if (partnerShopConfirmBack) {
      partnerShopConfirmBack.addEventListener('click', () => showPartnerShopView(partnerShopFormView));
    }

    if (partnerShopConfirmYes) {
      partnerShopConfirmYes.addEventListener('click', () => {
        if (!partnerShopPendingEntry) return;
        const cooldown = bkmpSubmitCooldownSecondsLeft('partnershop');
        if (cooldown > 0) { alert(`Bitte warte noch ${cooldown} Sekunde(n), bevor du erneut einreichst.`); return; }
        const { name, location, category, citybuild, shopWarp, description, link, contact, file } = partnerShopPendingEntry;

        partnerShopConfirmYes.disabled = true;
        partnerShopConfirmYes.textContent = 'Wird gespeichert...';

        function resetBtn() {
          partnerShopConfirmYes.disabled = false;
          partnerShopConfirmYes.textContent = 'Ja, einreichen';
        }

        const readImage = file ? bkmpCompressImageFile(file) : Promise.resolve('');
        readImage.then(image => {
          // OPBK 1.1 PartnerShops-Update (13.09.2026): Login bleibt optional
          // (Abschnitt 22) - existiert eine Spieler-Session, wird ihr
          // Access-Token mitgeschickt, damit api/submit-entry.js die
          // owner_auth_user_id server-seitig setzen kann, identisches
          // Muster wie bei card_sale_requests oben.
          const authClient = typeof bkmpGetPlayerAuthClient === 'function' ? bkmpGetPlayerAuthClient() : null;
          const tokenPromise = authClient
            ? authClient.auth.getSession().then(({ data }) => (data && data.session && data.session.access_token) || null).catch(() => null)
            : Promise.resolve(null);
          const fields = { name, location, category, description, link, contact };
          if (citybuild && shopWarp) { fields.citybuilds = [citybuild]; fields.shopWarps = [shopWarp]; }
          tokenPromise.then(token => {
            bkmpSubmitViaApi('partner_shops', fields, image || null, token ? { playerAccessToken: token } : undefined).then(() => {
              bkmpStartSubmitCooldown('partnershop');
              resetBtn();
              clearPartnerShopForm();
              showPartnerShopView(partnerShopSuccessView);
            }).catch(e => {
              console.error('PartnerShop konnte nicht gespeichert werden.', e);
              resetBtn();
              alert('Der Shop konnte nicht gespeichert werden: ' + (e && e.message || e) + '\n\nBitte versuche es erneut.');
            });
          });
        }).catch(() => {
          resetBtn();
          alert('Das Bild konnte nicht gelesen werden. Bitte versuche es mit einer anderen Datei erneut.');
        });
      });
    }

    if (partnerShopSuccessClose) {
      partnerShopSuccessClose.addEventListener('click', () => partnerShopOverlay.classList.remove('visible'));
    }

    function renderFormattedNewsText(value) {
      let html = escapeHtml(value);
      html = html.replace(new RegExp('\\[b\\]([\\s\\S]*?)\\[/b\\]', 'gi'), '<strong>$1</strong>');
      html = html.replace(new RegExp('\\[i\\]([\\s\\S]*?)\\[/i\\]', 'gi'), '<em>$1</em>');
      html = html.replace(new RegExp('\\[color=(#[0-9a-fA-F]{3,6})\\]([\\s\\S]*?)\\[/color\\]', 'gi'), '<span style="color:$1">$2</span>');
      return html;
    }

    /* News */
    const newsFeed = document.getElementById('newsFeed');
    function renderNews() {
      if (data.news.length === 0) {
        newsFeed.innerHTML = '<p class="empty-hint">Noch keine Updates gepostet.</p>';
        if (typeof bkmpSyncNewsTabDot === 'function') bkmpSyncNewsTabDot();
        return;
      }
      const visibleNews = typeof bkmpDedupeUpdates === 'function' ? bkmpDedupeUpdates(data.news) : data.news;
      const sorted = [...visibleNews].sort((a, b) => (a.date < b.date ? 1 : -1));
      newsFeed.innerHTML = sorted.map(post => {
        const images = post.images && post.images.length ? post.images : (post.image ? [post.image] : []);
        const imageHtml = images.length ? `
          <div class="news-images count-${images.length}">
            ${images.map(img => `<img data-bkmp-img src="${img}" alt="" loading="lazy" decoding="async">`).join('')}
          </div>` : '';
        return `
          <article class="news-card">
            ${imageHtml}
            <div class="news-body">
              <div class="news-date">${escapeHtml(post.date)}</div>
              <div class="news-title">${escapeHtml(post.title)}</div>
              <div class="news-text">${renderFormattedNewsText(post.text)}</div>
            </div>
          </article>`;
      }).join('');
      if (window.bkmpEnhanceImages) window.bkmpEnhanceImages(newsFeed);
      if (typeof bkmpSyncNewsTabDot === 'function') bkmpSyncNewsTabDot();
    }
    renderNews();

    /* Kartenideen */
    const wishGrid = document.getElementById('wishGrid');
    /* Merkt sich die eigene Stimme (wishId -> 'like'/'dislike') des
       eingeloggten Accounts, geladen ueber loadMyWishVotes(). Bestimmt, ob
       die Like/Dislike-Buttons pro Kartenidee gesperrt gerendert werden -
       die eigentliche Durchsetzung des 1x-Limits passiert serverseitig
       (Unique-Constraint), das hier ist nur die passende Anzeige dazu. */
    let bkmpMyWishVotes = {};
    async function bkmpRefreshMyWishVotes() {
      bkmpMyWishVotes = typeof loadMyWishVotes === 'function' ? await loadMyWishVotes().catch(() => ({})) : {};
      renderWishes();
    }
    function renderWishes() {
      const approvedWishes = (Array.isArray(data.wishes) ? data.wishes : []).filter(w => !w.status || w.status === 'approved');
      if (approvedWishes.length === 0) {
        wishGrid.innerHTML = '<p class="empty-hint">Noch keine Kartenideen eingereicht — sei der/die Erste!</p>';
        return;
      }
      wishGrid.innerHTML = [...approvedWishes].reverse().map(w => {
        const myVote = bkmpMyWishVotes[w.id] || '';
        const voted = Boolean(myVote);
        return `
        <article class="wish-card" data-wish-id="${w.id}">
          <button class="wish-image-btn" type="button" data-action="open" data-bkmp-image-wrap data-empty-label="Kein Bild" aria-label="Kartenidee von ${escapeHtml(w.name)} gross ansehen">
            ${w.image ? `<img data-bkmp-img src="${w.image}" alt="Kartenidee von ${escapeHtml(w.name)}" loading="lazy" decoding="async">` : '<span class="wish-image-empty">Kein Bild</span>'}
          </button>
          <div class="wish-card-body">
            <div class="wish-name">${escapeHtml(w.name)}</div>
            <div class="wish-card-actions">
              <button type="button" class="wish-vote wish-like ${myVote === 'like' ? 'is-voted' : ''}" data-action="like" ${voted ? 'disabled' : ''}>Like <span>${Number(w.likes || 0)}</span></button>
              <button type="button" class="wish-vote wish-dislike ${myVote === 'dislike' ? 'is-voted' : ''}" data-action="dislike" ${voted ? 'disabled' : ''}>Dislike <span>${Number(w.dislikes || 0)}</span></button>
            </div>
          </div>
        </article>
      `;
      }).join('');
      if (window.bkmpEnhanceImages) window.bkmpEnhanceImages(wishGrid);
    }
    renderWishes();

    const wishOverlay = document.getElementById('wishOverlay');
    const wishDetailOverlay = document.getElementById('wishDetailOverlay');
    const wishDetailClose = document.getElementById('wishDetailClose');
    const wishDetailImage = document.getElementById('wishDetailImage');
    const wishDetailName = document.getElementById('wishDetailName');
    const openWishForm = document.getElementById('openWishForm');
    const wishCancel = document.getElementById('wishCancel');
    const wishSubmit = document.getElementById('wishSubmit');
    const wishName = document.getElementById('wishName');
    const wishImageFile = document.getElementById('wishImageFile');
    const wishFormView = document.getElementById('wishFormView');
    const wishSuccessView = document.getElementById('wishSuccessView');
    const wishSuccessClose = document.getElementById('wishSuccessClose');

    function resetWishForm() {
      /* Vorausgefuellt mit dem eingeloggten Namen statt leer - vorher war
         dieses Feld reiner Freitext ohne Bezug zum Account, wodurch ein
         Tippfehler/anderer Name als beim Login die "Wunschfan"-Erfolge
         (die per exaktem Namensvergleich zaehlen) stillschweigend nie
         mitgezaehlt hat, selbst nach Admin-Bestaetigung. */
      wishName.value = typeof bkmpGetMcName === 'function' ? bkmpGetMcName() : '';
      wishImageFile.value = '';
      wishFormView.style.display = '';
      wishSuccessView.style.display = 'none';
    }

    openWishForm.addEventListener('click', () => {
      resetWishForm();
      wishOverlay.classList.add('visible');
    });
    wishCancel.addEventListener('click', () => wishOverlay.classList.remove('visible'));
    if (wishSuccessClose) wishSuccessClose.addEventListener('click', () => wishOverlay.classList.remove('visible'));
    wishDetailClose.addEventListener('click', () => wishDetailOverlay.classList.remove('visible'));
    wishDetailOverlay.addEventListener('click', e => {
      if (e.target === wishDetailOverlay) wishDetailOverlay.classList.remove('visible');
    });

    function openWishDetail(wish) {
      wishDetailImage.src = wish.image;
      wishDetailImage.alt = 'Kartenidee von ' + wish.name;
      wishDetailName.textContent = wish.name;
      wishDetailOverlay.classList.add('visible');
    }

    function updateWishLocal(updatedWish) {
      data.wishes = data.wishes.map(item => item.id === updatedWish.id ? updatedWish : item);
      bkmpSaveData(data);
      renderWishes();
    }

    wishGrid.addEventListener('click', e => {
      const actionElement = e.target.closest('[data-action]');
      if (!actionElement) return;
      const card = e.target.closest('.wish-card');
      if (!card) return;
      const wish = data.wishes.find(item => String(item.id) === String(card.dataset.wishId));
      if (!wish) return;
      const action = actionElement.dataset.action;

      if (action === 'open') {
        openWishDetail(wish);
        return;
      }

      if (action === 'like' || action === 'dislike') {
        /* Abstimmen braucht einen echten Account (wish_votes ist per
           auth_user_id begrenzt, siehe supabase-wish-votes-schema.sql) -
           ohne Login gibt's nichts zum Verknuepfen, stattdessen oeffnet
           sich das Login/Registrieren-Fenster. */
        if (!bkmpGetMcName()) {
          mcAuthResetForm();
          mcNameOverlay.classList.add('visible');
          return;
        }
        if (bkmpMyWishVotes[wish.id] || String(wish.id).startsWith('wish-')) return;

        const column = action === 'dislike' ? 'dislikes' : 'likes';
        const localWish = { ...wish, [column]: Number(wish[column] || 0) + 1 };
        bkmpMyWishVotes = { ...bkmpMyWishVotes, [wish.id]: action };
        updateWishLocal(localWish);

        if (typeof voteWish === 'function') {
          voteWish(wish.id, action).then(updated => {
            if (updated) updateWishLocal(updated);
          }).catch(err => {
            if (err && err.message === 'already_voted') {
              bkmpRefreshMyWishVotes();
              return;
            }
            console.warn('Supabase konnte Bewertung nicht speichern.', err);
            const revertedVotes = { ...bkmpMyWishVotes };
            delete revertedVotes[wish.id];
            bkmpMyWishVotes = revertedVotes;
            updateWishLocal(wish);
          });
        }
      }
    });

    wishSubmit.addEventListener('click', () => {
      const name = wishName.value.trim();
      const file = wishImageFile.files && wishImageFile.files[0];
      if (!name || !file) {
        alert('Bitte gib deinen Namen an und wähle ein PNG-Bild aus.');
        return;
      }
      const cooldown = bkmpSubmitCooldownSecondsLeft('wish');
      if (cooldown > 0) { alert(`Bitte warte noch ${cooldown} Sekunde(n), bevor du erneut einreichst.`); return; }

      wishSubmit.disabled = true;
      wishSubmit.textContent = 'Wird gespeichert...';

      function resetSubmitBtn() {
        wishSubmit.disabled = false;
        wishSubmit.textContent = 'Wunsch einreichen';
      }

      bkmpCompressImageFile(file).then(image => {
        bkmpSubmitViaApi('wishes', { name }, image).then(() => {
          bkmpStartSubmitCooldown('wish');
          resetSubmitBtn();
          wishFormView.style.display = 'none';
          wishSuccessView.style.display = '';
        }).catch(e => {
          console.error('Kartenidee konnte nicht gespeichert werden.', e);
          resetSubmitBtn();
          alert('Deine Kartenidee konnte nicht gespeichert werden: ' + (e && e.message || e) + '\n\nBitte versuche es erneut oder mit einem anderen Bild.');
        });
      }).catch(() => {
        resetSubmitBtn();
        alert('Das Bild konnte nicht gelesen werden. Bitte versuche es mit einer anderen PNG-Datei erneut.');
      });
    });

    /* ---------------- Feedback ---------------- */
    /* Eigene Zaehler pro Kategorie, fuer die Feedback-Erfolge/-Titel unten -
       gleiches Muster wie bkmpGetBonkCount: rein lokal auf diesem Geraet,
       NICHT aus der feedback-Tabelle gelesen (die ist per RLS admin-only,
       ein Spieler kann seine eigenen Eintraege dort gar nicht abfragen).
       Wird direkt beim erfolgreichen Absenden hochgezaehlt, unabhaengig
       davon, ob "anonym" gesendet wurde - die Anonymitaet betrifft nur den
       in der Nachricht gespeicherten Namen, nicht die eigene Erfolgs-
       Zaehlung auf diesem Geraet. */
    const BKMP_FEEDBACK_COUNT_PREFIX = 'bkmp-feedback-count-';
    function bkmpGetFeedbackCount(category) {
      try { return Number(localStorage.getItem(BKMP_FEEDBACK_COUNT_PREFIX + category) || 0); } catch (e) { return 0; }
    }
    function bkmpIncrementFeedbackCount(category) {
      const next = bkmpGetFeedbackCount(category) + 1;
      try { localStorage.setItem(BKMP_FEEDBACK_COUNT_PREFIX + category, String(next)); } catch (e) {}
      if (typeof renderAchievementBadge === 'function') renderAchievementBadge();
      return next;
    }

    const feedbackButton = document.getElementById('feedbackButton');
    const feedbackOverlay = document.getElementById('feedbackOverlay');
    const feedbackFormView = document.getElementById('feedbackFormView');
    const feedbackSuccessView = document.getElementById('feedbackSuccessView');
    const feedbackNameToggle = document.getElementById('feedbackNameToggle');
    const feedbackNameModeName = document.getElementById('feedbackNameModeName');
    const feedbackNameModeAnon = document.getElementById('feedbackNameModeAnon');
    const feedbackCategory = document.getElementById('feedbackCategory');
    const feedbackMessage = document.getElementById('feedbackMessage');
    const feedbackImageFile = document.getElementById('feedbackImageFile');
    const feedbackCancel = document.getElementById('feedbackCancel');
    const feedbackSubmit = document.getElementById('feedbackSubmit');
    const feedbackSuccessClose = document.getElementById('feedbackSuccessClose');

    function resetFeedbackForm() {
      const accountName = typeof bkmpGetMcName === 'function' ? bkmpGetMcName() : '';
      /* Ohne Account ergibt "Eigenen Ingame-Namen verwenden" keinen Sinn -
         dann bleibt nur Anonym, die Auswahl wird ausgeblendet statt einen
         leeren Namen zu erlauben. */
      if (feedbackNameToggle) feedbackNameToggle.style.display = accountName ? '' : 'none';
      if (feedbackNameModeName) feedbackNameModeName.checked = Boolean(accountName);
      if (feedbackNameModeAnon) feedbackNameModeAnon.checked = !accountName;
      if (feedbackCategory) feedbackCategory.value = 'idee';
      if (feedbackMessage) feedbackMessage.value = '';
      if (feedbackImageFile) feedbackImageFile.value = '';
      feedbackFormView.style.display = '';
      feedbackSuccessView.style.display = 'none';
    }

    if (feedbackButton) feedbackButton.addEventListener('click', () => {
      resetFeedbackForm();
      feedbackOverlay.classList.add('visible');
    });
    /* Bug-Fix 18.07.: zweiter Zugang direkt im Idle-Dorf-Fenster (siehe
       ausfuehrlichen Kommentar bei #idleDorfFeedbackBtn in index.html) -
       oeffnet denselben #feedbackOverlay ueber dieselbe resetFeedbackForm(),
       keine eigene Logik. */
    const idleDorfFeedbackBtn = document.getElementById('idleDorfFeedbackBtn');
    if (idleDorfFeedbackBtn) idleDorfFeedbackBtn.addEventListener('click', () => {
      resetFeedbackForm();
      feedbackOverlay.classList.add('visible');
    });
    if (feedbackCancel) feedbackCancel.addEventListener('click', () => feedbackOverlay.classList.remove('visible'));
    if (feedbackSuccessClose) feedbackSuccessClose.addEventListener('click', () => feedbackOverlay.classList.remove('visible'));

    if (feedbackSubmit) feedbackSubmit.addEventListener('click', () => {
      const message = feedbackMessage.value.trim();
      if (!message) {
        alert('Bitte schreib uns eine Nachricht.');
        return;
      }
      const cooldown = bkmpSubmitCooldownSecondsLeft('feedback');
      if (cooldown > 0) { alert(`Bitte warte noch ${cooldown} Sekunde(n), bevor du erneut sendest.`); return; }

      const accountName = typeof bkmpGetMcName === 'function' ? bkmpGetMcName() : '';
      const useOwnName = Boolean(feedbackNameModeName && feedbackNameModeName.checked && accountName);
      const name = useOwnName ? accountName : '';
      const category = feedbackCategory.value || 'sonstiges';
      const file = feedbackImageFile.files && feedbackImageFile.files[0];

      feedbackSubmit.disabled = true;
      feedbackSubmit.textContent = 'Wird gesendet...';

      function resetSubmitBtn() {
        feedbackSubmit.disabled = false;
        feedbackSubmit.textContent = 'Absenden';
      }

      function doSubmit(imageDataUrl) {
        bkmpSubmitViaApi('feedback', { name, category, message }, imageDataUrl || null).then(() => {
          bkmpStartSubmitCooldown('feedback');
          bkmpIncrementFeedbackCount(category);
          resetSubmitBtn();
          feedbackFormView.style.display = 'none';
          feedbackSuccessView.style.display = '';
        }).catch(e => {
          console.error('Feedback konnte nicht gesendet werden.', e);
          resetSubmitBtn();
          alert('Dein Feedback konnte nicht gesendet werden: ' + (e && e.message || e) + '\n\nBitte versuche es erneut.');
        });
      }

      if (file) {
        bkmpCompressImageFile(file).then(doSubmit).catch(() => {
          resetSubmitBtn();
          alert('Das Bild konnte nicht gelesen werden. Bitte versuche es mit einer anderen Datei erneut.');
        });
      } else {
        doSubmit(null);
      }
    });

    /* ---------------- Investoren-Anfrage ---------------- */
    const investorRequestOverlay = document.getElementById('investorRequestOverlay');
    const investorRequestFormView = document.getElementById('investorRequestFormView');
    const investorRequestSuccessView = document.getElementById('investorRequestSuccessView');
    const openInvestorRequestForm = document.getElementById('openInvestorRequestForm');
    const investorRequestCancel = document.getElementById('investorRequestCancel');
    const investorRequestClose = document.getElementById('investorRequestClose');
    const investorRequestSubmit = document.getElementById('investorRequestSubmit');
    const investorRequestName = document.getElementById('investorRequestName');
    const investorRequestMinecraftName = document.getElementById('investorRequestMinecraftName');
    const investorRequestAmount = document.getElementById('investorRequestAmount');
    const investorRequestPeriod = document.getElementById('investorRequestPeriod');
    const investorRequestAnonymous = document.getElementById('investorRequestAnonymous');
    const investorRequestSharePreview = document.getElementById('investorRequestSharePreview');

    function resetInvestorRequestForm() {
      investorRequestName.value = '';
      investorRequestMinecraftName.value = '';
      investorRequestAmount.value = '';
      investorRequestPeriod.value = '1';
      investorRequestAnonymous.checked = false;
      investorRequestSharePreview.textContent = '–';
      investorRequestFormView.style.display = '';
      investorRequestSuccessView.style.display = 'none';
    }

    function updateInvestorRequestSharePreview() {
      const amount = Number(investorRequestAmount.value);
      if (!investorRequestAmount.value || Number.isNaN(amount)) {
        investorRequestSharePreview.textContent = '–';
        return;
      }
      const clamped = Math.min(BKMP_INVESTOR_REQUEST_MAX, Math.max(BKMP_INVESTOR_REQUEST_MIN, amount));
      const share = bkmpCalcInvestorSharePercent(clamped);
      investorRequestSharePreview.textContent = share.toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' %';
    }

    if (investorRequestAmount) {
      investorRequestAmount.addEventListener('input', updateInvestorRequestSharePreview);
    }

    if (openInvestorRequestForm) {
      openInvestorRequestForm.addEventListener('click', () => {
        resetInvestorRequestForm();
        investorRequestOverlay.classList.add('visible');
      });
    }
    if (investorRequestCancel) investorRequestCancel.addEventListener('click', () => investorRequestOverlay.classList.remove('visible'));
    if (investorRequestClose) investorRequestClose.addEventListener('click', () => investorRequestOverlay.classList.remove('visible'));

    if (investorRequestSubmit) {
      investorRequestSubmit.addEventListener('click', () => {
        const name = investorRequestName.value.trim();
        if (!name) { investorRequestName.reportValidity(); return; }
        const amount = Number(investorRequestAmount.value);
        if (!investorRequestAmount.value || Number.isNaN(amount) || amount < BKMP_INVESTOR_REQUEST_MIN || amount > BKMP_INVESTOR_REQUEST_MAX) {
          investorRequestAmount.reportValidity();
          return;
        }
        const periodMonths = Number(investorRequestPeriod.value);
        const sharePercent = bkmpCalcInvestorSharePercent(amount);
        const minecraftName = investorRequestMinecraftName.value.trim();
        const anonymous = investorRequestAnonymous.checked;
        const request = { name, minecraftName, anonymous, amount, sharePercent, periodMonths };

        const cooldown = bkmpSubmitCooldownSecondsLeft('investorrequest');
        if (cooldown > 0) { alert(`Bitte warte noch ${cooldown} Sekunde(n), bevor du erneut einreichst.`); return; }

        investorRequestSubmit.disabled = true;
        investorRequestSubmit.textContent = 'Wird gesendet...';

        function resetSubmitBtn() {
          investorRequestSubmit.disabled = false;
          investorRequestSubmit.textContent = 'Anfrage senden';
        }

        if (typeof saveInvestorRequest === 'function' && bkmpGetSupabaseClient()) {
          saveInvestorRequest(request).then(id => {
            bkmpStartSubmitCooldown('investorrequest');
            resetSubmitBtn();
            if (id && typeof bkmpAddPendingRequestId === 'function') bkmpAddPendingRequestId(BKMP_PENDING_INVESTOR_KEY, id);
            investorRequestFormView.style.display = 'none';
            investorRequestSuccessView.style.display = '';
          }).catch(e => {
            console.error('Investoren-Anfrage konnte nicht gesendet werden.', e);
            resetSubmitBtn();
            alert('Deine Anfrage konnte nicht gesendet werden. Bitte versuche es später erneut.');
          });
        } else {
          resetSubmitBtn();
          alert('Deine Anfrage konnte gerade nicht gesendet werden, da keine Verbindung zur Datenbank besteht.');
        }
      });
    }

    /* ---------------- Anfrage-Entscheidung: 1x-Popup-Benachrichtigung (23.07.) ----------------
       Nutzerwunsch: Absender einer Kartenverkaufs-/Investoren-Anfrage sollen
       erfahren, ob bestätigt/abgelehnt wurde, sobald sie wieder auf der
       Seite sind - als einmaliges Popup. Beide Anfrage-Tabellen sind per
       RLS bewusst NICHT oeffentlich lesbar (nur is_active_admin(), siehe
       jeweilige *-schema.sql) und die Einreichung selbst ist komplett
       anonym (nur Minecraft-Name/Discord, kein Account) - es gibt also
       keinen Server-seitigen Weg, "wer bin ich" zu wissen. Stattdessen:
       die ID der eigenen Anfrage wird beim Einreichen lokal gemerkt (siehe
       bkmpAddPendingRequestId-Aufrufe an den beiden Einreichungs-Stellen
       oben), und bei jedem Seitenaufruf ueber eine enge, nur genau diese
       eine ID beantwortende RPC (get_card_sale_request_status/
       get_investor_request_status, siehe supabase.js + sql/20260723-
       request-decision-notify.sql) nachgefragt, ob inzwischen entschieden
       wurde. Rein client-seitig (localStorage) - ein anderes Geraet/ein
       geleerter Browser-Speicher kann die Benachrichtigung nicht mehr
       zustellen, dieselbe Einschraenkung wie bei jeder anonymen Anfrage
       ohne Account-Bindung. */
    const BKMP_PENDING_CARD_SALE_KEY = 'bkmp-pending-card-sale-requests';
    const BKMP_PENDING_INVESTOR_KEY = 'bkmp-pending-investor-requests';

    function bkmpGetPendingRequestIds(key) {
      try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { return []; }
    }
    function bkmpAddPendingRequestId(key, id) {
      if (!id) return;
      const ids = bkmpGetPendingRequestIds(key);
      if (ids.includes(id)) return;
      ids.push(id);
      try { localStorage.setItem(key, JSON.stringify(ids)); } catch (e) {}
    }
    function bkmpRemovePendingRequestId(key, id) {
      const ids = bkmpGetPendingRequestIds(key).filter(x => x !== id);
      try { localStorage.setItem(key, JSON.stringify(ids)); } catch (e) {}
    }

    /* Nacheinander statt gleichzeitig, falls ein Besucher mehrere offene
       Anfragen hatte, die alle in derselben Sitzung entschieden wurden. */
    let bkmpRequestDecisionQueue = [];
    function bkmpQueueRequestDecisionPopup(titleText, bodyText, kind) {
      bkmpRequestDecisionQueue.push({ titleText, bodyText, kind });
      if (bkmpRequestDecisionQueue.length === 1) bkmpShowNextRequestDecisionPopup();
    }
    function bkmpShowNextRequestDecisionPopup() {
      const next = bkmpRequestDecisionQueue[0];
      if (!next) return;
      bkmpShowRequestDecisionPopup(next.titleText, next.bodyText, next.kind);
    }
    function bkmpShowRequestDecisionPopup(titleText, bodyText, kind) {
      const domId = 'bkmpRequestDecision';
      const stale = document.getElementById(domId + 'Overlay');
      if (stale) stale.remove();
      const html = typeof bkmpUiModalHtml === 'function' ? bkmpUiModalHtml({
        id: domId,
        titleHtml: escapeHtml(titleText),
        bodyHtml: `<p style="white-space:pre-line; line-height:1.5;">${escapeHtml(bodyText)}</p>`,
        buttonsHtml: `<button type="button" class="btn-ja" id="${domId}CloseBtn">Verstanden</button>`,
        extraClass: kind === 'success' ? 'bkmp-request-decision-success' : 'bkmp-request-decision-rejected'
      }) : '';
      if (!html) return;
      document.body.insertAdjacentHTML('beforeend', html);
      const overlay = document.getElementById(domId + 'Overlay');
      if (!overlay) return;
      if (typeof bkmpUiTrapFocus === 'function') bkmpUiTrapFocus(overlay);
      requestAnimationFrame(() => overlay.classList.add('visible'));
      function close() {
        overlay.classList.remove('visible');
        setTimeout(() => overlay.remove(), 300);
        bkmpRequestDecisionQueue.shift();
        bkmpShowNextRequestDecisionPopup();
      }
      const closeBtn = document.getElementById(domId + 'CloseBtn');
      if (closeBtn) closeBtn.addEventListener('click', close);
      overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    }

    const BKMP_CARD_SALE_ACCEPT_TEXT = 'Deine Verkaufsanfrage wurde angenommen!\n\nPacke 10 Bundles zusammen und kontaktiere ChronoKora/ChronoYaksha Ingame.';
    const BKMP_CARD_SALE_REJECT_TEXT = 'Deine Verkaufsanfrage wurde leider abgelehnt.';
    const BKMP_INVESTOR_ACCEPT_TEXT = 'Deine Investoren-Anfrage wurde angenommen!\n\nZahle das Geld an ChronoKora/ChronoYaksha (CB1).';
    const BKMP_INVESTOR_REJECT_TEXT = 'Deine Investoren-Anfrage wurde leider abgelehnt.';

    async function bkmpCheckPendingRequestDecisions() {
      if (!bkmpGetSupabaseClient()) return;
      const cardIds = bkmpGetPendingRequestIds(BKMP_PENDING_CARD_SALE_KEY);
      for (const id of cardIds) {
        try {
          const status = typeof getCardSaleRequestStatus === 'function' ? await getCardSaleRequestStatus(id) : null;
          if (status === 'confirmed') {
            bkmpQueueRequestDecisionPopup('🎉 Verkaufsanfrage angenommen', BKMP_CARD_SALE_ACCEPT_TEXT, 'success');
            bkmpRemovePendingRequestId(BKMP_PENDING_CARD_SALE_KEY, id);
          } else if (status === 'rejected') {
            bkmpQueueRequestDecisionPopup('Verkaufsanfrage abgelehnt', BKMP_CARD_SALE_REJECT_TEXT, 'rejected');
            bkmpRemovePendingRequestId(BKMP_PENDING_CARD_SALE_KEY, id);
          }
        } catch (e) { console.warn('Status der Verkaufsanfrage konnte nicht geprüft werden.', e); }
      }
      const investorIds = bkmpGetPendingRequestIds(BKMP_PENDING_INVESTOR_KEY);
      for (const id of investorIds) {
        try {
          const result = typeof getInvestorRequestStatus === 'function' ? await getInvestorRequestStatus(id) : null;
          if (result && result.status === 'confirmed') {
            bkmpQueueRequestDecisionPopup('🎉 Investoren-Anfrage angenommen', BKMP_INVESTOR_ACCEPT_TEXT, 'success');
            bkmpRemovePendingRequestId(BKMP_PENDING_INVESTOR_KEY, id);
          } else if (result && result.status === 'rejected') {
            const text = result.rejectReason ? (BKMP_INVESTOR_REJECT_TEXT + '\n\nBegründung: ' + result.rejectReason) : BKMP_INVESTOR_REJECT_TEXT;
            bkmpQueueRequestDecisionPopup('Investoren-Anfrage abgelehnt', text, 'rejected');
            bkmpRemovePendingRequestId(BKMP_PENDING_INVESTOR_KEY, id);
          }
        } catch (e) { console.warn('Status der Investoren-Anfrage konnte nicht geprüft werden.', e); }
      }
    }

    /* ---------------- MC-Name Identity + Erfolge ---------------- */
    const BKMP_MC_NAME_KEY = 'bkmp-mc-name';
    const BKMP_TIME_SPENT_KEY = 'bkmp-time-spent-ms';
    const BKMP_EGGS_FOUND_KEY = 'bkmp-eggs-found';
    const BKMP_DAYS_VISITED_KEY = 'bkmp-days-visited';
    const BKMP_FLAGS_KEY = 'bkmp-flags';
    const BKMP_PANEL_OPENS_KEY = 'bkmp-panel-opens';

    function bkmpGetMcName() {
      try { return (localStorage.getItem(BKMP_MC_NAME_KEY) || '').trim(); } catch (e) { return ''; }
    }
    function bkmpSetMcName(name) {
      try { localStorage.setItem(BKMP_MC_NAME_KEY, name); } catch (e) {}
    }
    function bkmpGetEggsFound() {
      try { return JSON.parse(localStorage.getItem(BKMP_EGGS_FOUND_KEY) || '[]'); } catch (e) { return []; }
    }
    function bkmpMarkEggFound(id) {
      const found = bkmpGetEggsFound();
      if (found.includes(id)) return;
      found.push(id);
      try { localStorage.setItem(BKMP_EGGS_FOUND_KEY, JSON.stringify(found)); } catch (e) {}
      renderAchievementBadge();
    }
    function bkmpGetTimeSpentMinutes() {
      let ms = 0;
      try { ms = Number(localStorage.getItem(BKMP_TIME_SPENT_KEY) || 0); } catch (e) {}
      return Math.floor(ms / 60000);
    }
    function bkmpGetDaysVisited() {
      try { return JSON.parse(localStorage.getItem(BKMP_DAYS_VISITED_KEY) || '[]'); } catch (e) { return []; }
    }
    function bkmpTrackDayVisited() {
      const today = new Date().toISOString().slice(0, 10);
      const days = bkmpGetDaysVisited();
      if (days.includes(today)) return;
      days.push(today);
      try { localStorage.setItem(BKMP_DAYS_VISITED_KEY, JSON.stringify(days)); } catch (e) {}
    }
    function bkmpGetFlags() {
      try { return JSON.parse(localStorage.getItem(BKMP_FLAGS_KEY) || '{}'); } catch (e) { return {}; }
    }
    function bkmpSetFlag(name) {
      const flags = bkmpGetFlags();
      if (flags[name]) return;
      flags[name] = true;
      try { localStorage.setItem(BKMP_FLAGS_KEY, JSON.stringify(flags)); } catch (e) {}
    }
    /* Wie bkmpSetFlag, aber fuer beliebige Werte (Zahlen usw.) statt nur
       true/false - genutzt fuer den Schaf-Zitat-Streak (sheepStreakBest).
       flags wird schon komplett remote gesynct (siehe bkmpSyncPlayerStats/
       bkmpMergeRemoteStatsIntoLocal), also bekommt der Streak dadurch ohne
       eigene DB-Spalte/Sync-Code kostenlos Geraete-Uebergreifenheit. */
    function bkmpSetFlagValue(name, value) {
      const flags = bkmpGetFlags();
      flags[name] = value;
      try { localStorage.setItem(BKMP_FLAGS_KEY, JSON.stringify(flags)); } catch (e) {}
    }
    function bkmpLocalDateStr(d) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    function bkmpGetSheepStreakBest() {
      return Number(bkmpGetFlags().sheepStreakBest || 0);
    }
    /* Zaehlt einen Schaf-Klick fuer den taeglichen "Zitat des Tages"-Streak -
       nur wenn es lokal schon nach 12 Uhr ist UND heute noch nicht gezaehlt
       wurde (ein Klick pro Tag reicht/zaehlt). Ein ausgelassener Tag setzt
       den AKTUELLEN Streak auf 1 zurueck, der fuer Erfolge genutzte
       sheepStreakBest sinkt aber NIE - alle Erfolge auf dieser Seite werden
       live aus dem aktuellen Wert neu berechnet (siehe renderAchievementsPanel:
       a.check(ctx)), ein sinkender Wert wuerde also bereits freigeschaltete
       Erfolge optisch wieder sperren. */
    function bkmpTrackSheepQuoteClick() {
      const now = new Date();
      if (now.getHours() < 12) return;
      const today = bkmpLocalDateStr(now);
      const flags = bkmpGetFlags();
      if (flags.sheepLastQuoteDate === today) return;
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      const current = flags.sheepLastQuoteDate === bkmpLocalDateStr(yesterday) ? Number(flags.sheepStreakCurrent || 0) + 1 : 1;
      bkmpSetFlagValue('sheepStreakCurrent', current);
      bkmpSetFlagValue('sheepLastQuoteDate', today);
      if (current > Number(flags.sheepStreakBest || 0)) bkmpSetFlagValue('sheepStreakBest', current);
      if (typeof renderAchievementBadge === 'function') renderAchievementBadge();
    }
    function bkmpTrackTimeBasedFlags() {
      const now = new Date();
      const hour = now.getHours();
      const day = now.getDay();
      if (hour >= 0 && hour < 5) bkmpSetFlag('nightOwl');
      if (hour >= 5 && hour < 7) bkmpSetFlag('earlyBird');
      if (day === 6) bkmpSetFlag('visitedSaturday');
      if (day === 0) bkmpSetFlag('visitedSunday');
    }
    function bkmpTrackPanelOpen() {
      let count = 0;
      try { count = Number(localStorage.getItem(BKMP_PANEL_OPENS_KEY) || 0); } catch (e) {}
      count += 1;
      try { localStorage.setItem(BKMP_PANEL_OPENS_KEY, String(count)); } catch (e) {}
      return count;
    }
    function bkmpGetPanelOpens() {
      try { return Number(localStorage.getItem(BKMP_PANEL_OPENS_KEY) || 0); } catch (e) { return 0; }
    }

    let bkmpLastStatsSyncAt = 0;
    /* Architektur-Entscheidung (nach mehreren Einzelfall-Fixes, die immer
       wieder an NEUEN Aufrufstellen erneut auftraten): der 45s-Throttle
       gilt ab sofort NUR NOCH fuer "nichts Neues zu berichten"-Aufrufe
       (kleine Nebenfelder wie minutesSpent/panelOpens/bonkCount auffrischen).
       Sobald der frisch beim Server abgefragte Erfolge-Stand NIEDRIGER ist
       als das, was dieses Geraet gerade berechnet hat, wird SOFORT
       hochgeladen, egal wie lange der letzte Sync her ist - eine echte
       Korrektur/Verbesserung darf nie durch Throttling verzoegert werden.
       Vorher musste jede der drei Hintergrund-Ladequellen (Pluschies,
       Idle-Dorf, Raid-Statistiken) einzeln daran denken, ihren
       renderAchievementBadge()-Aufruf mit force=true zu markieren - das ist
       dreimal unabhaengig voneinander vergessen worden. Jetzt entscheidet
       die Funktion selbst anhand der Zahlen, nicht die Aufrufer. */
    async function bkmpSyncPlayerStats(unlockedCount, force) {
      const name = bkmpGetMcName();
      if (!name || typeof upsertPlayerStats !== 'function' || !bkmpGetSupabaseClient()) return null;
      let safeUnlockedCount = unlockedCount;
      let isRealImprovement = false;
      try {
        if (typeof loadPlayerAchievementsUnlockedByName === 'function') {
          const currentRemote = await loadPlayerAchievementsUnlockedByName(name);
          safeUnlockedCount = Math.max(unlockedCount, currentRemote);
          isRealImprovement = unlockedCount > currentRemote;
        }
      } catch (e) { /* Frisch-Check fehlgeschlagen - mit dem lokalen Wert weitermachen, normalem Throttle unterwerfen */ }
      const now = Date.now();
      if (!force && !isRealImprovement && now - bkmpLastStatsSyncAt < 45000) return null;
      bkmpLastStatsSyncAt = now;
      return upsertPlayerStats(name, {
        minutesSpent: bkmpGetTimeSpentMinutes(),
        achievementsUnlocked: safeUnlockedCount,
        eggsFound: bkmpGetEggsFound(),
        daysVisited: bkmpGetDaysVisited(),
        flags: bkmpGetFlags(),
        panelOpens: bkmpGetPanelOpens(),
        activeTitle: typeof bkmpGetActiveTitleName === 'function' ? bkmpGetActiveTitleName() : '',
        activeCosmetic: bkmpGetActiveCosmetic(),
        bonkCount: bkmpGetBonkCount(),
        activePlushie: typeof bkmpGetActivePlushie === 'function' ? bkmpGetActivePlushie() : '',
        achievementUnlocks: bkmpGetAchievementUnlockedAtMap()
      }).catch(e => console.warn('Konnte Erfolge/Zeit nicht mit dem Leaderboard synchronisieren.', e));
    }
    /* Erzwingt eine sofortige Synchronisierung ohne den 45s-Throttle -
       gebraucht vom Single-Session-Rauswurf, damit z.B. ein gerade erst
       gewaehlter Titel/Kosmetik nicht verloren geht, nur weil der letzte
       normale Sync noch keine 45s her ist. */
    async function bkmpSyncPlayerStatsNow() {
      const ctx = typeof bkmpAchievementContextWithMeta === 'function' ? bkmpAchievementContextWithMeta() : null;
      const unlockedCount = ctx ? BKMP_ACHIEVEMENTS.filter(a => bkmpAchievementUnlocked(a, ctx)).length : 0;
      return (await bkmpSyncPlayerStats(unlockedCount, true)) || Promise.resolve();
    }

    /* Beim Namen-Eintragen: bestehenden Fortschritt fuer diesen Namen von
       Supabase holen und mit dem lokalen Fortschritt zusammenfuehren, damit
       PC und Handy denselben Stand zeigen (nimmt jeweils das Bessere/mehr). */
    async function bkmpMergeRemoteStatsIntoLocal(name) {
      if (typeof loadPlayerStatsByName !== 'function' || !bkmpGetSupabaseClient()) return name;
      try {
        const remote = await loadPlayerStatsByName(name);
        if (!remote) return name;

        const localMinutes = bkmpGetTimeSpentMinutes();
        const mergedMinutes = Math.max(localMinutes, remote.minutesSpent || 0);
        try { localStorage.setItem(BKMP_TIME_SPENT_KEY, String(mergedMinutes * 60000)); } catch (e) {}

        const localEggs = bkmpGetEggsFound();
        const mergedEggs = [...new Set([...localEggs, ...(remote.eggsFound || [])])];
        try { localStorage.setItem(BKMP_EGGS_FOUND_KEY, JSON.stringify(mergedEggs)); } catch (e) {}

        const localDays = bkmpGetDaysVisited();
        const mergedDays = [...new Set([...localDays, ...(remote.daysVisited || [])])];
        try { localStorage.setItem(BKMP_DAYS_VISITED_KEY, JSON.stringify(mergedDays)); } catch (e) {}

        const localFlags = bkmpGetFlags();
        const mergedFlags = { ...localFlags, ...(remote.flags || {}) };
        /* sheepStreakBest ist ein monoton wachsender Zaehler wie bonkCount/
           panelOpens unten - "remote gewinnt" (siehe Zeile drueber) waere
           hier falsch, ein aelterer/niedrigerer Remote-Stand duerfte den
           lokal schon erreichten Bestwert nie herabsetzen. */
        mergedFlags.sheepStreakBest = Math.max(Number(localFlags.sheepStreakBest || 0), Number((remote.flags || {}).sheepStreakBest || 0));
        try { localStorage.setItem(BKMP_FLAGS_KEY, JSON.stringify(mergedFlags)); } catch (e) {}

        const mergedPanelOpens = Math.max(bkmpGetPanelOpens(), remote.panelOpens || 0);
        try { localStorage.setItem(BKMP_PANEL_OPENS_KEY, String(mergedPanelOpens)); } catch (e) {}

        const mergedBonkCount = Math.max(bkmpGetBonkCount(), remote.bonkCount || 0);
        bkmpSetBonkCount(mergedBonkCount);
        if (typeof bkmpUpdateBonkBadge === 'function') bkmpUpdateBonkBadge(mergedBonkCount);

        /* Zeitstempel zusammenfuehren: pro Erfolg gewinnt der FRUEHERE
           Zeitpunkt (das ist der echte Freischalt-Moment, egal auf welchem
           Geraet er zuerst erkannt wurde). */
        const localUnlockedAt = bkmpGetAchievementUnlockedAtMap();
        const remoteUnlockedAt = remote.achievementUnlocks || {};
        const mergedUnlockedAt = { ...localUnlockedAt };
        Object.keys(remoteUnlockedAt).forEach(id => {
          if (!mergedUnlockedAt[id] || new Date(remoteUnlockedAt[id]) < new Date(mergedUnlockedAt[id])) {
            mergedUnlockedAt[id] = remoteUnlockedAt[id];
          }
        });
        try { localStorage.setItem(BKMP_ACHIEVEMENTS_UNLOCKED_AT_KEY, JSON.stringify(mergedUnlockedAt)); } catch (e) {}

        /* Immer den Server-Stand uebernehmen (nicht nur wenn lokal noch
           nichts gewaehlt war) - vorher blieb ein Geraet, das schon MAL
           einen Titel/Kosmetik/Plushie gewaehlt hatte, fuer immer auf
           diesem alten Stand haengen, selbst wenn auf einem anderen Geraet
           laengst etwas Neues aktiviert wurde (siehe Screenshot-Report:
           PC zeigte "Der Geduldige", Handy weiterhin "Nachtschwärmer").
           Jetzt, wo per Single-Session (siehe bkmpClaimAndWatchSession)
           ohnehin immer nur ein Geraet gleichzeitig aktiv ist und dessen
           Stand beim Rauswurf zuverlaessig weggeschrieben wird (siehe
           bkmpSyncPlayerStatsNow), ist der Server-Stand hier vertrauenswuerdig
           genug, um bedenkenlos zu gewinnen. */
        if (remote.activeTitle) {
          const remoteTitle = BKMP_TITLES.find(t => t.name === remote.activeTitle);
          if (remoteTitle) { try { localStorage.setItem(BKMP_ACTIVE_TITLE_KEY, remoteTitle.id); } catch (e) {} }
        }

        if (remote.activeCosmetic) {
          const remoteCosmetic = BKMP_COSMETICS.find(c => c.id === remote.activeCosmetic);
          if (remoteCosmetic) { try { localStorage.setItem(BKMP_ACTIVE_COSMETIC_KEY, remoteCosmetic.id); } catch (e) {} }
        }

        if (remote.activePlushie) {
          const remotePlushie = BKMP_PLUSHIES.find(p => p.id === remote.activePlushie);
          if (remotePlushie) { try { localStorage.setItem(BKMP_ACTIVE_PLUSHIE_KEY, remotePlushie.id); } catch (e) {} }
        }

        return remote.name || name;
      } catch (e) {
        console.warn('Konnte bestehenden Fortschritt nicht laden.', e);
        return name;
      }
    }

    /* ---------------- Nur ein aktives Geraet gleichzeitig (siehe
       supabase-single-session.sql) ----------------
       Bei jedem Login/Session-Wiederherstellen beansprucht dieses Geraet
       eine frische, zufaellige Kennung (player_stats.active_session_token).
       Alle 20s wird geprueft, ob diese Kennung noch die aktuelle ist - falls
       inzwischen anderswo eingeloggt wurde, hat der Server eine NEUE
       Kennung, dieses Geraet erkennt den Unterschied und loggt sich selbst
       aus ("neuestes Login gewinnt", kein Blockieren des neuen Geraets). */
    /* Bug-Fix (Spieler-Meldung FlinkerBoy7289, 16.07.: "Ich werde die ganze
       Zeit ausgeloggt ohne dass ich Cookies loesche"): bkmpClaimAndWatchSession
       wurde bisher bei JEDEM Seiten-Laden aufgerufen, das eine bestehende
       Session wiederherstellt (nicht nur bei einem echten Neu-Login) - jeder
       Aufruf hat die geteilte player_stats.active_session_token-Spalte
       unbedingt ueberschrieben. Da die Player-Auth-Session in einem einzigen,
       browserweit geteilten localStorage-Schluessel liegt (siehe
       bkmpGetPlayerAuthClient), fuehrte JEDES zweite Tab/ein vom Betriebs-
       system neu geladenes Hintergrund-Tab desselben Geraets zu einem
       Wettlauf: beide beanspruchten abwechselnd dieselbe Kennung neu, das
       jeweils "verlierende" Tab erkannte die eigene (gerade ueberschriebene)
       Kennung als veraltet und warf sich selbst per GLOBALEM signOut() raus -
       das loescht die Session serverseitig UND im geteilten localStorage,
       reisst also auch andere, eigentlich noch gueltige Tabs mit. Jetzt: nur
       ein ECHTER Neu-Login (isNewLogin=true) beansprucht die Kennung serverseitig
       neu; eine reine Session-Wiederherstellung uebernimmt stattdessen die
       bereits lokal gemerkte eigene Kennung (bkmp-my-session-token, derselbe
       geteilte localStorage wie die Auth-Session selbst) - alle Tabs/Reloads
       desselben Geraets landen so auf derselben Kennung und stossen sich nie
       gegenseitig aus. Ein WIRKLICH anderes Geraet ueberschreibt die Server-
       Kennung weiterhin korrekt und loest den Rauswurf wie gewollt aus. */
    const BKMP_MY_SESSION_TOKEN_KEY = 'bkmp-my-session-token';
    function bkmpGetStoredSessionToken() {
      try { return localStorage.getItem(BKMP_MY_SESSION_TOKEN_KEY) || null; } catch (e) { return null; }
    }
    function bkmpSetStoredSessionToken(token) {
      try {
        if (token) localStorage.setItem(BKMP_MY_SESSION_TOKEN_KEY, token);
        else localStorage.removeItem(BKMP_MY_SESSION_TOKEN_KEY);
      } catch (e) {}
    }
    let bkmpMySessionToken = null;
    let bkmpSessionWatchInterval = null;
    function bkmpStopSessionWatch() {
      if (bkmpSessionWatchInterval) { window.clearInterval(bkmpSessionWatchInterval); bkmpSessionWatchInterval = null; }
      bkmpMySessionToken = null;
      bkmpSetStoredSessionToken(null);
    }
    async function bkmpClaimAndWatchSession(name, isNewLogin) {
      if (!name) return;
      try {
        if (isNewLogin || !bkmpGetStoredSessionToken()) {
          if (typeof claimActiveSession !== 'function') return;
          bkmpMySessionToken = await claimActiveSession(name);
          bkmpSetStoredSessionToken(bkmpMySessionToken);
        } else {
          bkmpMySessionToken = bkmpGetStoredSessionToken();
        }
      } catch (e) {
        console.warn('Sitzungs-Kennung konnte nicht gesetzt werden (Migration evtl. noch nicht ausgefuehrt).', e);
        return;
      }
      if (!bkmpMySessionToken) return;
      if (bkmpSessionWatchInterval) window.clearInterval(bkmpSessionWatchInterval);
      bkmpSessionWatchInterval = window.setInterval(async () => {
        if (!bkmpMySessionToken || typeof checkActiveSessionToken !== 'function') return;
        try {
          const currentToken = await checkActiveSessionToken(name);
          if (currentToken && currentToken !== bkmpMySessionToken) {
            bkmpStopSessionWatch();
            /* Vor dem Rauswurf noch offene Idle-Dorf-/Prestige-Speicherungen
               erzwingen - sonst koennten die letzten paar Sekunden Fortschritt
               (Debounce-Timer von 4s bzw. 1,5s) verloren gehen, weil die Seite
               gleich neu laedt. */
            try { if (typeof bkmpIdleFlushSyncNow === 'function') await bkmpIdleFlushSyncNow(); } catch (e2) {}
            try { if (typeof bkmpPrestigeFlushSyncNow === 'function') await bkmpPrestigeFlushSyncNow(); } catch (e2) {}
            try { await bkmpSyncPlayerStatsNow(); } catch (e2) {}
            alert('Du wurdest auf einem anderen Gerät angemeldet. Diese Sitzung wird jetzt beendet.');
            if (typeof bkmpGuildStopPresenceHeartbeat === 'function') bkmpGuildStopPresenceHeartbeat();
            try { await bkmpPlayerLogout(); } catch (e2) {}
            bkmpSetMcName('');
            window.location.reload();
          }
        } catch (e) { /* Netzwerkfehler beim Pruefen - naechster Versuch in 20s */ }
      }, 20000);
    }

    bkmpTrackDayVisited();
    bkmpTrackTimeBasedFlags();
    bkmpCheckPendingRequestDecisions();

    let bkmpTimeTrackStart = document.visibilityState === 'visible' ? Date.now() : null;
    function bkmpFlushTimeSpent() {
      if (bkmpTimeTrackStart === null) return;
      const elapsed = Date.now() - bkmpTimeTrackStart;
      let total = 0;
      try { total = Number(localStorage.getItem(BKMP_TIME_SPENT_KEY) || 0); } catch (e) {}
      total += elapsed;
      try { localStorage.setItem(BKMP_TIME_SPENT_KEY, String(total)); } catch (e) {}
      bkmpTimeTrackStart = Date.now();
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        bkmpFlushTimeSpent();
        bkmpTimeTrackStart = null;
      } else {
        bkmpTimeTrackStart = Date.now();
        bkmpTrackDayVisited();
        bkmpTrackTimeBasedFlags();
      }
    });
    window.addEventListener('beforeunload', bkmpFlushTimeSpent);
    window.setInterval(() => { bkmpFlushTimeSpent(); bkmpTrackTimeBasedFlags(); renderAchievementBadge(); }, 30000);

    function bkmpBuildAchievementContext() {
      const name = bkmpGetMcName().toLowerCase();
      const myCards = name ? (data.cardCatalog || []).filter(item => (item.submittedBy || '').trim().toLowerCase() === name) : [];
      const cardCount = myCards.length;
      const wishCount = name ? (data.wishes || []).filter(item => (item.name || '').trim().toLowerCase() === name).length : 0;
      const categoryDiversity = new Set(myCards.map(item => (item.category || '').trim().toLowerCase()).filter(Boolean)).size;
      const isInvestor = name ? (data.investors || []).some(inv => (inv.name || '').trim().toLowerCase() === name || (inv.minecraftName || '').trim().toLowerCase() === name) : false;
      const flags = bkmpGetFlags();
      /* Eigene, angenommene PartnerShops: owner_auth_user_id wird seit dem
         PartnerShops-Update (13.09.) bei Mod- UND eingeloggter Website-
         Einreichung serverseitig gesetzt (nie vom Client behauptet), die
         oeffentliche Liste enthaelt ohnehin nur angenommene Shops. */
      const ownShopsApproved = bkmpMyAchievementAuthUserId
        ? (Array.isArray(data.partnerShops) ? data.partnerShops : []).filter(s => s && s.ownerAuthUserId === bkmpMyAchievementAuthUserId && (s.status || 'approved') === 'approved').length
        : 0;
      return {
        hasName: Boolean(name),
        cardCount,
        modCardsApproved: bkmpMyModAchievementStats.modCardsApproved,
        modLinked: bkmpMyModAchievementStats.modLinked,
        ownShopsApproved,
        wishCount,
        categoryDiversity,
        minutesSpent: bkmpGetTimeSpentMinutes(),
        daysVisited: bkmpGetDaysVisited().length,
        eggsFound: bkmpGetEggsFound(),
        isInvestor,
        nightOwl: Boolean(flags.nightOwl),
        earlyBird: Boolean(flags.earlyBird),
        weekendBoth: Boolean(flags.visitedSaturday && flags.visitedSunday),
        panelOpens: bkmpGetPanelOpens(),
        derLiberFound: bkmpGetDerLiberFound().length,
        bonkCount: bkmpGetBonkCount(),
        ownedPlushies: bkmpOwnedPlushies,
        dailyEventWins: bkmpGetDailyEventWins(),
        wonGoldenHour: bkmpGetWonGoldenHour(),
        streamersClicked: bkmpGetStreamersClicked(),
        sheepStreak: bkmpGetSheepStreakBest(),
        feedbackLobCount: bkmpGetFeedbackCount('lob'),
        feedbackKritikCount: bkmpGetFeedbackCount('kritik'),
        feedbackIdeeCount: bkmpGetFeedbackCount('idee'),
        feedbackSonstigesCount: bkmpGetFeedbackCount('sonstiges'),
        jakeFeldfahrtHighscore: bkmpGetJakeFeldfahrtHighscore(),
        ...(typeof bkmpIdleGetAchievementContextFields === 'function' ? bkmpIdleGetAchievementContextFields() : {}),
        ...(typeof bkmpRaidGetAchievementContextFields === 'function' ? bkmpRaidGetAchievementContextFields() : {}),
        ...(typeof bkmpArenaGetAchievementContextFields === 'function' ? bkmpArenaGetAchievementContextFields() : {}),
        ...(typeof bkmpGuildGetAchievementContextFields === 'function' ? bkmpGuildGetAchievementContextFields() : {})
      };
    }
    /* Daily-Code-Event-Gewinne: lokal gecacht (wird bei Sieg gesetzt, siehe
       Daily-Event-Abschnitt weiter unten), fuer Titel/Erfolge nutzbar. */
    function bkmpGetDailyEventWins() {
      try { return Number(localStorage.getItem('bkmp-daily-event-wins') || 0); } catch (e) { return 0; }
    }
    function bkmpGetWonGoldenHour() {
      try { return localStorage.getItem('bkmp-won-golden-hour') === '1'; } catch (e) { return false; }
    }
    /* Welche Creator-Streams wurden schon mindestens einmal angeklickt
       (Twitch-Leiste oben ODER "Stream öffnen" im Live-Popup unten) - fuer
       den Erfolg "Stream von X angeschaut" pro Creator. */
    const BKMP_STREAMERS_CLICKED_KEY = 'bkmp-streamers-clicked';
    function bkmpGetStreamersClicked() {
      try { return JSON.parse(localStorage.getItem(BKMP_STREAMERS_CLICKED_KEY) || '[]'); } catch (e) { return []; }
    }
    function bkmpMarkStreamerClicked(id) {
      if (!id) return;
      const found = bkmpGetStreamersClicked();
      if (found.includes(id)) return;
      found.push(id);
      try { localStorage.setItem(BKMP_STREAMERS_CLICKED_KEY, JSON.stringify(found)); } catch (e) {}
      if (typeof renderAchievementBadge === 'function') renderAchievementBadge();
    }
    /* Jake's Feldfahrt (07.08.) - eigenstaendiges Minispiel (js/easter-eggs/
       jakes-feldfahrt.js), speichert seinen Bestwert rein lokal unter genau
       diesem Schluessel (siehe HIGHSCORE_KEY dort). Reiner Lesezugriff hier,
       kein Import/keine Abhaengigkeit in die andere Richtung. */
    function bkmpGetJakeFeldfahrtHighscore() {
      try {
        const raw = JSON.parse(localStorage.getItem('bkmp_jakes_feldfahrt_highscore_v1') || '{}');
        return Number(raw.highscore) || 0;
      } catch (e) { return 0; }
    }

    function bkmpTieredAchievements(idPrefix, category, metricKey, tiers, descFn) {
      return tiers.map(([n, title]) => ({
        id: `${idPrefix}_${n}`,
        category,
        title,
        desc: descFn(n),
        progress: ctx => [ctx[metricKey], n],
        check: ctx => ctx[metricKey] >= n
      }));
    }

    const BKMP_CARD_TIERS = [
      [1, 'Erste Karte'], [2, 'Zweite Karte'], [3, 'Dreifach'], [5, 'Kartenfan'], [10, 'Kartensammler'],
      [15, 'Kartenkenner'], [20, 'Kartenprofi'], [25, 'Viertelhundert'], [30, 'Kartenmeister'], [40, 'Fleißarbeit'],
      [50, 'Halbes Hundert'], [60, 'Unaufhaltsam'], [75, 'Dreiviertelhundert'], [100, 'Kartenlegende'],
      [125, 'Kartenwahnsinn'], [150, 'Anderthalbhundert'], [175, 'Fast am Ziel'], [200, 'Zweihundert'],
      [250, 'Viertel-Tausend'], [300, 'Dreihundert'], [350, '350er-Klub'], [400, 'Vierhundert'],
      [450, 'Fast 500'], [500, 'Kartengott']
    ];
    const BKMP_BONK_TIERS = [
      [1, 'Erster Bonk'], [2, 'Zweiter Bonk'], [5, 'Bonk-Fan'], [10, 'Bonk-Sammler'], [25, 'Bonk-Profi'],
      [50, 'Bonk-Meister'], [100, 'Bonk-Legende'], [250, 'Viertel-Tausend Bonks'], [500, 'Bonk-Gott'], [1000, 'Tausend Bonks'],
      [2500, 'Zweieinhalbtausend Bonks'], [5000, 'Fünftausend Bonks'], [10000, 'Zehntausend Bonks'], [25000, 'Fünfundzwanzigtausend Bonks'], [50000, 'Fünfzigtausend Bonks'],
      [75000, 'Fünfundsiebzigtausend Bonks'], [100000, 'Hunderttausend Bonks'], [150000, 'Anderthalbhunderttausend Bonks'], [200000, 'Zweihunderttausend Bonks'], [250000, 'Viertelmillion Bonks'],
      [300000, 'Dreihunderttausend Bonks'], [400000, 'Vierhunderttausend Bonks'], [500000, 'Halbe Million Bonks'], [600000, 'Sechshunderttausend Bonks'], [700000, 'Siebenhunderttausend Bonks'],
      [800000, 'Achthunderttausend Bonks'], [900000, 'Neunhunderttausend Bonks'], [950000, 'Fast geschafft'], [990000, 'Ganz knapp'], [1000000, 'Der ewige Bonker']
    ];
    const BKMP_WISH_TIERS = [
      [1, 'Erster Wunsch'], [2, 'Zweiter Wunsch'], [3, 'Dreifachwunsch'], [5, 'Wunschfan'], [10, 'Wunschsammler'],
      [15, 'Wunschkenner'], [20, 'Wunschprofi'], [25, 'Viertelhundert Wünsche'], [30, 'Wunschmeister'], [40, 'Fleißiger Wünscher'],
      [50, 'Halbes Hundert Wünsche'], [60, 'Unaufhaltsam'], [75, 'Dreiviertelhundert Wünsche'], [100, 'Wunschlegende'],
      [125, 'Wunschwahnsinn'], [150, 'Anderthalbhundert Wünsche'], [175, 'Fast am Ziel'], [200, 'Zweihundert Wünsche'],
      [250, 'Viertel-Tausend Wünsche'], [300, 'Dreihundert Wünsche'], [350, '350er-Klub'], [400, 'Vierhundert Wünsche'],
      [450, 'Fast 500 Wünsche'], [500, 'Wunschgott']
    ];
    const BKMP_TIME_TIERS = [
      [1, 'Erster Besuch'], [2, 'Zwei Minuten'], [5, 'Kurz reingeschaut'], [10, 'Stammgast'], [15, 'Viertelstunde'],
      [20, 'Zwanzig Minuten'], [30, 'Halbe Stunde'], [45, 'Fast eine Stunde'], [60, 'Wohnt hier jetzt'], [90, 'Anderthalb Stunden'],
      [120, 'Zwei Stunden'], [150, 'Zweieinhalb Stunden'], [180, 'Drei Stunden'], [240, 'Vier Stunden'], [300, 'Fünf Stunden'],
      [360, 'Sechs Stunden'], [480, 'Ein Arbeitstag'], [600, 'Zehn Stunden'], [720, 'Zwölf Stunden'],
      [900, 'Fünfzehn Stunden'], [1200, 'Zwanzig Stunden'], [1440, 'Ein voller Tag'], [1800, 'Dreißig Stunden'],
      [2400, 'Vierzig Stunden'], [3000, 'Fünfzig Stunden']
    ];
    const BKMP_DAYS_TIERS = [
      [1, 'Erster Tag'], [2, 'Zweiter Tag'], [3, 'Drei Tage'], [5, 'Fünf Tage'], [7, 'Eine Woche'], [10, 'Zehn Tage'],
      [14, 'Zwei Wochen'], [21, 'Drei Wochen'], [30, 'Ein Monat'], [45, 'Sechs Wochen'], [60, 'Zwei Monate'],
      [90, 'Ein Quartal'], [120, 'Vier Monate'], [180, 'Ein halbes Jahr'], [270, 'Neun Monate'], [365, 'Ein ganzes Jahr']
    ];
    /* Schaf-Zitat-Streak: 1x taeglich ab 12 Uhr aufs Schaf klicken (siehe
       bkmpTrackSheepQuoteClick). Titel bewusst suess/verspielt statt
       trocken "Tag N" - auf Nutzerwunsch ("Erstelle süße Titel"). */
    const BKMP_SHEEP_STREAK_TIERS = [
      [1, 'Erstes Määh'], [2, 'Zwei Määhs'], [3, 'Woll-Neuling'], [4, 'Schaf-Stammgast'],
      [5, 'Fünf-Tage-Fellfreund'], [6, 'Halbdutzend-Määher'], [7, 'Wochen-Schäfchen'],
      [8, 'Wolliger Wiederholungstäter'], [9, 'Fast-Zehn-Zottel'], [10, 'Zehn-Tage-Treue'],
      [15, 'Anderthalb Wochen wollig'], [30, 'Monats-Määhster'], [60, 'Zwei-Monats-Zottel'],
      [120, 'Vier-Monats-Fellnase'], [240, 'Achtmonatiger Wollversteher'], [365, 'Schafsweisheit des Jahres']
    ];
    /* Mod-Karteneinreichungen (02.10.2026): gezaehlt werden nur vom Team
       ANGENOMMENE Einreichungen aus der BK-Mod (card_submissions.status =
       'approved') - verhindert, dass reine Spam-Einreichungen Erfolge
       freischalten. */
    const BKMP_MOD_CARD_TIERS = [
      [1, 'Mod-Pionier'], [3, 'Kartenscout'], [10, 'Kartograf'], [25, 'Mod-Archivar'], [50, 'Weltvermesser']
    ];
    const BKMP_DIVERSITY_TIERS = [
      [1, 'Erste Kategorie'], [2, 'Zwei Kategorien'], [3, 'Drei Kategorien'], [4, 'Vier Kategorien'],
      [5, 'Fünf Kategorien'], [6, 'Sechs Kategorien'], [7, 'Sieben Kategorien'], [8, 'Alleskönner']
    ];
    const BKMP_META_TIERS = [
      [5, 'Erste Schritte'], [10, 'Zehn Erfolge'], [20, 'Zwanzig Erfolge'], [30, 'Dreißig Erfolge'], [40, 'Vierzig Erfolge'],
      [50, 'Fünfzig Erfolge'], [60, 'Sechzig Erfolge'], [70, 'Siebzig Erfolge'], [80, 'Achtzig Erfolge'], [90, 'Neunzig Erfolge'],
      [100, 'Hundert Erfolge'], [110, 'Hundertzehn Erfolge'], [120, 'Hundertzwanzig Erfolge'], [125, 'Fast alles']
    ];
    /* Feedback-Erfolge (5 pro Kategorie) - Schwellenwerte bewusst niedriger
       als bei Karten/Wuenschen, da Feedback per Cooldown (siehe
       bkmpSubmitCooldownSecondsLeft('feedback')) nur begrenzt oft am Stueck
       abgeschickt werden kann. */
    const BKMP_FEEDBACK_LOB_TIERS = [
      [1, 'Erstes Lob'], [3, 'Lob-Fan'], [5, 'Lobredner'], [10, 'Lob-Champion'], [20, 'Legende des Lobes']
    ];
    const BKMP_FEEDBACK_KRITIK_TIERS = [
      [1, 'Erste Kritik'], [3, 'Kritik-Fan'], [5, 'Kritiker'], [10, 'Kritik-Profi'], [20, 'Meister der Kritik']
    ];
    const BKMP_FEEDBACK_IDEE_TIERS = [
      [1, 'Erste Idee'], [3, 'Ideenreich'], [5, 'Ideengeber'], [10, 'Ideenmaschine'], [20, 'Erfinder-Legende']
    ];
    const BKMP_FEEDBACK_SONSTIGES_TIERS = [
      [1, 'Erste Nachricht'], [3, 'Vielschreiber'], [5, 'Kommunikativ'], [10, 'Vielredner'], [20, 'Feedback-Legende']
    ];

    /* 30.11.2026: Idle-Dorf offline - seine Erfolge leben als Archiv weiter
       (js/ui/bkmp-drachendorf-archiv.js). check() ist immer false, sichtbar
       "erreicht" sind sie nur ueber die gespeicherten Freischaltungen
       (bkmpAchievementUnlocked -> achievement_unlocks). Keine Popups, weil
       bkmpCheckForNewAchievementUnlocks() nur check() ansieht. */
    function bkmpBuildAchievementsList() {
      const archiv = (window.BKMP_DRACHENDORF_ARCHIV && window.BKMP_DRACHENDORF_ARCHIV.erfolge) || [];
      const archivIds = new Set(archiv.map(a => a.id));
      return [
        ...bkmpBuildAchievementsListBase().filter(a => !archivIds.has(a.id)),
        ...archiv.map(a => ({ id: a.id, category: '🐉 Drachendorf (Archiv)', title: a.name, desc: a.desc, archivBereich: a.bereich, archiv: true, check: () => false }))
      ];
    }
    /* Zahl fuer "X von Y": nicht mehr erreichbare Archiv-Erfolge zaehlen nicht mit. */
    function bkmpAchievementVisibleTotal(ctx) {
      return BKMP_ACHIEVEMENTS.filter(a => !a.archiv || bkmpAchievementUnlocked(a, ctx)).length;
    }
    function bkmpBuildAchievementsListBase() {
    return [
      { id: 'name_set', category: 'Sonstiges', title: 'Angekommen', desc: 'Trag deinen Minecraft-Namen ein.', check: ctx => ctx.hasName },
      ...bkmpTieredAchievements('card', 'Karten', 'cardCount', BKMP_CARD_TIERS, n => `Reiche ${n} Karte${n === 1 ? '' : 'n'} in der Kartendatenbank ein.`),
      ...bkmpTieredAchievements('wish', 'Kartenideen', 'wishCount', BKMP_WISH_TIERS, n => `Reiche ${n} Kartenidee${n === 1 ? '' : 'n'} ein.`),
      ...bkmpTieredAchievements('time', 'Zeit & Treue', 'minutesSpent', BKMP_TIME_TIERS, n => `Verbringe insgesamt ${n} Minute${n === 1 ? '' : 'n'} auf der Seite.`),
      ...bkmpTieredAchievements('days', 'Zeit & Treue', 'daysVisited', BKMP_DAYS_TIERS, n => `Besuche die Seite an ${n} verschiedenen Tagen.`),
      ...bkmpTieredAchievements('diversity', 'Vielfalt', 'categoryDiversity', BKMP_DIVERSITY_TIERS, n => `Reiche Karten in ${n} verschiedenen Kategorien ein.`),
      ...bkmpTieredAchievements('meta', 'Meilensteine', 'baseUnlockedCount', BKMP_META_TIERS, n => `Schalte ${n} andere Erfolge frei.`),
      ...bkmpTieredAchievements('bonk', 'Bonk', 'bonkCount', BKMP_BONK_TIERS, n => `Klicke ${n}x auf den Bonk-Button.`),
      ...bkmpTieredAchievements('feedback_lob', 'Feedback', 'feedbackLobCount', BKMP_FEEDBACK_LOB_TIERS, n => `Sende ${n} Feedback${n === 1 ? '' : 's'} der Kategorie "Lob".`),
      ...bkmpTieredAchievements('feedback_kritik', 'Feedback', 'feedbackKritikCount', BKMP_FEEDBACK_KRITIK_TIERS, n => `Sende ${n} Feedback${n === 1 ? '' : 's'} der Kategorie "Kritik".`),
      ...bkmpTieredAchievements('feedback_idee', 'Feedback', 'feedbackIdeeCount', BKMP_FEEDBACK_IDEE_TIERS, n => `Sende ${n} Feedback${n === 1 ? '' : 's'} der Kategorie "Idee".`),
      ...bkmpTieredAchievements('feedback_sonstiges', 'Feedback', 'feedbackSonstigesCount', BKMP_FEEDBACK_SONSTIGES_TIERS, n => `Sende ${n} Feedback${n === 1 ? '' : 's'} der Kategorie "Sonstiges".`),
      { id: 'egg_bkmp', category: 'Easter Eggs', title: '???', revealName: 'BKMP-Flüsterer', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Manche Namen tippt man öfter, als man denkt.', check: ctx => ctx.eggsFound.includes('bkmp') },
      { id: 'egg_konami', category: 'Easter Eggs', title: '???', revealName: 'Konami-Veteran', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Hoch, hoch, runter, runter... eine uralte Cheat-Tradition.', check: ctx => ctx.eggsFound.includes('konami') },
      { id: 'egg_fire', category: 'Easter Eggs', title: '???', revealName: 'Drachenbändiger', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Was fürchten Dörfer und Ritter gleichermaßen? Tipp es einfach.', check: ctx => ctx.eggsFound.includes('drache') },
      { id: 'egg_phil', category: 'Easter Eggs', title: '???', revealName: 'Phil-Fan', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Es gibt da diesen einen Bodybuilder in der Kartendatenbank...', check: ctx => ctx.eggsFound.includes('phil') },
      { id: 'egg_creeper', category: 'Easter Eggs', title: '???', revealName: 'Creeper-Entschärfer', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Sssss... ein sehr grünes, sehr explosives Minecraft-Wesen.', check: ctx => ctx.eggsFound.includes('creeper') },
      { id: 'egg_diamond', category: 'Easter Eggs', title: '???', revealName: 'Diamantenregen-Macher', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Klick oft und schnell auf das Banner ganz oben auf der Seite.', check: ctx => ctx.eggsFound.includes('diamond') },
      { id: 'egg_matrix', category: 'Easter Eggs', title: '???', revealName: 'Der Auserwählte', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Rot oder blau? Tipp den Namen eines berühmten Filmuniversums.', check: ctx => ctx.eggsFound.includes('matrix') },
      { id: 'egg_idle', category: 'Easter Eggs', title: '???', revealName: 'Schlummer-Entdecker', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Lass die Seite einfach mal ein paar Minuten in Ruhe.', check: ctx => ctx.eggsFound.includes('idle') },
      { id: 'egg_rainbow', category: 'Easter Eggs', title: '???', revealName: 'Regenbogen-Dreher', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Du wirst suchen müssen... oder drücken? Irgendwas Rundes auf der Seite dreht sich vielleicht gerne.', check: ctx => ctx.eggsFound.includes('rainbow') },
      { id: 'egg_derliber', category: 'Easter Eggs', title: '???', revealName: 'Liber-Jäger', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Suche 10 kleine Liber-Strichmännchen, versteckt auf der ganzen Website.', progress: ctx => [ctx.derLiberFound, 10], check: ctx => ctx.eggsFound.includes('derliber') },
      { id: 'egg_jannik', category: 'Easter Eggs', title: '???', revealName: 'Jannik der Hase', desc: 'Finde ein verstecktes Easter Egg.', revealDesc: 'Man sagt, irgendwo auf dieser Website hoppelt ein kleiner Hase herum. Herzlichen Glückwunsch – du hast ihn gefunden! 🥕', hint: 'Es heißt, irgendwo hoppelt ein kleiner Jannik Hase herum... Aber niemand weiß genau, wo.', check: ctx => ctx.eggsFound.includes('jannik') },
      { id: 'egg_adfree', category: 'Easter Eggs', title: '???', revealName: 'Hab kein Geld', desc: 'Finde ein verstecktes Easter Egg.', revealDesc: '99 Dollar gespart. Bester Deal überhaupt.', hint: 'Werbung nervt echt manchmal, oder?', check: ctx => ctx.eggsFound.includes('adfree') },
      { id: 'egg_sheep', category: 'Easter Eggs', title: '???', revealName: 'Schaf Zitate Flüsterer', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Jeden Tag werden wir bereichert damit!', check: ctx => ctx.eggsFound.includes('sheep') },
      { id: 'egg_penguin', category: 'Easter Eggs', title: '???', revealName: 'Pinguin-Fischer', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Nur bei Tageslicht versteckt sich im Schnee ein kleiner Freund mit Fisch-Appetit.', check: ctx => ctx.eggsFound.includes('penguin') },
      { id: 'egg_zerathor', category: 'Easter Eggs', title: '???', revealName: 'Boss-Wecker', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Tipp den Namen des Drachen, vor dem sich ganze Dörfer fürchten.', check: ctx => ctx.eggsFound.includes('zerathor') },
      { id: 'egg_mouseshake', category: 'Easter Eggs', title: '???', revealName: 'Maus-Schüttler', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Manchmal verliert man seinen Mauszeiger auf dem Bildschirm aus den Augen... wackle mal ganz wild hin und her.', check: ctx => ctx.eggsFound.includes('mouseshake') },
      { id: 'egg_rightclick', category: 'Easter Eggs', title: '???', revealName: 'Rechtsklick-Entdecker', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Was passiert wohl, wenn man dreimal schnell hintereinander die rechte Maustaste drückt?', check: ctx => ctx.eggsFound.includes('rightclick') },
      { id: 'egg_jakesfeldfahrt', category: 'Easter Eggs', title: '???', revealName: 'Feldfahrt-Entdecker', desc: 'Finde ein verstecktes Easter Egg.', hint: 'Ein kleiner Traktor irgendwo auf der Seite freut sich über mehrere schnelle Klicks.', check: ctx => ctx.eggsFound.includes('jakesfeldfahrt') },
      /* 19.08.2026, Nutzerauftrag ("Easter Egg Idee die komplett ausflippt",
         Feedback-Board-Inspiration DerJannikHase "Positiv-Modus"): 5x schnell
         auf die rote "Ausgaben"-Zahl auf der Investoren-Seite klicken - siehe
         triggerBkmpPositivmodus() weiter unten. Gleiches Muster wie
         egg_diamond (bkmpBannerClickCount/triggerBkmpDiamondRain). */
      { id: 'egg_positivmodus', category: 'Easter Eggs', title: '???', revealName: 'Realitätsverweigerer', desc: 'Finde ein verstecktes Easter Egg.', revealDesc: 'Rote Zahlen? Kenn ich nicht. 🙈', hint: 'Manche Zahlen auf der Investoren-Seite sind einfach zu rot. Klick fünfmal schnell drauf.', check: ctx => ctx.eggsFound.includes('positivmodus') },
      /* 02.10.2026: "/sw bk" tippen - siehe triggerBkmpSwbkTeleport(). */
      { id: 'egg_swbk', category: 'Easter Eggs', title: '???', revealName: 'Warp-Reisender', desc: 'Finde ein verstecktes Easter Egg.', revealDesc: 'Teleportation erfolgreich. Der Shop wartet schon auf dich. 🌀', hint: 'Wie kommt man ingame eigentlich zu uns? Probier den Befehl doch mal hier auf der Seite.', check: ctx => ctx.eggsFound.includes('swbk') },
      ...bkmpTieredAchievements('sheepstreak', 'Zeit & Treue', 'sheepStreak', BKMP_SHEEP_STREAK_TIERS, n => `Klicke ${n} Tag${n === 1 ? '' : 'e'} in Folge ab 12 Uhr auf unser Schaf für das Zitat des Tages.`),
      /* Zaehler 19 -> 20 (02.10.2026, egg_swbk dazu). Wer "Osterhase" schon
         hatte, behaelt ihn (sticky, bkmpAchievementUnlocked). */
      { id: 'egg_all', category: 'Easter Eggs', title: 'Osterhase', desc: 'Finde alle 20 versteckten Easter Eggs.', progress: ctx => [ctx.eggsFound.length, 20], check: ctx => ctx.eggsFound.length >= 20 },
      { id: 'combo_card_wish', category: 'Sonstiges', title: 'Vielseitig', desc: 'Reiche mindestens 1 Karte und 1 Kartenidee ein.', check: ctx => ctx.cardCount >= 1 && ctx.wishCount >= 1 },
      /* BK-Mod & Shops (02.10.2026, Nutzerwunsch "Mod Karten Einreichung ..
         und 1 Erfolg mit Reiche deinen Shop ein"). Alle drei brauchen einen
         Website-Login (Spieler-Session), siehe bkmpRefreshMyModAchievementStats(). */
      { id: 'mod_linked', category: 'BK-Mod & Shops', title: 'Verbunden', desc: 'Verbinde die BK-Mod mit deinem Website-Konto (Knopf „OPBK-Kartendatenbank-Mod verbinden“ oben auf der Seite).', check: ctx => ctx.modLinked },
      ...bkmpTieredAchievements('modcard', 'BK-Mod & Shops', 'modCardsApproved', BKMP_MOD_CARD_TIERS, n => `Reiche ${n} Karte${n === 1 ? '' : 'n'} direkt im Spiel über die BK-Mod ein, die vom Team angenommen ${n === 1 ? 'wird' : 'werden'}.`),
      { id: 'partnershop_own', category: 'BK-Mod & Shops', title: 'Ladenbesitzer', desc: 'Reiche deinen eigenen Shop als PartnerShop ein (eingeloggt auf der Website oder über die Mod) – sobald er angenommen ist, gehört der Erfolg dir.', check: ctx => ctx.ownShopsApproved >= 1 },
      { id: 'night_owl', category: 'Sonstiges', title: 'Nachteule', desc: 'Besuche die Seite zwischen 0 und 5 Uhr nachts.', check: ctx => ctx.nightOwl },
      { id: 'early_bird', category: 'Sonstiges', title: 'Frühaufsteher', desc: 'Besuche die Seite zwischen 5 und 7 Uhr morgens.', check: ctx => ctx.earlyBird },
      { id: 'weekend_warrior', category: 'Sonstiges', title: 'Wochenend-Grinder', desc: 'Besuche die Seite an einem Samstag und einem Sonntag.', check: ctx => ctx.weekendBoth },
      { id: 'investor_match', category: 'Sonstiges', title: 'Investor', desc: 'Dein Name taucht als echter Investor auf der Seite auf.', check: ctx => ctx.isInvestor },
      { id: 'panel_opener', category: 'Sonstiges', title: 'Erfolgs-Jäger', desc: 'Öffne dieses Erfolge-Fenster 10 Mal.', progress: ctx => [ctx.panelOpens, 10], check: ctx => ctx.panelOpens >= 10 },
      ...(Array.isArray(data.streamers) ? data.streamers : []).filter(s => s.countsForAchievement !== false).map(s => ({
        id: `streamer_watch_${s.id}`,
        category: 'Sonstiges',
        title: '???',
        revealName: `${s.name}-Fan`,
        desc: `Schau dir den Stream von ${s.name} an.`,
        check: ctx => ctx.streamersClicked.includes(s.id)
      })),
      { id: 'streamer_watch_all', category: 'Sonstiges', title: 'Streaming-Marathon', desc: 'Schau dir alle Creator-Streams mindestens einmal an.',
        progress: ctx => { const eligible = (Array.isArray(data.streamers) ? data.streamers : []).filter(s => s.countsForAchievement !== false); return [eligible.filter(s => ctx.streamersClicked.includes(s.id)).length, eligible.length]; },
        check: ctx => { const eligible = (Array.isArray(data.streamers) ? data.streamers : []).filter(s => s.countsForAchievement !== false); return eligible.length > 0 && eligible.every(s => ctx.streamersClicked.includes(s.id)); } },
      ...BKMP_PLUSHIES.map(p => ({
        id: `plushie_${p.id}`,
        category: 'Plüshies',
        title: '???? Plüshie',
        revealName: p.name,
        desc: 'Schalte diesen Plüshie per Code frei.',
        check: ctx => ctx.ownedPlushies.includes(p.id)
      })),
      { id: 'plushie_all', category: 'Plüshies', title: 'Besitze sie alle', desc: 'Schalte alle Plüshies frei.', progress: ctx => [ctx.ownedPlushies.length, BKMP_PLUSHIES.length], check: ctx => BKMP_PLUSHIES.length > 0 && BKMP_PLUSHIES.every(p => ctx.ownedPlushies.includes(p.id)) },
      /* Easter Egg: der Platzhalter-Text im Code-Einloese-Feld
         (#plushieCodeInput) ist kein Beispiel mehr, sondern ein echter,
         gueltiger Code - wer genau hinschaut und ihn einloest, bekommt
         diesen Erfolg extra (zusaetzlich zum normalen "plushie_kora"). */
      { id: 'kora_finder', category: 'Easter Eggs', title: 'Du kannst mich austricksen..', desc: 'Wo man überall Plüshi-Codes findet, verrückt oder?', check: ctx => ctx.ownedPlushies.includes('kora') },
      { id: 'daily_event_1', category: 'Plüshies', title: '???', revealName: 'Glücklicher Gewinner', desc: 'Gewinne ein Daily-Code-Event.', check: ctx => ctx.dailyEventWins >= 1 },
      { id: 'daily_event_5', category: 'Plüshies', title: '???', revealName: 'Serien-Gewinner', desc: 'Gewinne 5 Daily-Code-Events.', progress: ctx => [ctx.dailyEventWins, 5], check: ctx => ctx.dailyEventWins >= 5 },
      { id: 'daily_event_15', category: 'Plüshies', title: '???', revealName: 'Event-Champion', desc: 'Gewinne 15 Daily-Code-Events.', progress: ctx => [ctx.dailyEventWins, 15], check: ctx => ctx.dailyEventWins >= 15 },
      { id: 'golden_hour_win', category: 'Plüshies', title: '???', revealName: 'Der Auserwählte', desc: 'Gewinne den Code der Golden Hour als Erster.', check: ctx => ctx.wonGoldenHour },
      ...(Array.isArray(window.BKMP_IDLE_ACHIEVEMENTS_EXTRA) ? window.BKMP_IDLE_ACHIEVEMENTS_EXTRA : []),
      ...(Array.isArray(window.BKMP_IDLE_DRAGON_KILL_TIERS) ? bkmpTieredAchievements('idledragon', 'Idle Dorf', 'idleDragonKills', window.BKMP_IDLE_DRAGON_KILL_TIERS, n => `Besiege ${n} Drache${n === 1 ? '' : 'n'} im Idle Dorf.`) : []),
      ...(Array.isArray(window.BKMP_IDLE_LEVEL_TIERS) ? bkmpTieredAchievements('idlelevel', 'Idle Dorf', 'idleLevel', window.BKMP_IDLE_LEVEL_TIERS, n => `Erreiche Dorf-Level ${n} im Idle Dorf.`) : []),
      ...(Array.isArray(window.BKMP_IDLE_GOLD_TIERS) ? bkmpTieredAchievements('idlegold', 'Idle Dorf', 'idleGoldEarned', window.BKMP_IDLE_GOLD_TIERS, n => `Sammle insgesamt ${n} Gold im Idle Dorf.`) : []),
      ...(Array.isArray(window.BKMP_IDLE_SKILLPOINTS_TIERS) ? bkmpTieredAchievements('idleskill', 'Idle Dorf', 'idleSkillPointsSpent', window.BKMP_IDLE_SKILLPOINTS_TIERS, n => `Investiere ${n} Skillpunkte im Idle Dorf.`) : []),
      ...(Array.isArray(window.BKMP_IDLE_PRESTIGE_TIERS) ? bkmpTieredAchievements('idleprestige', 'Idle Dorf', 'idlePrestigeLevel', window.BKMP_IDLE_PRESTIGE_TIERS, n => `Steige ${n}x im Idle Dorf auf (Prestige).`) : []),
      ...(Array.isArray(window.BKMP_IDLE_TOWER_TIERS) ? bkmpTieredAchievements('idletower', 'Idle Dorf', 'idleTowerHighestWave', window.BKMP_IDLE_TOWER_TIERS, n => `Erreiche Stufe ${n} im Endlosen Turm.`) : []),
      { id: 'idle_dungeon_cleared', category: 'Idle Dorf', title: '???', revealName: 'Dungeon-Meister', desc: 'Meistere die Dungeon-Herausforderung auf der Schwierigkeit "Albtraum".', check: ctx => ctx.idleDungeonCleared },
      ...(Array.isArray(window.BKMP_RUNE_FUSE_SUCCESS_TIERS) ? bkmpTieredAchievements('runefuse', 'Runen', 'idleRuneFuseSuccesses', window.BKMP_RUNE_FUSE_SUCCESS_TIERS, n => `Verschmelze ${n} Rune${n === 1 ? '' : 'n'} erfolgreich.`) : []),
      ...(Array.isArray(window.BKMP_RUNE_FUSE_FAIL_TIERS) ? bkmpTieredAchievements('runefusefail', 'Runen', 'idleRuneFuseFailures', window.BKMP_RUNE_FUSE_FAIL_TIERS, n => `Erlebe ${n} fehlgeschlagene Runen-Verschmelzung${n === 1 ? '' : 'en'}.`) : []),
      ...(Array.isArray(window.BKMP_RUNE_UPGRADE_SUCCESS_TIERS) ? bkmpTieredAchievements('runeupgrade', 'Runen', 'idleRuneUpgradeSuccesses', window.BKMP_RUNE_UPGRADE_SUCCESS_TIERS, n => `Werte Runen ${n}x erfolgreich auf.`) : []),
      ...(Array.isArray(window.BKMP_RUNE_UPGRADE_FAIL_TIERS) ? bkmpTieredAchievements('runeupgradefail', 'Runen', 'idleRuneUpgradeFailures', window.BKMP_RUNE_UPGRADE_FAIL_TIERS, n => `Erlebe ${n} fehlgeschlagene Runen-Aufwertung${n === 1 ? '' : 'en'}.`) : []),
      ...(Array.isArray(window.BKMP_RAID_ACHIEVEMENTS_EXTRA) ? window.BKMP_RAID_ACHIEVEMENTS_EXTRA : []),
      ...(Array.isArray(window.BKMP_ARENA_ACHIEVEMENTS_EXTRA) ? window.BKMP_ARENA_ACHIEVEMENTS_EXTRA : []),
      ...(Array.isArray(window.BKMP_GUILD_ACHIEVEMENTS_EXTRA) ? window.BKMP_GUILD_ACHIEVEMENTS_EXTRA : []),
      /* Jake's Feldfahrt (07.08.) - Punkte-Meilensteine, Tabelle lebt in
         js/easter-eggs/jakes-feldfahrt.js (window.BKMP_JAKESFELDFAHRT_SCORE_TIERS,
         muss dafuer VOR dieser Datei laden, siehe Kommentar in index.html). */
      ...(Array.isArray(window.BKMP_JAKESFELDFAHRT_SCORE_TIERS) ? bkmpTieredAchievements('jakefeld', "Jake's Feldfahrt", 'jakeFeldfahrtHighscore', window.BKMP_JAKESFELDFAHRT_SCORE_TIERS, n => `Erreiche ${n.toLocaleString('de-DE')} Punkte in einer Runde von Jake's Feldfahrt.`) : [])
    ];
    }
    let BKMP_ACHIEVEMENTS = bkmpBuildAchievementsList();

    function bkmpAchievementContextWithMeta() {
      const ctx = bkmpBuildAchievementContext();
      ctx.baseUnlockedCount = BKMP_ACHIEVEMENTS.filter(a => a.category !== 'Meilensteine' && bkmpAchievementUnlocked(a, { ...ctx, baseUnlockedCount: 0 })).length;
      return ctx;
    }

    /* ---------------- Kosmetik: Namens-Effekte ---------------- */
    const BKMP_ACTIVE_COSMETIC_KEY = 'bkmp-active-cosmetic';
    const BKMP_COSMETICS = [
      { id: 'default', name: 'Automatisch', desc: 'Wird automatisch stärker, je mehr Erfolge du hast.', unlockAt: 0 },
      { id: 'shadow', name: 'Schatten', desc: 'Dezent und dunkel.', unlockAt: 5 },
      { id: 'gold', name: 'Gold-Glanz', desc: 'Klassisches Gold.', unlockAt: 8 },
      { id: 'ice', name: 'Eis-Blau', desc: 'Kühles Blau.', unlockAt: 15 },
      { id: 'glow', name: 'Gold-Glühen', desc: 'Gold mit Leuchten.', unlockAt: 25 },
      { id: 'matrix', name: 'Matrix-Grün', desc: 'Digitales Grün.', unlockAt: 40 },
      { id: 'fire', name: 'Feuer-Rahmen', desc: 'Nur für Drachenjäger.', unlockEgg: 'drache' },
      { id: 'dollar_prefix', name: 'Geld-Rahmen', desc: '💵 Für alle, die kein Geld haben.', unlockEgg: 'adfree' },
      { id: 'aurora', name: 'Aurora', desc: 'Wandernder Farbverlauf.', unlockAt: 60 },
      { id: 'royal', name: 'Königlich', desc: 'Violett & edel.', unlockAt: 100 },
      { id: 'rainbow', name: 'Regenbogen', desc: 'Nur für Drehscheiben-Entdecker.', unlockEgg: 'rainbow' },
      { id: 'bonk_bronze', name: 'Bonk-Bronze', desc: 'Für treue Boxer.', unlockAchievement: 'bonk_25' },
      { id: 'bonk_silver', name: 'Bonk-Silber', desc: 'Schon ordentlich geboxt.', unlockAchievement: 'bonk_500' },
      { id: 'bonk_gold', name: 'Bonk-Gold', desc: 'Ein wahrer Boxchampion.', unlockAchievement: 'bonk_10000' },
      { id: 'bonk_inferno', name: 'Bonk-Inferno', desc: 'Nur für die Unaufhaltsamen.', unlockAchievement: 'bonk_100000' },
      { id: 'bonk_legend', name: 'Bonk-Legende', desc: 'Der ultimative Bonker.', unlockAchievement: 'bonk_1000000' },
      { id: 'herzschlag', name: 'Herzschlag', desc: 'Pulsiert im Herzschlag-Rhythmus.', unlockAt: 12 },
      { id: 'gruenrot', name: 'Grün-Rot-Verlauf', desc: 'Wandelt sich von Grün zu Rot.', unlockAt: 20 },
      { id: 'toxic', name: 'Toxic-Grün', desc: 'Grelles, leuchtendes Grün.', unlockAt: 35 },
      { id: 'sonnenuntergang', name: 'Sonnenuntergang', desc: 'Orange, Pink und Violett.', unlockAt: 50 },
      { id: 'neonpink', name: 'Neon-Pink', desc: 'Leuchtendes Pink.', unlockAt: 70 },
      { id: 'galaxy', name: 'Galaxy', desc: 'Schimmernder Sternenverlauf.', unlockAt: 80 },
      { id: 'mitternacht', name: 'Mitternacht', desc: 'Tiefes Nachtblau.', unlockAt: 90 },
      /* BK-Mod & Shops (02.10.2026) - Minecraft-thematische Namens-Effekte
         mit kleinem Emoji-Praefix (gleiches ::before/::after-Muster wie der
         Geld-Rahmen), siehe .mc-cosmetic-redstone/-kartograf/-smaragd_haendler
         in style.css. */
      { id: 'redstone', name: 'Redstone-Signal', desc: '⚡ Pulsiert wie ein Redstone-Signal – für verbundene Mods.', unlockAchievement: 'mod_linked' },
      { id: 'kartograf', name: 'Kartografen-Tinte', desc: '🗺️ Pergament & Tinte – für Karten-Einreicher aus der Mod.', unlockAchievement: 'modcard_1' },
      { id: 'smaragd_haendler', name: 'Smaragd-Händler', desc: '🏪 Smaragdgrün wie ein echter Villager-Handel – für Shop-Besitzer.', unlockAchievement: 'partnershop_own' },
      { id: 'netherportal', name: 'Nether-Portal', desc: '🌀 Lila Portal-Wirbel – nur für Warp-Reisende.', unlockEgg: 'swbk' },
      ...(Array.isArray(window.BKMP_IDLE_COSMETICS) ? window.BKMP_IDLE_COSMETICS : [])
    ];
    function bkmpGetActiveCosmetic() {
      try { return localStorage.getItem(BKMP_ACTIVE_COSMETIC_KEY) || ''; } catch (e) { return ''; }
    }
    function bkmpSetActiveCosmetic(id) {
      try { localStorage.setItem(BKMP_ACTIVE_COSMETIC_KEY, id); } catch (e) {}
      renderAchievementBadge();
    }
    function bkmpCosmeticUnlocked(cosmetic, unlockedCount, ctx) {
      /* Bug-Fix 18.07. (siehe bkmpIdleCosmeticUnlockedSticky in idledorf.js
         fuer den vollen Kommentar): nicht-monotone unlockCustom-Bedingungen
         (z.B. "alle Skilltree-Zweige maximiert") fielen bisher wieder auf
         "gesperrt" zurueck, sobald sich der Zustand seither aenderte. */
      if (cosmetic.unlockCustom) {
        return typeof bkmpIdleCosmeticUnlockedSticky === 'function' ? bkmpIdleCosmeticUnlockedSticky(cosmetic, ctx) : Boolean(cosmetic.unlockCustom(ctx));
      }
      if (cosmetic.unlockEgg) return ctx.eggsFound.includes(cosmetic.unlockEgg);
      if (cosmetic.unlockAchievement) {
        const ach = BKMP_ACHIEVEMENTS.find(a => a.id === cosmetic.unlockAchievement);
        return ach ? bkmpAchievementUnlocked(ach, ctx) : false;
      }
      return unlockedCount >= (cosmetic.unlockAt || 0);
    }
    function bkmpApplyActiveCosmetic(badge, unlockedCount, ctx) {
      BKMP_COSMETICS.forEach(c => badge.classList.remove('mc-cosmetic-' + c.id));
      const active = bkmpGetActiveCosmetic();
      if (!active || active === 'default') return;
      const cosmetic = BKMP_COSMETICS.find(c => c.id === active);
      if (cosmetic && bkmpCosmeticUnlocked(cosmetic, unlockedCount, ctx)) {
        badge.classList.add('mc-cosmetic-' + cosmetic.id);
      }
    }
    /* Gesperrte Titel/Namens-Effekte sagten bisher nur "Erst diesen Erfolg
       freischalten." - ohne WELCHEN. Jetzt mit konkretem Erfolgsnamen
       (02.10.2026). Versteckte Erfolge (Titel "???", z.B. Easter Eggs)
       bleiben bewusst geheim, sonst waere das Raetsel verraten. Rueckgabe
       ist bereits HTML-escaped. */
    function bkmpUnlockAchievementHint(achievementId) {
      const ach = BKMP_ACHIEVEMENTS.find(a => a.id === achievementId);
      if (!ach || !ach.title || ach.title.includes('???')) return 'Erst diesen Erfolg freischalten.';
      return `Erfolg „${escapeHtml(ach.title)}“ freischalten.`;
    }
    function renderCosmeticsPanel() {
      const ctx = bkmpAchievementContextWithMeta();
      const unlockedCount = BKMP_ACHIEVEMENTS.filter(a => bkmpAchievementUnlocked(a, ctx)).length;
      const active = bkmpGetActiveCosmetic() || 'default';
      const el = document.getElementById('cosmeticsList');
      el.innerHTML = BKMP_COSMETICS.map(c => {
        const unlocked = bkmpCosmeticUnlocked(c, unlockedCount, ctx);
        const isActive = active === c.id;
        const lockedHint = c.unlockEgg ? 'Finde das passende Easter Egg.' : (c.unlockAchievement ? bkmpUnlockAchievementHint(c.unlockAchievement) : (c.unlockCustom ? 'Noch nicht freigeschaltet.' : `Ab ${c.unlockAt} Erfolgen`));
        /* Redesign Phase 3 (17.07.): c.rarity wird seit BKMP_IDLE_COSMETICS
           (idledorf.js) berechnet, war aber bisher NIRGENDS gerendert (siehe
           Audit-Fund) - bkmpUiRarityBadge() macht sie hier erstmals sichtbar.
           Reine Ergaenzung: Kosmetiken ohne rarity-Feld (die aelteren
           BKMP_COSMETICS-Eintraege) rendern weiterhin exakt wie vorher, die
           Funktion gibt fuer sie nur '' zurueck. */
        const rarityBadge = unlocked && typeof bkmpUiRarityBadge === 'function' ? bkmpUiRarityBadge(c.rarity) : '';
        return `
          <button type="button" class="cosmetic-swatch mc-cosmetic-${c.id} ${unlocked ? '' : 'locked'} ${isActive ? 'active' : ''}" data-cosmetic-id="${escapeHtml(c.id)}" ${unlocked ? '' : 'disabled'}>
            <span class="cosmetic-swatch-name">${unlocked ? escapeHtml(c.name) : '🔒'}${rarityBadge}</span>
            <span class="cosmetic-swatch-desc">${unlocked ? escapeHtml(c.desc) : lockedHint}</span>
          </button>`;
      }).join('');
      el.querySelectorAll('.cosmetic-swatch:not(.locked)').forEach(btn => {
        btn.addEventListener('click', () => {
          bkmpSetActiveCosmetic(btn.dataset.cosmeticId);
          renderCosmeticsPanel();
        });
      });
    }

    /* ---------------- Titel ---------------- */
    const BKMP_ACTIVE_TITLE_KEY = 'bkmp-active-title';
    function bkmpBuildTitlesList() {
    return [
      { id: 'none', name: 'Kein Titel', desc: 'Nur dein Name.', unlockAlways: true },
      { id: 'neuling', name: 'Neuling', desc: 'Erste Schritte gemacht.', unlockAt: 5 },
      { id: 'kartensammler', name: 'Kartensammler', desc: 'Für echte Kartenfans.', unlockAchievement: 'card_50' },
      { id: 'wunschdenker', name: 'Wunschdenker', desc: 'Für fleißige Wünscher.', unlockAchievement: 'wish_50' },
      { id: 'nachtschwaermer', name: 'Nachtschwärmer', desc: 'Für die, die nachts nicht schlafen.', unlockAchievement: 'night_owl' },
      { id: 'ostereier', name: 'Der EasterEggHunter', desc: 'Alle Easter Eggs gefunden.', unlockAchievement: 'egg_all' },
      { id: 'habkeingeld', name: 'Hab kein Geld', desc: '99 Dollar gespart. Bester Deal überhaupt.', unlockAchievement: 'egg_adfree' },
      { id: 'liberjaeger', name: 'Liber-Jäger', desc: 'Alle Strichmännchen gefunden.', unlockAchievement: 'egg_derliber' },
      { id: 'realitaetsverweigerer', name: 'Realitätsverweigerer', desc: 'Rote Zahlen? Kenn ich nicht.', unlockAchievement: 'egg_positivmodus' },
      { id: 'legende', name: 'BKMP-Legende', desc: 'Weit über dem Durchschnitt.', unlockAt: 60 },
      { id: 'unaufhaltsam', name: 'Unaufhaltsam', desc: 'Kaum zu stoppen.', unlockAt: 100 },
      { id: 'allmaechtig', name: 'Der/Die Allmächtige', desc: 'Fast alles erreicht.', unlockAt: 120 },
      { id: 'bonker', name: 'Der Bonker', desc: 'Hat öfter zugeschlagen.', unlockAchievement: 'bonk_50' },
      { id: 'boxchamp', name: 'Boxchampion', desc: 'Kaum zu bremsen.', unlockAchievement: 'bonk_2500' },
      { id: 'faustkoenig', name: 'Faustkönig', desc: 'Herrscher der Fäuste.', unlockAchievement: 'bonk_50000' },
      { id: 'bonkgott', name: 'Bonk-Gott', desc: 'Legendärer Status erreicht.', unlockAchievement: 'bonk_500000' },
      { id: 'ewigerbonker', name: 'Der ewige Bonker', desc: 'Wird wohl nie aufhören.', unlockAchievement: 'bonk_1000000' },
      { id: 'stammgast', name: 'Stammgast', desc: 'Schaut regelmäßig vorbei.', unlockAchievement: 'time_10' },
      { id: 'veteran', name: 'Veteran', desc: 'Schon einen Monat dabei.', unlockAchievement: 'days_30' },
      { id: 'bkmp_veteran', name: 'BKMP Veteran', desc: 'Ein ganzes Quartal treu.', unlockAchievement: 'days_90' },
      { id: 'chrono_legende', name: 'Chrono-Legende', desc: 'Legendärer Fortschritt.', unlockAt: 90 },
      { id: 'titeljaeger', name: 'Titeljäger', desc: 'Sammelt Erfolge wie kein Zweiter.', unlockAchievement: 'meta_40' },
      { id: 'achievement_hunter', name: 'Achievement Hunter', desc: 'Auf der Jagd nach Erfolgen.', unlockAchievement: 'meta_60' },
      { id: 'achievement_meister', name: 'Achievement Meister', desc: 'Fast alle Erfolge im Griff.', unlockAchievement: 'meta_100' },
      { id: 'sammler', name: 'Sammler', desc: 'Ordentliche Kartensammlung.', unlockAchievement: 'card_25' },
      { id: 'supersammler', name: 'Supersammler', desc: 'Eine riesige Kartensammlung.', unlockAchievement: 'card_100' },
      { id: 'plushie_sammler', name: 'Plüshie Sammler', desc: 'Hat schon einige Plüshies.', unlockCustom: ctx => ctx.ownedPlushies.length >= 3 },
      { id: 'plushie_koenig', name: 'Plüshie König', desc: 'Fast die komplette Plüshie-Sammlung.', unlockCustom: ctx => BKMP_PLUSHIES.length > 1 && ctx.ownedPlushies.length >= BKMP_PLUSHIES.length - 1 },
      { id: 'plushie_gott', name: 'Plüshie Gott', desc: 'Besitzt jedes einzelne Plüshie.', unlockAchievement: 'plushie_all' },
      { id: 'schlauer_finder', name: 'SchlauerFinder', desc: 'Für alle, die genau hinschauen.', unlockAchievement: 'kora_finder' },
      { id: 'fanboy', name: 'Fanboy', desc: 'Hat sein erstes Plüshie ergattert.', unlockCustom: ctx => ctx.ownedPlushies.length >= 1 },
      { id: 'superfan', name: 'Superfan', desc: 'Gleich mehrere Plüshies gesammelt.', unlockCustom: ctx => ctx.ownedPlushies.length >= 2 },
      { id: 'maximaler_fanboy', name: 'Maximaler Fanboy', desc: 'Absoluter Plüshie-Enthusiast.', unlockCustom: ctx => ctx.ownedPlushies.length >= 4 },
      { id: 'creator_supporter', name: 'Creator Supporter', desc: 'Unterstützt die Creator aktiv.', unlockCustom: ctx => ctx.ownedPlushies.length >= 1 },
      { id: 'creator_freund', name: 'Creator Freund', desc: 'Den Creators eng verbunden.', unlockCustom: ctx => ctx.ownedPlushies.length >= 3 },
      { id: 'codejaeger', name: 'Codejäger', desc: 'Hat erfolgreich einen Code eingelöst.', unlockCustom: ctx => ctx.ownedPlushies.length >= 1 },
      { id: 'code_ninja', name: 'Code Ninja', desc: 'Flink beim Code-Einlösen.', unlockCustom: ctx => ctx.ownedPlushies.length >= 3 },
      { id: 'code_meister', name: 'Code Meister', desc: 'Kennt sich mit Codes bestens aus.', unlockCustom: ctx => ctx.ownedPlushies.length >= 5 },
      { id: 'code_suechtig', name: 'Code Süchtig', desc: 'Kann nicht genug von Codes bekommen.', unlockCustom: ctx => ctx.ownedPlushies.length >= 2 },
      { id: 'lucky_one', name: 'Lucky One', desc: 'Hat ein Daily-Code-Event gewonnen.', unlockCustom: ctx => ctx.dailyEventWins >= 1 },
      { id: 'gluecksritter', name: 'Glücksritter', desc: 'Das Glück ist auf seiner Seite.', unlockCustom: ctx => ctx.dailyEventWins >= 3 },
      { id: 'der_erste', name: 'Der Erste', desc: 'War als Erster am Code dran.', unlockCustom: ctx => ctx.dailyEventWins >= 1 },
      { id: 'der_schnellste', name: 'Der Schnellste', desc: 'Schneller als alle anderen.', unlockCustom: ctx => ctx.dailyEventWins >= 5 },
      { id: 'pixelmeister', name: 'Pixelmeister', desc: 'Ein Auge für schöne Karten.', unlockAchievement: 'card_10' },
      { id: 'pixelmagier', name: 'Pixelmagier', desc: 'Zaubert Karten herbei.', unlockAchievement: 'card_60' },
      { id: 'kartenfreund', name: 'Kartenfreund', desc: 'Mag Karten sehr.', unlockAchievement: 'card_3' },
      { id: 'kartenjaeger', name: 'Kartenjäger', desc: 'Immer auf der Suche nach neuen Karten.', unlockAchievement: 'card_40' },
      { id: 'mapart_genie', name: 'MapArt Genie', desc: 'Kreative Kartenideen am laufenden Band.', unlockAchievement: 'wish_25' },
      { id: 'plot_koenig', name: 'Plot König', desc: 'Herrscher über die Kartenideen.', unlockAchievement: 'wish_100' },
      { id: 'glow_traeger', name: 'Glow Träger', desc: 'Trägt ein leuchtendes Gold.', unlockAt: 25 },
      { id: 'leuchtende_legende', name: 'Leuchtende Legende', desc: 'Strahlt heller als der Rest.', unlockAt: 60 },
      { id: 'der_geduldige', name: 'Der Geduldige', desc: 'Wartet einfach mal ab.', unlockAchievement: 'egg_idle' },
      { id: 'der_verlorene', name: 'Der Verlorene', desc: 'Hat sich fast verirrt.', unlockAchievement: 'egg_jannik' },
      { id: 'der_zufaellige', name: 'Der Zufällige', desc: 'Verlässt sich gern auf den Zufall.', unlockAchievement: 'egg_rainbow' },
      { id: 'schnee_fluesterer', name: 'Schnee-Flüsterer', desc: 'Nur bei Tageslicht im Schnee zu finden.', unlockAchievement: 'egg_penguin' },
      { id: 'boss_wecker', name: 'Boss-Wecker', desc: 'Weckt lieber keine schlafenden Drachen.', unlockAchievement: 'egg_zerathor' },
      { id: 'maus_schuettler', name: 'Maus-Schüttler', desc: 'Findet seinen Mauszeiger notfalls auch durch wildes Wackeln.', unlockAchievement: 'egg_mouseshake' },
      { id: 'rechtsklick_entdecker', name: 'Rechtsklick-Entdecker', desc: 'Schaut auch mal, was hinter der rechten Maustaste steckt.', unlockAchievement: 'egg_rightclick' },
      { id: 'dungeon_meister', name: 'Dungeon-Meister', desc: 'Hat die Dungeon-Herausforderung auf "Albtraum" gemeistert.', unlockAchievement: 'idle_dungeon_cleared' },
      { id: 'wahnsinniger_sammler', name: 'Der Wahnsinnige Sammler', desc: 'Sammelt einfach alles.', unlockAt: 100 },
      { id: 'collector_plus', name: 'Collector++', desc: 'Eine beachtliche Sammlung.', unlockAchievement: 'card_200' },
      { id: 'collector_ultra', name: 'Collector Ultra', desc: 'Eine gewaltige Sammlung.', unlockAchievement: 'card_300' },
      { id: 'collector_supreme', name: 'Collector Supreme', desc: 'Die ultimative Kartensammlung.', unlockAchievement: 'card_500' },
      { id: 'bkmp_ultra', name: 'BKMP Ultra', desc: 'Fast am absoluten Limit.', unlockAt: 110 },
      { id: 'bkmp_elite', name: 'BKMP Elite', desc: 'Gehört zur absoluten Elite.', unlockAt: 125 },
      { id: 'geheimcode_finder', name: 'Geheimcode Finder', desc: 'Hat einen geheimen Code gefunden.', unlockCustom: ctx => ctx.ownedPlushies.length >= 1 },
      { id: 'kuschelkoenig', name: 'Kuschelkönig', desc: 'Herrscher über alle Plüshies.', unlockAchievement: 'plushie_all' },
      { id: 'kuschelmeister', name: 'Kuschelmeister', desc: 'Meister im Plüshie-Sammeln.', unlockCustom: ctx => ctx.ownedPlushies.length >= 4 },
      { id: 'goldjaeger', name: 'Goldjäger', desc: 'Exklusiv für Golden-Hour-Gewinner.', unlockCustom: ctx => ctx.wonGoldenHour },
      /* Feedback-Titel (5 pro Kategorie) - je einer pro Feedback-Erfolg
         derselben Kategorie, siehe BKMP_FEEDBACK_*_TIERS weiter oben. */
      { id: 'lobender', name: 'Der Lobende', desc: 'Findet gerne lobende Worte.', unlockAchievement: 'feedback_lob_1' },
      { id: 'anerkennend', name: 'Anerkennend', desc: 'Weiß gute Arbeit zu schätzen.', unlockAchievement: 'feedback_lob_3' },
      { id: 'wertschaetzer', name: 'Wertschätzer', desc: 'Ein echter Wertschätzer.', unlockAchievement: 'feedback_lob_5' },
      { id: 'lob_ikone', name: 'Lob-Ikone', desc: 'Bekannt für sein positives Feedback.', unlockAchievement: 'feedback_lob_10' },
      { id: 'legende_lob', name: 'Legende des Lobes', desc: 'Niemand lobt öfter.', unlockAchievement: 'feedback_lob_20' },
      { id: 'kritischer', name: 'Der Kritische', desc: 'Schaut immer ganz genau hin.', unlockAchievement: 'feedback_kritik_1' },
      { id: 'scharfzuengig', name: 'Scharfzüngig', desc: 'Nennt die Dinge beim Namen.', unlockAchievement: 'feedback_kritik_3' },
      { id: 'qualitaetspruefer', name: 'Qualitätsprüfer', desc: 'Lässt nichts durchgehen.', unlockAchievement: 'feedback_kritik_5' },
      { id: 'kritik_experte', name: 'Kritik-Experte', desc: 'Ein Profi im konstruktiven Feedback.', unlockAchievement: 'feedback_kritik_10' },
      { id: 'meister_kritik', name: 'Meister der Kritik', desc: 'Niemand kritisiert präziser.', unlockAchievement: 'feedback_kritik_20' },
      { id: 'ideenreicher', name: 'Der Ideenreiche', desc: 'Sprudelt nur so vor Ideen.', unlockAchievement: 'feedback_idee_1' },
      { id: 'vordenker', name: 'Vordenker', desc: 'Denkt immer einen Schritt voraus.', unlockAchievement: 'feedback_idee_3' },
      { id: 'konzeptkuenstler', name: 'Konzeptkünstler', desc: 'Entwirft ständig neue Konzepte.', unlockAchievement: 'feedback_idee_5' },
      { id: 'ideenschmied', name: 'Ideenschmied', desc: 'Schmiedet Ideen am laufenden Band.', unlockAchievement: 'feedback_idee_10' },
      { id: 'visionaer', name: 'Visionär', desc: 'Hat die Zukunft schon im Blick.', unlockAchievement: 'feedback_idee_20' },
      { id: 'mitteilsamer', name: 'Der Mitteilsame', desc: 'Hat immer etwas zu sagen.', unlockAchievement: 'feedback_sonstiges_1' },
      { id: 'vielschreiber', name: 'Vielschreiber', desc: 'Schreibt öfter mal eine Nachricht.', unlockAchievement: 'feedback_sonstiges_3' },
      { id: 'stammkommentator', name: 'Stammkommentator', desc: 'Meldet sich regelmäßig zu Wort.', unlockAchievement: 'feedback_sonstiges_5' },
      { id: 'wortgewaltig', name: 'Wortgewaltig', desc: 'Findet für alles die richtigen Worte.', unlockAchievement: 'feedback_sonstiges_10' },
      { id: 'feedback_legende', name: 'Feedback-Legende', desc: 'Der treueste Feedback-Geber überhaupt.', unlockAchievement: 'feedback_sonstiges_20' },
      /* BK-Mod & Shops (02.10.2026) - je ein Titel fuer die neuen Erfolge,
         die beiden "grossen" mit eigenem Farbverlauf (titleGradient). */
      { id: 'verbunden', name: 'Verbunden', desc: 'Website und Mod sind eins.', unlockAchievement: 'mod_linked' },
      { id: 'mod_pionier', name: 'Mod-Pionier', desc: 'Hat die erste Karte direkt im Spiel eingereicht.', unlockAchievement: 'modcard_1' },
      { id: 'kartenscout', name: 'Kartenscout', desc: 'Findet Karten, bevor andere sie sehen.', unlockAchievement: 'modcard_3' },
      { id: 'kartograf', name: 'Kartograf', desc: 'Vermisst die Welt Karte für Karte.', unlockAchievement: 'modcard_10' },
      { id: 'mod_archivar', name: 'Mod-Archivar', desc: 'Hat die Kartendatenbank ein ganzes Stück wachsen lassen.', unlockAchievement: 'modcard_25' },
      { id: 'weltvermesser', name: 'Weltvermesser', desc: '50 Karten per Mod – die Welt ist kartiert.', unlockAchievement: 'modcard_50', titleGradient: 'parchment' },
      { id: 'ladenbesitzer', name: 'Ladenbesitzer', desc: 'Betreibt einen eigenen PartnerShop.', unlockAchievement: 'partnershop_own', titleGradient: 'emerald' },
      { id: 'warp_reisender', name: 'Warp-Reisender', desc: 'Kennt den kürzesten Weg zum Shop.', unlockAchievement: 'egg_swbk' },
      ...BKMP_PLUSHIES.map(p => ({
        id: `plushie_fanboy_${p.id}`,
        name: `Maximaler ${p.name.replace(/\s*Plüshie$/i, '')} Fan`,
        desc: `Besitzt das ${p.name}.`,
        unlockAchievement: `plushie_${p.id}`
      })),
      /* 30.11.2026: Titel aus dem Idle-Dorf (Archiv, siehe bkmpTitleUnlocked). */
      ...((window.BKMP_DRACHENDORF_ARCHIV && window.BKMP_DRACHENDORF_ARCHIV.titel) || []).map(t => ({ id: t.id, name: t.name, desc: t.desc, unlockAchievement: t.erfolg, archiv: true })),
      /* Jake's Feldfahrt (07.08.) - je ein Titel pro Punkte-Meilenstein
         (siehe die gleichnamigen jakefeld_*-Erfolge oben in
         bkmpBuildAchievementsList()). Ab 1000 Punkten mit steigend kraeftigem
         Farm-Farbverlauf (titleGradient, siehe renderTitlesPanel() +
         .title-gradient-*-Klassen in style.css) - erster gradientfaehiger
         Titel ueberhaupt auf der Seite, daher bewusst nur fuer die
         besseren Ergebnisse reserviert (spiegelt, wie jede andere
         Raritaets-Faerbung auf der Seite bisher gehandhabt wird). */
      ...(Array.isArray(window.BKMP_JAKESFELDFAHRT_SCORE_TIERS) ? window.BKMP_JAKESFELDFAHRT_SCORE_TIERS.map(([n, label]) => ({
        id: `jaketitle_${n}`,
        name: label,
        desc: `Für ${n.toLocaleString('de-DE')} Punkte in einer Runde von Jake's Feldfahrt.`,
        unlockAchievement: `jakefeld_${n}`,
        titleGradient: n >= 3000 ? 'farmlegend' : (n >= 1500 ? 'farmgold' : (n >= 1000 ? 'farmgreen' : undefined))
      })) : [])
    ];
    }
    let BKMP_TITLES = bkmpBuildTitlesList();
    var bkmpAchievementSystemReady = true;
    function bkmpGetActiveTitle() {
      try { return localStorage.getItem(BKMP_ACTIVE_TITLE_KEY) || ''; } catch (e) { return ''; }
    }
    function bkmpSetActiveTitle(id) {
      try { localStorage.setItem(BKMP_ACTIVE_TITLE_KEY, id); } catch (e) {}
      renderAchievementBadge();
    }
    function bkmpTitleUnlocked(title, unlockedCount, ctx) {
      if (title.unlockAlways) return true;
      /* Archiv-Titel (Idle-Dorf offline): frei, wenn der verknuepfte Erfolg
         gespeichert ist - oder wenn man ihn gerade traegt (manche Spiel-Titel
         hatten keinen eigenen Erfolg, z. B. "DragonBall Herrscher"). */
      if (title.archiv) {
        if (bkmpGetActiveTitle() === title.id) return true;
        const ach = title.unlockAchievement ? BKMP_ACHIEVEMENTS.find(a => a.id === title.unlockAchievement) : null;
        return ach ? bkmpAchievementUnlocked(ach, ctx) : false;
      }
      /* Bug-Fix 18.07. (Spieler-Meldung Kaledoss - siehe bkmpIdleTitleUnlockedSticky
         in idledorf.js fuer den vollen Kommentar): nicht-monotone unlockCustom-
         Bedingungen (z.B. "alle 6 Runen-Plaetze gleiche Raritaet ausgeruestet")
         fielen bisher wieder auf "gesperrt" zurueck, sobald sich der Zustand
         seither aenderte, obwohl der Titel dauerhaft bleiben sollte. */
      if (title.unlockCustom) {
        return typeof bkmpIdleTitleUnlockedSticky === 'function' ? bkmpIdleTitleUnlockedSticky(title, ctx) : Boolean(title.unlockCustom(ctx));
      }
      if (title.unlockAchievement) {
        const ach = BKMP_ACHIEVEMENTS.find(a => a.id === title.unlockAchievement);
        return ach ? bkmpAchievementUnlocked(ach, ctx) : false;
      }
      return unlockedCount >= (title.unlockAt || 0);
    }
    function bkmpGetActiveTitleName() {
      const activeId = bkmpGetActiveTitle();
      if (!activeId || activeId === 'none') return '';
      const title = BKMP_TITLES.find(t => t.id === activeId);
      return title ? title.name : '';
    }
    function renderTitlesPanel() {
      const ctx = bkmpAchievementContextWithMeta();
      const unlockedCount = BKMP_ACHIEVEMENTS.filter(a => bkmpAchievementUnlocked(a, ctx)).length;
      const active = bkmpGetActiveTitle() || 'none';
      const el = document.getElementById('titlesList');
      const newBadge = bkmpNewBadgeChecker('titles');
      el.innerHTML = BKMP_TITLES.filter(t => !t.archiv || bkmpTitleUnlocked(t, unlockedCount, ctx)).map(t => {
        const unlocked = bkmpTitleUnlocked(t, unlockedCount, ctx);
        const isActive = active === t.id;
        const lockedHint = t.unlockAchievement ? bkmpUnlockAchievementHint(t.unlockAchievement) : (t.unlockCustom ? 'Noch nicht freigeschaltet.' : `Ab ${t.unlockAt} Erfolgen`);
        const gradientClass = unlocked && t.titleGradient ? ` title-gradient-${t.titleGradient}` : '';
        return `
          <button type="button" class="cosmetic-swatch ${unlocked ? '' : 'locked'} ${isActive ? 'active' : ''}" data-title-id="${escapeHtml(t.id)}" ${unlocked ? '' : 'disabled'}>
            ${newBadge(t.id)}
            <span class="cosmetic-swatch-name${gradientClass}">${unlocked ? escapeHtml(t.name) : '🔒'}</span>
            <span class="cosmetic-swatch-desc">${unlocked ? escapeHtml(t.desc) : lockedHint}</span>
          </button>`;
      }).join('');
      el.querySelectorAll('.cosmetic-swatch:not(.locked)').forEach(btn => {
        btn.addEventListener('click', () => {
          bkmpSetActiveTitle(btn.dataset.titleId);
          renderTitlesPanel();
        });
      });
      bkmpMarkAllSeen('titles', BKMP_TITLES.map(t => t.id));
    }

    /* ---------------- Pluschies ---------------- */
    const BKMP_ACTIVE_PLUSHIE_KEY = 'bkmp-active-plushie';
    const BKMP_OWNED_PLUSHIES_CACHE_KEY = 'bkmp-owned-plushies-cache';
    /* Startet NICHT mehr leer, sondern mit dem zuletzt bekannten Besitz-
       Stand: bkmpRefreshOwnedPlushies() laedt den echten Stand erst async
       nach - bis dahin zaehlten alle Pluschie-Erfolge faelschlich als nicht
       freigeschaltet, wodurch die Erfolge-Zahl bei jedem Seitenaufruf kurz
       niedriger war und dann sprunghaft nachzog. */
    let bkmpOwnedPlushies = (() => {
      try { const cached = JSON.parse(localStorage.getItem(BKMP_OWNED_PLUSHIES_CACHE_KEY) || 'null'); return Array.isArray(cached) ? cached : []; } catch (e) { return []; }
    })();
    function bkmpGetActivePlushie() {
      try { return localStorage.getItem(BKMP_ACTIVE_PLUSHIE_KEY) || ''; } catch (e) { return ''; }
    }
    function bkmpSetActivePlushie(id) {
      try { localStorage.setItem(BKMP_ACTIVE_PLUSHIE_KEY, id); } catch (e) {}
      renderAchievementBadge();
    }
    /* Laedt die Pluschie-DEFINITIONEN (Name/Bild/Beschreibung) aus der
       Datenbank statt der festen JS-Liste, damit neue, per Admin-Panel
       gescannte Pluschies ohne Code-Aenderung auf der Seite auftauchen.
       Erfolge und Titel werden danach neu gebaut, weil sie pro Pluschie
       einen eigenen Eintrag erzeugen (siehe bkmpBuildAchievementsList /
       bkmpBuildTitlesList weiter oben). */
    async function bkmpRefreshPlushieDefinitions() {
      if (typeof loadPlushies !== 'function' || !bkmpGetSupabaseClient()) return;
      try {
        const rows = await loadPlushies();
        if (rows && rows.length > 0) {
          BKMP_PLUSHIES = rows;
          try { localStorage.setItem('bkmp-plushies-cache', JSON.stringify(rows)); } catch (e) {}
          BKMP_ACHIEVEMENTS = bkmpBuildAchievementsList();
          BKMP_TITLES = bkmpBuildTitlesList();
          renderAchievementBadge();
          const panel = document.getElementById('plushiesPanel');
          if (panel && panel.style.display !== 'none') renderPlushiesPanel();
        }
      } catch (e) {
        console.warn('Pluschie-Liste konnte nicht geladen werden.', e);
      }
    }
    async function bkmpRefreshOwnedPlushies() {
      const name = bkmpGetMcName();
      if (!name || typeof loadOwnedPlushies !== 'function' || !bkmpGetSupabaseClient()) return;
      try {
        const previousIds = bkmpOwnedPlushies.slice();
        let hadPreviousCache = false;
        try { hadPreviousCache = localStorage.getItem(BKMP_OWNED_PLUSHIES_CACHE_KEY) !== null; } catch (e) {}
        bkmpOwnedPlushies = await loadOwnedPlushies(name);
        try { localStorage.setItem(BKMP_OWNED_PLUSHIES_CACHE_KEY, JSON.stringify(bkmpOwnedPlushies)); } catch (e) {}
        renderAchievementBadge(true);
        const panel = document.getElementById('plushiesPanel');
        if (panel && panel.style.display !== 'none') renderPlushiesPanel();
        /* Phase 5.5 (19.07.), Abschnitt 13 "Titel/Skins/Prefixe/Plushies": bisher
           gab es fuer neu freigeschaltete Pluschies UEBERHAUPT keine aktive
           Meldung, nur den passiven "NEU"-Badge (bkmpNewBadgeChecker) beim
           spaeteren Oeffnen des Sammlung-Tabs. Nur feiern, wenn VORHER schon
           ein lokaler Cache-Stand existierte (sonst wuerde ein Erstbesuch auf
           einem neuen Geraet mit bereits 5 besessenen Pluschies faelschlich
           5 "NEU!"-Karten ausloesen - identisches Mass-Backfill-Problem wie
           bei Erfolgen, siehe bkmpCheckForNewAchievementUnlocks). Bestehende
           Besitz-Logik/Einloese-Codes bleiben unveraendert, hier wird nur die
           bereits berechnete Differenz anzeigt. */
        if (hadPreviousCache && typeof bkmpRewardPresent === 'function') {
          const newIds = bkmpOwnedPlushies.filter(id => !previousIds.includes(id));
          newIds.forEach(id => {
            const p = BKMP_PLUSHIES.find(pl => pl.id === id);
            if (!p) return;
            bkmpRewardPresent({
              tier: 'card',
              rarity: 'episch',
              icon: p.image ? bkmpPlushieImgHtml(p, 'style="width:64px;height:64px;object-fit:contain;"') : '🧸',
              title: `Plüschie freigeschaltet: ${p.name}`,
              description: p.desc || '',
              source: 'Sammlung',
              dedupeKey: `plushie-${id}`
            });
          });
        }
      } catch (e) {
        console.warn('Konnte Pluschies nicht laden.', e);
      }
    }
    /* Dorf-Skin-Aequivalent zu bkmpRefreshOwnedPlushies() (23.07.) - der
       Code-Einloese-Bereich liegt auf der normalen Website (Achievements-
       Sektion), nicht im Idle-Dorf-Fenster selbst - bkmpPlayerVillageSkins/
       bkmpVillageSkinsCatalog (js/core/bkmp-idle-state.js) sind trotzdem
       global verfuegbar, auch wenn das Idle-Dorf in dieser Sitzung noch nie
       geoeffnet wurde (dann bleiben sie einfach leere Arrays - die normale
       Ladeschleife in idledorf.js laedt beim naechsten echten Oeffnen ohnehin
       frisch aus der DB, hier nur ein Best-Effort-Sofort-Update fuer den
       Fall, dass das Fenster bereits offen war). */
    async function bkmpRefreshOwnedVillageSkinAfterRedeem() {
      const name = bkmpGetMcName();
      if (!name || typeof loadPlayerVillageSkins !== 'function' || !bkmpGetSupabaseClient()) return;
      try {
        const owned = await loadPlayerVillageSkins(name);
        bkmpPlayerVillageSkins = Array.isArray(owned) ? owned.map(r => r.skin_id) : [];
        if (typeof bkmpIdleRenderSkinsPanel === 'function') bkmpIdleRenderSkinsPanel();
      } catch (e) {
        console.warn('Dorf-Skin-Besitz konnte nicht aktualisiert werden.', e);
      }
    }
    /* Per-Pluschie ueberschriebener Sperr-Hinweis (07.08.) - der generische
       "Nur per Code freischaltbar." trifft technisch auf JEDES Pluschie zu
       (redeemPlushieCode() ist der einzige Vergabe-Weg ueberhaupt), ist aber
       fuer die versteckten, automatisch-eingeloesten Easter-Egg-Pluschies
       irrefuehrend - der Spieler tippt dort nie selbst einen Code ein. Bewusst
       vage gehalten (kein Name/Trigger/Mechanik-Detail), gleiches Prinzip wie
       der oeffentliche Changelog-Eintrag zu diesem Minispiel. */
    const BKMP_PLUSHIE_LOCKED_HINT_OVERRIDES = {
      jakecrayson: 'Nur durch ein geheimes Minispiel erreichbar.'
    };
    function renderPlushiesPanel() {
      const el = document.getElementById('plushiesList');
      if (!el) return;
      const active = bkmpGetActivePlushie();
      const newBadge = bkmpNewBadgeChecker('plushies');
      el.innerHTML = BKMP_PLUSHIES.map(p => {
        const unlocked = bkmpOwnedPlushies.includes(p.id);
        const isActive = active === p.id;
        const lockedHint = BKMP_PLUSHIE_LOCKED_HINT_OVERRIDES[p.id] || 'Nur per Code freischaltbar.';
        return `
          <button type="button" class="cosmetic-swatch plushie-swatch ${unlocked ? '' : 'locked'} ${isActive ? 'active' : ''}" data-plushie-id="${escapeHtml(p.id)}" ${unlocked ? '' : 'disabled'}>
            ${newBadge(p.id)}
            ${unlocked ? bkmpPlushieImgHtml(p, 'class="plushie-swatch-img"') : '<span class="plushie-swatch-lock">🔒</span>'}
            <span class="cosmetic-swatch-name">${unlocked ? escapeHtml(p.name) : '???'}</span>
            <span class="cosmetic-swatch-desc">${unlocked ? escapeHtml(p.desc) : escapeHtml(lockedHint)}</span>
          </button>`;
      }).join('');
      el.querySelectorAll('.plushie-swatch:not(.locked)').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.plushieId;
          bkmpSetActivePlushie(active === id ? '' : id);
          renderPlushiesPanel();
        });
      });
      bkmpMarkAllSeen('plushies', BKMP_PLUSHIES.map(p => p.id));
    }

    /* Minecraft-Mod-"Connection Center" (Redesign 03.09.2026, siehe
       Kommentar bei den Formular-IDs in index.html) - reines Frontend/UX,
       Backend-/Token-/Sicherheitslogik bleibt bkmpCreateModPairingCode()/
       bkmpLoadMyModConnections()/bkmpRevokeMyModConnection() in
       supabase.js UNVERAENDERT (siehe dortige Kommentare zu
       sql/20260902-mod-account-linking-and-submissions.sql). Drei
       Bausteine, jeweils eine eigene render*-Funktion (ModConnectionStatus/
       ModPairingCard.../ConnectedModsList), zusammengefuehrt von
       renderModLinkPanel() als Einstiegspunkt beim Tab-Wechsel. */
    let bkmpModLinkCountdownTimer = null;
    let bkmpModLinkPairing = { mode: 'idle' }; // idle | loading | code | error
    function bkmpStopModLinkCountdown() {
      if (bkmpModLinkCountdownTimer) { clearInterval(bkmpModLinkCountdownTimer); bkmpModLinkCountdownTimer = null; }
    }
    function bkmpModLinkFormatCountdown(secondsLeft) {
      const mm = Math.floor(secondsLeft / 60), ss = secondsLeft % 60;
      return `${mm}:${String(ss).padStart(2, '0')} Minuten`;
    }
    function bkmpModLinkStepsHtml() {
      return `
        <div class="mod-link-steps">
          <div class="mod-link-step"><span class="mod-link-step-num">1</span><span>Code erzeugen</span></div>
          <span class="mod-link-step-arrow" aria-hidden="true">→</span>
          <div class="mod-link-step"><span class="mod-link-step-num">2</span><span>OPBK öffnen</span></div>
          <span class="mod-link-step-arrow" aria-hidden="true">→</span>
          <div class="mod-link-step"><span class="mod-link-step-num">3</span><span>Code unter Account eingeben</span></div>
        </div>`;
    }

    /* Baustein 1: ModConnectionStatus - "bin ich verbunden?" auf einen Blick. */
    function bkmpModLinkRenderStatusCard(activeConnections) {
      const el = document.getElementById('modLinkStatusCard');
      if (!el) return;
      if (!activeConnections.length) {
        el.className = 'mod-link-status-card is-off';
        el.innerHTML = `
          <span class="mod-link-status-dot" aria-hidden="true"></span>
          <div class="mod-link-status-body">
            <span class="mod-link-status-eyebrow">Keine Mod verbunden</span>
            <span class="mod-link-status-detail">Erzeuge unten einen Verbindungscode und gib ihn anschließend in der OPBK-Mod ein.</span>
          </div>`;
        return;
      }
      const newest = activeConnections.reduce((a, b) => new Date(a.last_used_at || a.created_at) > new Date(b.last_used_at || b.created_at) ? a : b);
      const nameOrCount = activeConnections.length === 1
        ? (newest.mc_name_at_link ? escapeHtml(newest.mc_name_at_link) : 'Unbekannter Minecraft-Name')
        : `${activeConnections.length} Minecraft-Mods verbunden`;
      const detail = newest.last_used_at ? `Zuletzt verwendet ${bkmpFormatRelativeTime(newest.last_used_at)}` : 'Noch nicht genutzt';
      el.className = 'mod-link-status-card is-on';
      el.innerHTML = `
        <span class="mod-link-status-dot" aria-hidden="true"></span>
        <div class="mod-link-status-body">
          <span class="mod-link-status-eyebrow">Verbunden</span>
          <span class="mod-link-status-name">${nameOrCount}</span>
          <span class="mod-link-status-detail">${escapeHtml(detail)}</span>
        </div>`;
    }

    /* Baustein 2: ModPairingCard/ModPairingCode - Zustandsautomat idle/loading/code/error. */
    function bkmpModLinkRenderPairingCard() {
      const el = document.getElementById('modLinkPairingCard');
      if (!el) return;
      const s = bkmpModLinkPairing;

      if (s.mode === 'code') {
        const secondsLeft = Math.max(0, Math.round((new Date(s.expiresAt).getTime() - Date.now()) / 1000));
        el.className = 'mod-link-pairing-card has-code';
        el.innerHTML = `
          <p class="mod-link-code-label">Verbindungscode</p>
          <div class="mod-link-code-box">${escapeHtml(s.code)}</div>
          <button type="button" class="btn mod-link-copy-btn" id="modLinkCopyBtn">Code kopieren</button>
          <p class="mod-link-code-hint">Gib diesen Code in der OPBK-Mod unter<br><strong>Account → Verbindungscode</strong> ein.</p>
          <p class="mod-link-code-expiry" id="modLinkCodeExpiry">Gültig für noch ${bkmpModLinkFormatCountdown(secondsLeft)}</p>
          <div class="mod-link-code-progress"><div class="mod-link-code-progress-bar" id="modLinkCodeProgressBar" style="width:${Math.max(0, secondsLeft / 600 * 100)}%"></div></div>
          ${bkmpModLinkStepsHtml()}
          <button type="button" class="auth-switch-link mod-link-new-code-btn" id="modLinkGenerateBtn">Neuen Code erzeugen</button>`;
        bkmpModLinkWireGenerateBtn();
        bkmpModLinkWireCopyBtn();
        return;
      }

      if (s.mode === 'error') {
        el.className = 'mod-link-pairing-card is-error';
        el.innerHTML = `
          <span class="mod-link-pairing-icon" aria-hidden="true">🔑</span>
          <div class="mod-link-pairing-body">
            <p class="mod-link-pairing-title">Verbindungscode konnte nicht erzeugt werden</p>
            <p class="mod-link-pairing-error-text">${escapeHtml(s.message)}</p>
          </div>
          <button type="button" class="btn-ja" id="modLinkGenerateBtn">Erneut versuchen</button>`;
        bkmpModLinkWireGenerateBtn();
        return;
      }

      // idle oder loading - gleiche Struktur, Knopf wechselt nur Text/disabled (Abschnitt 28).
      el.className = 'mod-link-pairing-card is-idle';
      el.innerHTML = `
        <span class="mod-link-pairing-icon" aria-hidden="true">🔑</span>
        <div class="mod-link-pairing-body">
          <p class="mod-link-pairing-title">Neue Mod verbinden</p>
          <p class="mod-link-pairing-text">Erzeuge einen einmaligen Verbindungscode und gib ihn anschließend in der OPBK-Mod unter Account ein.</p>
        </div>
        <button type="button" class="btn-ja" id="modLinkGenerateBtn"${s.mode === 'loading' ? ' disabled' : ''}>${s.mode === 'loading' ? 'Code wird erzeugt…' : 'Verbindungscode erzeugen'}</button>
        ${bkmpModLinkStepsHtml()}`;
      bkmpModLinkWireGenerateBtn();
    }

    async function bkmpModLinkRequestNewCode() {
      bkmpStopModLinkCountdown();
      bkmpModLinkPairing = { mode: 'loading' };
      bkmpModLinkRenderPairingCard();
      try {
        const result = await bkmpCreateModPairingCode();
        if (!result) throw new Error('Der Code konnte nicht erzeugt werden.');
        bkmpModLinkPairing = { mode: 'code', code: result.code, expiresAt: result.expiresAt };
        bkmpModLinkRenderPairingCard();
        bkmpModLinkStartCountdown();
      } catch (e) {
        bkmpModLinkPairing = { mode: 'error', message: e.message || 'Verbindungscode konnte nicht erzeugt werden.' };
        bkmpModLinkRenderPairingCard();
      }
    }
    function bkmpModLinkWireGenerateBtn() {
      const btn = document.getElementById('modLinkGenerateBtn');
      if (btn) btn.addEventListener('click', bkmpModLinkRequestNewCode);
    }
    function bkmpModLinkWireCopyBtn() {
      const copyBtn = document.getElementById('modLinkCopyBtn');
      if (!copyBtn) return;
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(bkmpModLinkPairing.code || '');
          const original = copyBtn.textContent;
          copyBtn.textContent = '✓ Kopiert';
          copyBtn.classList.add('is-copied');
          setTimeout(() => { copyBtn.textContent = original; copyBtn.classList.remove('is-copied'); }, 1600);
        } catch (e) {
          bkmpUiShowToast({ text: 'Kopieren fehlgeschlagen - bitte den Code manuell abschreiben.', kind: 'error' });
        }
      });
    }
    function bkmpModLinkStartCountdown() {
      const tick = () => {
        if (bkmpModLinkPairing.mode !== 'code') { bkmpStopModLinkCountdown(); return; }
        const secondsLeft = Math.max(0, Math.round((new Date(bkmpModLinkPairing.expiresAt).getTime() - Date.now()) / 1000));
        if (secondsLeft <= 0) {
          bkmpStopModLinkCountdown();
          bkmpModLinkPairing = { mode: 'error', message: 'Code abgelaufen. Bitte einen neuen erzeugen.' };
          bkmpModLinkRenderPairingCard();
          return;
        }
        const expiryEl = document.getElementById('modLinkCodeExpiry');
        const barEl = document.getElementById('modLinkCodeProgressBar');
        if (expiryEl) expiryEl.textContent = `Gültig für noch ${bkmpModLinkFormatCountdown(secondsLeft)}`;
        if (barEl) barEl.style.width = Math.max(0, secondsLeft / 600 * 100) + '%';
      };
      tick();
      bkmpModLinkCountdownTimer = setInterval(tick, 1000);
    }

    /* Baustein 3: ConnectedModCard/ConnectedModsList - mehrere Verbindungen
       sind bewusst nicht auf einen einzelnen Account hartkodiert
       (Abschnitt 15), "Trennen" ist bewusst sekundaer/destruktiv gestaltet
       (Abschnitt 13) und fragt vorher ueber die bereits bestehende
       bkmpConfirmDialog()-Komponente nach (Abschnitt 14) statt sofort zu
       trennen. Zeigt NUR tatsaechlich vorhandene Felder aus
       my_mod_connections (id/mc_name_at_link/created_at/last_used_at) -
       kein erfundenes Client-/Geraete-/Versionsfeld (Abschnitt 12). */
    function bkmpModLinkRenderConnectionsList(activeConnections) {
      const listEl = document.getElementById('modLinkConnectionsList');
      if (!listEl) return;
      if (!activeConnections.length) {
        listEl.innerHTML = `
          <div class="mod-link-empty-state">
            <span class="mod-link-empty-icon" aria-hidden="true">🎮</span>
            <p class="mod-link-empty-title">Noch keine Mod verbunden</p>
            <p class="mod-link-empty-text">Erzeuge oben einen Verbindungscode, um deinen Minecraft-Client zu verknüpfen.</p>
          </div>`;
        return;
      }
      listEl.innerHTML = activeConnections.map(c => {
        const name = c.mc_name_at_link ? escapeHtml(c.mc_name_at_link) : 'Unbekannter Minecraft-Name';
        const createdLine = `Verbunden ${bkmpFormatRelativeTime(c.created_at)}`;
        const usedLine = c.last_used_at ? `Zuletzt verwendet ${bkmpFormatRelativeTime(c.last_used_at)}` : 'Noch nicht genutzt';
        return `
          <div class="mod-link-connection-card">
            <div class="mod-link-connection-top">
              <span class="mod-link-connection-icon" aria-hidden="true">🎮</span>
              <strong class="mod-link-connection-name">${name}</strong>
              <span class="mod-link-connection-badge">● Verbunden</span>
            </div>
            <p class="mod-link-connection-sub">Minecraft-Mod</p>
            <p class="mod-link-connection-meta">${escapeHtml(createdLine)}</p>
            <p class="mod-link-connection-meta">${escapeHtml(usedLine)}</p>
            <button type="button" class="mod-link-disconnect-btn" data-connection-id="${escapeHtml(c.id)}" data-connection-name="${name}">Verbindung trennen</button>
          </div>`;
      }).join('');
      listEl.querySelectorAll('.mod-link-disconnect-btn').forEach(btn => {
        btn.addEventListener('click', () => bkmpModLinkConfirmDisconnect(btn));
      });
    }
    async function bkmpModLinkConfirmDisconnect(btn) {
      const name = btn.dataset.connectionName || 'diese Verbindung';
      const ok = await bkmpConfirmDialog(`${name} wirklich trennen?`, 'Die Mod kann sich danach nicht mehr mit deinem Account verbinden, bis du sie erneut per Verbindungscode koppelst.', 'Verbindung trennen', 'Abbrechen');
      if (!ok) return;
      btn.disabled = true;
      btn.textContent = 'Trenne…';
      try {
        await bkmpRevokeMyModConnection(btn.dataset.connectionId);
        await renderModLinkPanel();
      } catch (e) {
        btn.disabled = false;
        btn.textContent = 'Verbindung trennen';
        bkmpUiShowToast({ text: e.message, kind: 'error' });
      }
    }

    /* Einstiegspunkt (von den achievements-subtabs beim Tab-Wechsel
       aufgerufen, siehe bkmpAchievementSubtabs weiter unten). Baut die
       Pairing-Card nur beim allerersten Aufruf auf (idle) - ein bereits
       angezeigter Code/Fehler/Ladezustand soll beim Wechsel zu einem
       ANDEREN Account-Tab und zurueck nicht verloren gehen, da die Panels
       nur per display:none versteckt, nie neu aufgebaut werden. Status
       und Verbindungsliste werden dagegen IMMER neu geladen, da sich der
       Verbindungsstatus zwischenzeitlich extern (in der Mod) geaendert
       haben kann. */
    async function renderModLinkPanel() {
      const statusEl = document.getElementById('modLinkStatusCard');
      const listEl = document.getElementById('modLinkConnectionsList');
      if (!statusEl || !listEl) return;
      if (bkmpModLinkPairing.mode === 'idle') bkmpModLinkRenderPairingCard();
      listEl.innerHTML = '<p class="plushie-panel-hint">Lädt…</p>';
      const connections = await bkmpLoadMyModConnections();
      const active = connections.filter(c => !c.revoked_at);
      bkmpModLinkRenderStatusCard(active);
      bkmpModLinkRenderConnectionsList(active);
      /* Gleiche Daten direkt fuer den Erfolg "Verbunden" mitnutzen - wer
         gerade frisch verbunden hat und das Panel neu oeffnet, soll nicht
         erst auf den naechsten Seitenaufruf warten muessen. */
      if (active.length > 0 && !bkmpMyModAchievementStats.modLinked) {
        bkmpMyModAchievementStats = { ...bkmpMyModAchievementStats, modLinked: true };
        if (typeof renderAchievementBadge === 'function') renderAchievementBadge();
      }
    }

    const plushieRedeemBtn = document.getElementById('plushieRedeemBtn');
    const plushieCodeInput = document.getElementById('plushieCodeInput');
    const plushieRedeemMsg = document.getElementById('plushieRedeemMsg');
    function bkmpShowPlushieMsg(text, isError) {
      if (!plushieRedeemMsg) return;
      plushieRedeemMsg.textContent = text;
      plushieRedeemMsg.classList.toggle('error', Boolean(isError));
      plushieRedeemMsg.classList.toggle('success', !isError);
    }
    if (plushieRedeemBtn && plushieCodeInput) {
      plushieRedeemBtn.addEventListener('click', async () => {
        const code = plushieCodeInput.value.trim();
        if (!code) { plushieCodeInput.focus(); return; }
        const name = bkmpGetMcName();
        if (!name) {
          bkmpShowPlushieMsg('Bitte trag zuerst deinen Minecraft-Namen ein.', true);
          return;
        }
        plushieRedeemBtn.disabled = true;
        plushieRedeemBtn.textContent = 'Wird geprüft...';
        bkmpShowPlushieMsg('', false);
        try {
          const { ok, body } = await redeemPlushieCode(code, name);
          if (ok && body.ok && body.rewardKind === 'village_skin') {
            /* Dorf-Skin-Zweig (23.07., "Pluschie-Code-System auf Dorf-Skins
               erweitern") - Katalogname aus bkmpVillageSkinsCatalog (js/core/
               bkmp-idle-state.js, ueberall global verfuegbar), auch wenn das
               Idle-Dorf in dieser Sitzung noch nie geoeffnet wurde (dann
               bleibt der Katalog leer, Fallback-Text greift). */
            const skinCatalog = typeof bkmpVillageSkinsCatalog !== 'undefined' ? bkmpVillageSkinsCatalog : [];
            const skin = skinCatalog.find(s => s.id === body.skinId);
            bkmpShowPlushieMsg(`Du hast den Dorf-Skin "${skin ? skin.name : 'einen neuen Dorf-Skin'}" freigeschaltet! Er wartet im Idle-Dorf unter "Dorf-Skins" auf dich.`, false);
            plushieCodeInput.value = '';
            await bkmpRefreshOwnedVillageSkinAfterRedeem();
          } else if (ok && body.ok) {
            const plushie = BKMP_PLUSHIES.find(p => p.id === body.plushieId);
            bkmpShowPlushieMsg(`Du hast ${plushie ? plushie.name : 'einen neuen Plüshie'} freigeschaltet!`, false);
            plushieCodeInput.value = '';
            await bkmpRefreshOwnedPlushies();
            renderPlushiesPanel();
          } else {
            const isSkinReward = body.rewardKind === 'village_skin';
            const errorMap = {
              invalid_code: 'Dieser Code ist ungültig.',
              already_redeemed: 'Dieser Code wurde bereits eingelöst.',
              already_owned: isSkinReward ? 'Du hast diesen Dorf-Skin schon freigeschaltet.' : 'Du hast diesen Plüshie schon freigeschaltet.',
              missing_name: 'Bitte trag zuerst deinen Minecraft-Namen ein.',
              missing_code: 'Bitte gib einen Code ein.',
              missing_token: 'Bitte melde dich zuerst mit deinem Account an.',
              invalid_session: 'Deine Anmeldung ist abgelaufen - bitte melde dich erneut an.',
              not_registered: 'Bitte melde dich zuerst mit deinem Account an.',
              village_offline: 'Dorf-Skin-Codes gehören zum Idle Drachen Dorf – das macht gerade Pause.'
            };
            bkmpShowPlushieMsg(errorMap[body.error] || 'Der Code konnte nicht eingelöst werden. Versuch es später erneut.', true);
          }
        } catch (e) {
          bkmpShowPlushieMsg('Verbindungsfehler. Versuch es später erneut.', true);
        }
        plushieRedeemBtn.disabled = false;
        plushieRedeemBtn.textContent = 'Einlösen';
      });
      plushieCodeInput.addEventListener('keydown', e => { if (e.key === 'Enter') plushieRedeemBtn.click(); });
    }

    /* ---------------- Daily Code Events + Golden Hour (ENTFERNT 27.09.2026) ----------------
       Nutzerwunsch, im Rahmen des Vercel-Traffic-Audits vom selben Tag: der
       10s-Client-Poll gegen /api/active-daily-event (siehe Git-Historie fuer
       den vollen frueheren Code) war der mit Abstand groesste Treiber der
       Vercel-Function-Invocations dieses Projekts (~91% in Live-Messungen,
       siehe CHANGELOG.md) - jeder offene Tab pollte einzeln, unbegrenzt,
       auch im Hintergrund, ohne dass sich mehrere Tabs eine Antwort teilen
       konnten (Cache-Control musste aus Fairness-Gruenden zwingend no-store
       bleiben - kuenftige Codes durften nie vorab sichtbar sein).

       Ersatz: dieselben 22 generischen Plüshies (alle ausser den 4 fest
       exklusiv woanders erhaeltlichen) fallen jetzt mit 5% Chance pro
       siegendem Teilnehmer beim Weltboss-Raid UND beim Gildenboss (siehe
       raid_finish()/guild_boss_finish() in
       sql/20260927-remove-daily-event-add-boss-plushie-drops.sql) - komplett
       ohne Client-Polling, da beide Systeme ihre Belohnungen ohnehin schon
       einmalig serverseitig beim Boss-Kill vergeben.

       BEWUSST NICHT ENTFERNT: die "daily_event_1/5/15"-Erfolge weiter unten
       sowie die Titel "lucky_one"/"gluecksritter"/"der_erste"/
       "der_schnellste"/"golden_hour_win"/"goldjaeger" - Spieler, die diese
       vor dem 27.09.2026 bereits erspielt haben, behalten ihr Abzeichen
       (ueblich bei einem befristet entfernten Event: Bestandsgewinner
       behalten den Titel, koennen ihn ab jetzt aber nicht mehr NEU
       erspielen). bkmpGetDailyEventWins()/bkmpGetWonGoldenHour() (weiter
       oben in dieser Datei) bleiben deshalb ebenfalls bestehen - sie lesen
       nur noch den zuletzt erreichten, eingefrorenen Stand aus localStorage,
       schreiben ihn aber nirgends mehr neu. Die Tabelle daily_code_events
       bleibt in der DB liegen (Historie, hatte ohnehin nie eine oeffentliche
       Lese-Policy) - kein Sicherheitsrisiko, einfach ungenutzt. */

    /* ---------------- Bestenliste ---------------- */
    let bkmpLeaderboardStats = [];
    let bkmpActiveLeaderboardTab = 'achievements';

    function bkmpAggregateSubmissions(items, nameKey) {
      const counts = new Map();
      (items || []).forEach(item => {
        const name = (item[nameKey] || '').trim();
        if (!name) return;
        const key = name.toLowerCase();
        if (!counts.has(key)) counts.set(key, { name, value: 0 });
        counts.get(key).value += 1;
      });
      return [...counts.values()].sort((a, b) => b.value - a.value);
    }

    function renderLeaderboard() {
      const list = document.getElementById('leaderboardList');
      if (!list) return;
      const myName = bkmpGetMcName().trim().toLowerCase();

      let rows;
      let valueLabel;
      if (bkmpActiveLeaderboardTab === 'achievements') {
        rows = bkmpLeaderboardStats.map(s => ({ name: s.name, value: s.achievementsUnlocked })).sort((a, b) => b.value - a.value);
        valueLabel = v => `${v} Erfolge`;
      } else if (bkmpActiveLeaderboardTab === 'time') {
        rows = bkmpLeaderboardStats.map(s => ({ name: s.name, value: s.minutesSpent })).sort((a, b) => b.value - a.value);
        valueLabel = v => `${v} Min.`;
      } else if (bkmpActiveLeaderboardTab === 'bonks') {
        rows = bkmpLeaderboardStats.map(s => ({ name: s.name, value: s.bonkCount || 0 })).sort((a, b) => b.value - a.value);
        valueLabel = v => `${bkmpFormatBonkCount(v)} Bonk${v === 1 ? '' : 's'}`;
      } else if (bkmpActiveLeaderboardTab === 'cards') {
        rows = bkmpAggregateSubmissions(data.cardCatalog, 'submittedBy');
        valueLabel = v => `${v} Karte${v === 1 ? '' : 'n'}`;
      } else {
        rows = bkmpAggregateSubmissions(data.wishes, 'name');
        valueLabel = v => `${v} Kartenidee${v === 1 ? '' : 'n'}`;
      }

      rows = rows.filter(r => r.value > 0).slice(0, 100);

      if (rows.length === 0) {
        list.innerHTML = '<p class="empty-hint">Noch keine Daten für diese Bestenliste.</p>';
        return;
      }

      list.innerHTML = rows.map((row, i) => {
        const isMe = Boolean(myName) && row.name.trim().toLowerCase() === myName;
        const stat = bkmpLeaderboardStats.find(s => s.name.trim().toLowerCase() === row.name.trim().toLowerCase());
        const title = stat && stat.activeTitle ? stat.activeTitle : '';
        /* Nicht direkt aus stat.activeCosmetic in die Klasse interpolieren -
           das kommt aus player_stats und ist damit ueber die Supabase-API
           theoretisch von jedem eingeloggten Nutzer auf einen beliebigen
           String setzbar (die UI beschraenkt nur die eigene Auswahl, nicht
           was serverseitig ankommt). Erst gegen die bekannte Kosmetik-Liste
           pruefen (wie schon in bkmpApplyActiveCosmetic) - alles andere
           landet sonst ungeescaped in einem class-Attribut und koennte bei
           einem passend gewaehlten String daraus ausbrechen. */
        const knownCosmetic = stat && stat.activeCosmetic && stat.activeCosmetic !== 'default'
          ? BKMP_COSMETICS.find(c => c.id === stat.activeCosmetic)
          : null;
        const cosmeticCls = knownCosmetic ? ` mc-cosmetic-${knownCosmetic.id}` : '';
        const plushie = stat && stat.activePlushie ? BKMP_PLUSHIES.find(p => p.id === stat.activePlushie) : null;
        const plushieImg = plushie ? bkmpPlushieImgHtml(plushie, `class="leaderboard-plushie" title="${escapeHtml(plushie.name)}"`) : '';
        const rankClass = i === 0 ? 'rank-1' : i === 1 ? 'rank-2' : i === 2 ? 'rank-3' : '';
        const medal = bkmpUiMedal(i);
        return `
          <div class="leaderboard-row ${rankClass} ${isMe ? 'is-me' : ''}">
            <span class="leaderboard-rank">${medal}</span>
            <span class="leaderboard-name leaderboard-name-clickable" data-profile-name="${escapeHtml(row.name)}">
              ${plushieImg}<span class="leaderboard-name-wrap${cosmeticCls}"><span class="leaderboard-name-text">${escapeHtml(row.name)}</span></span>${title ? `<span class="leaderboard-title">${escapeHtml(title)}</span>` : ''}
            </span>
            <span class="leaderboard-value">${valueLabel(row.value)}</span>
          </div>`;
      }).join('');
      list.querySelectorAll('.leaderboard-name-clickable').forEach(el => {
        el.addEventListener('click', () => bkmpShowPlayerProfile(el.dataset.profileName));
      });
    }

    /* Baut das Profil-Popup rein aus bereits geladenen bkmpLeaderboardStats -
       kein zusaetzlicher Request pro Klick. Faellt ein Spieler nicht in
       bkmpLeaderboardStats (z. B. noch nie eingeloggt, nur ueber Karten/
       Kartenideen aufgetaucht), wird ein Hinweis statt leerer Werte gezeigt. */
    function bkmpShowPlayerProfile(name) {
      const overlay = document.getElementById('playerProfileOverlay');
      if (!overlay || !name) return;
      const stat = bkmpLeaderboardStats.find(s => (s.name || '').trim().toLowerCase() === name.trim().toLowerCase());

      const nameWrap = document.getElementById('playerProfileNameWrap');
      const knownCosmetic = stat && stat.activeCosmetic && stat.activeCosmetic !== 'default'
        ? BKMP_COSMETICS.find(c => c.id === stat.activeCosmetic)
        : null;
      nameWrap.className = 'leaderboard-name-wrap' + (knownCosmetic ? ` mc-cosmetic-${knownCosmetic.id}` : '');
      nameWrap.textContent = name;

      const titleEl = document.getElementById('playerProfileTitle');
      titleEl.textContent = stat && stat.activeTitle ? stat.activeTitle : '';
      titleEl.style.display = stat && stat.activeTitle ? '' : 'none';

      const plushieEl = document.getElementById('playerProfilePlushie');
      const plushie = stat && stat.activePlushie ? BKMP_PLUSHIES.find(p => p.id === stat.activePlushie) : null;
      plushieEl.innerHTML = plushie ? bkmpPlushieImgHtml(plushie, `title="${escapeHtml(plushie.name)}"`) : '🙂';

      const statsEl = document.getElementById('playerProfileStats');
      if (!stat) {
        statsEl.innerHTML = '<p class="empty-hint">Für diesen Spieler liegen noch keine Erfolge-Daten vor.</p>';
      } else {
        statsEl.innerHTML = `
          <div class="player-profile-stat"><span>🥊 Bonks</span><strong>${bkmpFormatBonkCount(stat.bonkCount || 0)}</strong></div>
          <div class="player-profile-stat"><span>⏱️ Zeit verbracht</span><strong>${stat.minutesSpent || 0} Min.</strong></div>
          <div class="player-profile-stat"><span>🏆 Erfolge</span><strong>${stat.achievementsUnlocked || 0}</strong></div>
          <div class="player-profile-stat"><span>📅 Besuchte Tage</span><strong>${(stat.daysVisited || []).length}</strong></div>
          <div class="player-profile-stat"><span>🥚 Ostereier</span><strong>${(stat.eggsFound || []).length}</strong></div>
        `;
      }
      overlay.classList.add('visible');
    }
    const playerProfileCloseBtn = document.getElementById('playerProfileClose');
    if (playerProfileCloseBtn) playerProfileCloseBtn.addEventListener('click', () => {
      document.getElementById('playerProfileOverlay').classList.remove('visible');
    });

    async function refreshLeaderboardData() {
      if (typeof loadLeaderboardStats !== 'function' || !bkmpGetSupabaseClient()) { renderLeaderboard(); return; }
      try {
        const stats = await loadLeaderboardStats();
        if (stats) bkmpLeaderboardStats = stats.filter(s => !bkmpIsHiddenTestAccount(s.name) && !bkmpIsHiddenFromLeaderboard(s.name));
      } catch (e) {
        console.warn('Bestenliste konnte nicht geladen werden.', e);
      }
      renderLeaderboard();
      /* Bug-Report (15.07.): laedt die Seite direkt auf dem Bestenliste-Tab
         (sessionStorage-Wiederherstellung nach Reload), laeuft goTo() beim
         initialen Laden VOR dieser echten Netzwerkantwort - .panels-viewport
         bleibt dann auf der Hoehe der (fast leeren) Platzhalter-Liste
         eingefroren, obwohl jetzt viel mehr Zeilen drin stehen ("klappt nach
         unten nicht mehr auf"). Hoehe hier nochmal frisch nachziehen, sobald
         die echten Daten wirklich da sind. */
      if (typeof bkmpSyncPanelHeight === 'function') bkmpSyncPanelHeight();
    }

    document.querySelectorAll('.leaderboard-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.leaderboard-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        bkmpActiveLeaderboardTab = btn.dataset.board;
        renderLeaderboard();
      });
    });

    function bkmpNameTier(unlockedCount) {
      if (unlockedCount >= 60) return 3;
      if (unlockedCount >= 25) return 2;
      if (unlockedCount >= 8) return 1;
      return 0;
    }

    function renderAchievementBadge(force) {
      const badge = document.getElementById('mcNameBadge');
      const badgeText = document.getElementById('mcNameBadgeText');
      const badgeIcon = document.getElementById('mcNameBadgeIcon');
      if (!badge || !badgeText) return;
      const name = bkmpGetMcName();
      badge.classList.remove('tier-1', 'tier-2', 'tier-3');
      /* Ohne eingeloggten Account werden Erfolge bewusst NICHT berechnet,
         benachrichtigt oder als Kosmetik angewendet - Fortschritt (Zeit,
         Bonks, Ostereier etc.) sammelt sich zwar weiter lokal, "freigeschaltet"
         wird aber erst sichtbar, sobald ein echter Account existiert. Sobald
         eingeloggt wird, zaehlt der bisher gesammelte lokale Fortschritt
         sofort mit (nichts geht verloren) - nur die Anzeige/Benachrichtigung
         war vorher gesperrt. */
      if (!name) {
        badgeText.textContent = 'Wer bist du?';
        badge.title = '';
        if (badgeIcon) badgeIcon.innerHTML = '⛏️';
        /* Kosmetik-Klasse von einer vorherigen (eingeloggten) Session
           entfernen - sonst bliebe z. B. ein Erfolgs-Glow nach dem
           Ausloggen sichtbar, obwohl gerade kein Account aktiv ist. */
        [...badge.classList].filter(c => c.startsWith('mc-cosmetic-')).forEach(c => badge.classList.remove(c));
        return;
      }
      const ctx = bkmpAchievementContextWithMeta();
      const unlockedCount = BKMP_ACHIEVEMENTS.filter(a => bkmpAchievementUnlocked(a, ctx)).length;
      if (bkmpAchievementNotifyReady && typeof bkmpCheckForNewAchievementUnlocks === 'function') bkmpCheckForNewAchievementUnlocks(ctx);
      bkmpApplyActiveCosmetic(badge, unlockedCount, ctx);
      const activePlushieId = typeof bkmpGetActivePlushie === 'function' ? bkmpGetActivePlushie() : '';
      const activePlushie = activePlushieId && ctx.ownedPlushies.includes(activePlushieId) ? BKMP_PLUSHIES.find(p => p.id === activePlushieId) : null;
      if (badgeIcon) {
        badgeIcon.innerHTML = activePlushie
          ? bkmpPlushieImgHtml(activePlushie, 'class="mc-name-badge-plushie"')
          : '⛏️';
      }
      const activeTitleName = typeof bkmpGetActiveTitleName === 'function' ? bkmpGetActiveTitleName() : '';
      /* 07.08. - von reinem textContent auf innerHTML umgestellt, NUR um dem
         Jake's-Feldfahrt-Titel-Farbverlauf (titleGradient) eine <span> geben
         zu koennen. Fuer JEDEN Titel ohne titleGradient (also praktisch
         alle bisherigen) bleibt die Ausgabe zeichenidentisch zur alten
         textContent-Fassung - name/Titel werden weiterhin vollstaendig per
         escapeHtml() escaped, exakt wie an jeder anderen HTML-bauenden
         Stelle in dieser Datei (z. B. renderTitlesPanel() direkt oberhalb). */
      const activeTitleId = bkmpGetActiveTitle();
      const activeTitleObj = activeTitleId && activeTitleId !== 'none' ? BKMP_TITLES.find(t => t.id === activeTitleId) : null;
      const activeTitleHtml = activeTitleName
        ? ' — ' + (activeTitleObj && activeTitleObj.titleGradient
            ? `<span class="title-gradient-${escapeHtml(activeTitleObj.titleGradient)}">${escapeHtml(activeTitleName)}</span>`
            : escapeHtml(activeTitleName))
        : '';
      badgeText.innerHTML = `${escapeHtml(name)}${activeTitleHtml} · ${unlockedCount}/${bkmpAchievementVisibleTotal(ctx)}`;
      badge.title = 'Deine Erfolge ansehen';
      const activeCosmetic = bkmpGetActiveCosmetic();
      if (!activeCosmetic || activeCosmetic === 'default') {
        const tier = bkmpNameTier(unlockedCount);
        if (tier > 0) badge.classList.add('tier-' + tier);
      }
      /* force=true fuer die Selbstkorrektur-Aufrufe, NACHDEM Pluschies/
         Idle-Dorf-Felder im Hintergrund fertig nachgeladen sind (siehe
         bkmpRefreshOwnedPlushies/bkmpIdlePreloadStateIfNamed) - sonst wuerde
         der davor schon (mit dem noch unvollstaendigen, zu niedrigen
         Zaehler) erfolgte Login-Sync den 45s-Throttle auf den naechsten
         Sync legen und genau den korrigierten, richtigen Wert verschlucken.
         Live beobachtet: frischer/inkognito Login zeigte kurz einen viel zu
         niedrigen Erfolge-Zaehler an, der ohne dieses Erzwingen dauerhaft in
         der Datenbank haengen geblieben waere. */
      if (typeof bkmpSyncPlayerStats === 'function') bkmpSyncPlayerStats(unlockedCount, force);
    }

    /* Bug gefunden 25.07.2026 (Phase 6 QA, Erfolgssystem-Analyse): drei
       Kategorien, die echte Erfolgs-Objekte tatsaechlich tragen ('Gilde' -
       js/systems/bkmp-guild.js, 'Drachenzucht' - idledorf.js,
       'Feedback' - 4 gestaffelte Gruppen weiter oben in dieser Datei),
       fehlten hier komplett. renderAchievementsPanel() iteriert NUR ueber
       diese feste Liste (filtert BKMP_ACHIEVEMENTS pro Eintrag) - Erfolge
       mit einer hier fehlenden Kategorie zaehlten zwar korrekt zu
       unlockedCount/BKMP_ACHIEVEMENTS.length, wurden aber NIE angezeigt,
       liessen sich also nie einsehen (>30 betroffene Erfolge: 9x Gilde,
       12x Drachenzucht, ~10-15x Feedback in 4 gestaffelten Gruppen). Reiner
       Anzeige-Fix (keine Werte/Schwellen/Belohnungen geaendert) -
       Regressionstest in tests/e2e/achievements.spec.js prueft seitdem,
       dass JEDE in BKMP_ACHIEVEMENTS vorkommende category auch hier
       gelistet ist. */
    // 06.09.2026 (per Regressionstest gefunden, siehe Kommentar oben - exakt
    // dieselbe Bugklasse wie am 25.07.2026: "Jake's Feldfahrt" wird von
    // echten Erfolgen als category genutzt, war aber nie hier eingetragen -
    // die betroffenen Erfolge liessen sich dadurch im Panel nie einsehen.
    const BKMP_ACHIEVEMENT_CATEGORY_ORDER = ['Karten', 'Kartenideen', 'BK-Mod & Shops', 'Zeit & Treue', 'Vielfalt', 'Bonk', "Jake's Feldfahrt", 'Idle Dorf', 'Runen', 'Weltboss', 'Arena', 'Gilde', 'Drachenzucht', 'Plüshies', 'Meilensteine', 'Easter Eggs', 'Feedback', 'Sonstiges', '🐉 Drachendorf (Archiv)'];
    const bkmpAchievementCategoryOpen = {};

    function bkmpFormatRelativeTime(iso) {
      const then = new Date(iso).getTime();
      if (isNaN(then)) return null;
      const diffMs = Date.now() - then;
      const minutes = Math.floor(diffMs / 60000);
      if (minutes < 1) return 'gerade eben';
      if (minutes < 60) return `vor ${minutes} Minute${minutes === 1 ? '' : 'n'}`;
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return `vor ${hours} Stunde${hours === 1 ? '' : 'n'}`;
      const days = Math.floor(hours / 24);
      if (days < 30) return `vor ${days} Tag${days === 1 ? '' : 'en'}`;
      return new Date(iso).toLocaleDateString('de-DE');
    }

    /* Bugfix-Durchlauf 25.07.2026 (Nutzerbericht: beim Erfolg "Gildenboss-
       Bezwinger" ist nicht erkennbar, welchen Vorteil der Spieler erhaelt).
       Befund: die Erfolgs-Definition selbst (BKMP_GUILD_ACHIEVEMENTS_EXTRA,
       js/systems/bkmp-guild.js) traegt bewusst KEIN Belohnungsfeld (Kommentar
       dort: "kein Titel/Kosmetik-Reward verknuepft, genau wie bei Weltboss/
       Arena") - das stimmt fuer das Erfolgs-Objekt selbst, ignoriert aber,
       dass es SEHR WOHL einen echten Dauerbonus gibt: window.BKMP_IDLE_TITLES
       (idledorf.js) definiert einen gleichnamigen TITEL 'idletitle_guild_
       boss10' mit effectType:'boss_dmg_pct', effectValue:4 (+4% Bossschaden,
       dauerhaft bei jedem freigeschalteten Gildenboss-Titel aktiv, siehe
       bkmpIdleTitleEffectTotals) - nur eben NIRGENDS auf der Erfolgs-Karte
       selbst sichtbar, nur im separaten Titel-Tab. Betrifft nicht nur diesen
       einen Erfolg: guild_member/guild_leader/guild_level_10 haben exakt
       dasselbe Muster (identisch benannter Titel MIT echtem Bonus). Fix:
       generische Verknuepfung ueber den Namen (die einzige im Code bereits
       vorhandene, nicht erfundene Zuordnung - Erfolge referenzieren keine
       Titel-ID) - macht den ECHTEN, bereits existierenden Bonus auf der
       Erfolgs-Karte sichtbar, erfindet keinen neuen. Erfolge ohne
       gleichnamigen Bonus-Titel (die meisten - z.B. reine Weltboss-/Arena-
       Sammlungserfolge ohne Titel-Pendant) zeigen weiterhin korrekt gar
       keinen Vorteilstext - das ist fuer sie kein Fehler, sondern korrekt
       rein kosmetisch/Sammlung. */
    function bkmpAchievementLinkedTitleBonus(achievement) {
      if (!Array.isArray(window.BKMP_IDLE_TITLES)) return '';
      const title = window.BKMP_IDLE_TITLES.find(t => t.name === achievement.title && t.effectType);
      if (!title) return '';
      return typeof bkmpIdleFormatTitleBonus === 'function' ? bkmpIdleFormatTitleBonus(title) : '';
    }

    function renderAchievementsPanel() {
      const ctx = bkmpAchievementContextWithMeta();
      const list = document.getElementById('achievementsList');
      const unlockedCount = BKMP_ACHIEVEMENTS.filter(a => bkmpAchievementUnlocked(a, ctx)).length;
      const unlockedAtMap = bkmpGetAchievementUnlockedAtMap();
      const latestUnlockIso = Object.values(unlockedAtMap).sort().pop();
      const latestSuffix = latestUnlockIso ? ` Zuletzt freigeschaltet: ${bkmpFormatRelativeTime(latestUnlockIso)}.` : '';
      document.getElementById('achievementsSummary').textContent = `${unlockedCount} von ${bkmpAchievementVisibleTotal(ctx)} Erfolgen freigeschaltet.${latestSuffix}`;

      const newAchievementBadge = bkmpNewBadgeChecker('achievements');
      list.innerHTML = BKMP_ACHIEVEMENT_CATEGORY_ORDER.map(category => {
        let items = BKMP_ACHIEVEMENTS.filter(a => a.category === category);
        if (items.length === 0) return '';
        const unlockedInCategory = items.filter(a => bkmpAchievementUnlocked(a, ctx)).length;
        const isArchiv = items[0].archiv === true;
        /* Archiv: erreichte zuerst, die nicht erreichten ausgegraut dahinter. */
        if (isArchiv) items = [...items.filter(a => bkmpAchievementUnlocked(a, ctx)), ...items.filter(a => !bkmpAchievementUnlocked(a, ctx))];
        const isOpen = bkmpAchievementCategoryOpen[category] || false;
        const rows = items.map(a => {
          const unlocked = bkmpAchievementUnlocked(a, ctx);
          if (a.archiv) {
            const archivAt = unlocked ? (bkmpFormatAchievementUnlockedAt(a.id) || 'Datum unbekannt') : '';
            return `
            <div class="achievement-row achievement-archiv ${unlocked ? 'unlocked' : 'locked'}">
              <span class="achievement-icon">${unlocked ? '✅' : '🔒'}</span>
              <div class="achievement-body">
                <div class="achievement-title">${escapeHtml(a.title)}<span class="achievement-archiv-tag">${escapeHtml(a.archivBereich || 'Idle Dorf')}</span></div>
                <div class="achievement-desc">${escapeHtml(a.desc)}</div>
                ${unlocked
                  ? `<div class="achievement-unlocked-at">Freigeschaltet am ${escapeHtml(archivAt)}</div>`
                  : '<div class="achievement-archiv-note">Nicht mehr erreichbar – das Drachendorf macht Pause.</div>'}
              </div>
            </div>`;
          }
          const progress = a.progress ? a.progress(ctx) : null;
          /* Bug gefunden 25.07.2026 (Phase 6 QA): bei progress[1]===0 (z.B.
             "Streaming-Marathon", wenn aktuell kein Streamer konfiguriert
             ist - eligible.length kann 0 sein) ergab progress[0]/progress[1]
             eine Division durch 0 (NaN), Math.min(100, NaN) bleibt NaN -
             der Fortschrittsbalken bekam ein ungueltiges "width:NaN%". Reiner
             Anzeige-Fix (0 Ziel = 0% statt NaN%, passt zum check(ctx), das
             fuer eligible.length===0 ebenfalls false/gesperrt liefert - kein
             widerspruechliches "100% aber gesperrt"). */
          const progressPct = progress && progress[1] > 0 ? Math.min(100, (progress[0] / progress[1]) * 100) : 0;
          const progressHtml = progress ? `
            <div class="achievement-progress"><div class="achievement-progress-bar" style="width:${progressPct}%"></div></div>
            <span class="achievement-progress-label">${Math.min(progress[0], progress[1])}/${progress[1]}</span>` : '';
          const displayTitle = unlocked && a.revealName ? a.revealName : a.title;
          const unlockedAtLabel = unlocked ? (bkmpFormatAchievementUnlockedAt(a.id) || 'Datum unbekannt') : '';
          const linkedBonus = bkmpAchievementLinkedTitleBonus(a);
          const bonusHtml = linkedBonus
            ? `<div class="achievement-bonus">${unlocked ? '🏅' : '🔒'} Titel-Bonus: ${escapeHtml(linkedBonus)}${unlocked ? '' : ' (nach Freischaltung aktiv)'}</div>`
            : '';
          return `
            <div class="achievement-row ${unlocked ? 'unlocked' : 'locked'}">
              ${newAchievementBadge(a.id)}
              <span class="achievement-icon">${unlocked ? '✅' : '🔒'}</span>
              <div class="achievement-body">
                <div class="achievement-title">${escapeHtml(displayTitle)}</div>
                <div class="achievement-desc">${a.hint ? escapeHtml(a.hint) : escapeHtml(a.desc)}</div>
                ${bonusHtml}
                ${unlocked ? `<div class="achievement-unlocked-at">Freigeschaltet am ${escapeHtml(unlockedAtLabel)}</div>` : ''}
                ${progressHtml}
              </div>
            </div>`;
        }).join('');
        return `
          <div class="achievement-category">
            <button type="button" class="achievement-category-head" data-category="${escapeHtml(category)}">
              <span class="achievement-category-toggle">${isOpen ? '▾' : '▸'}</span>
              <span class="achievement-category-title">${escapeHtml(category)}</span>
              <span class="achievement-category-count">${isArchiv ? `${unlockedInCategory} erreicht` : `${unlockedInCategory}/${items.length}`}</span>
            </button>
            <div class="achievement-category-body" ${isOpen ? '' : 'style="display:none;"'}>${rows}</div>
          </div>`;
      }).join('');

      list.querySelectorAll('.achievement-category-head').forEach(btn => {
        btn.addEventListener('click', () => {
          const category = btn.dataset.category;
          bkmpAchievementCategoryOpen[category] = !bkmpAchievementCategoryOpen[category];
          renderAchievementsPanel();
        });
      });
      bkmpMarkAllSeen('achievements', BKMP_ACHIEVEMENTS.map(a => a.id));
    }

    const mcNameOverlay = document.getElementById('mcNameOverlay');
    const mcNameBadge = document.getElementById('mcNameBadge');
    const achievementsOverlay = document.getElementById('achievementsOverlay');

    /* ---------------- Login/Registrieren ("Wer bist du?") ---------------- */
    const mcAuthTitle = document.getElementById('mcAuthTitle');
    const mcAuthSubtitle = document.getElementById('mcAuthSubtitle');
    const mcAuthName = document.getElementById('mcAuthName');
    const mcAuthPassword = document.getElementById('mcAuthPassword');
    const mcAuthPasswordLabel = document.getElementById('mcAuthPasswordLabel');
    const mcAuthPasswordRepeatField = document.getElementById('mcAuthPasswordRepeatField');
    const mcAuthPasswordRepeat = document.getElementById('mcAuthPasswordRepeat');
    const mcAuthError = document.getElementById('mcAuthError');
    const mcAuthSubmit = document.getElementById('mcAuthSubmit');
    const mcAuthSwitchBtn = document.getElementById('mcAuthSwitchBtn');
    let mcAuthMode = 'login';

    function mcAuthShowError(message) {
      mcAuthError.textContent = message || '';
      mcAuthError.style.display = message ? '' : 'none';
    }

    function mcAuthApplyMode() {
      mcAuthShowError('');
      if (mcAuthMode === 'register') {
        mcAuthTitle.textContent = 'Wer bist du?';
        mcAuthSubtitle.textContent = 'Erstelle einen Account, damit dein Fortschritt (Erfolge, Plüschies) auf Handy, Laptop und PC gleich bleibt.';
        mcAuthPasswordLabel.textContent = 'Passwort erstellen';
        mcAuthPasswordRepeatField.style.display = '';
        mcAuthSubmit.textContent = 'Account erstellen';
        mcAuthSwitchBtn.textContent = 'Du hast dich schon registriert? Hier anmelden';
      } else {
        mcAuthTitle.textContent = 'Anmelden';
        mcAuthSubtitle.textContent = 'Melde dich mit deinem Ingame-Namen und Passwort an.';
        mcAuthPasswordLabel.textContent = 'Passwort';
        mcAuthPasswordRepeatField.style.display = 'none';
        mcAuthSubmit.textContent = 'Anmelden';
        mcAuthSwitchBtn.textContent = 'Noch keinen Account? Registrieren';
      }
    }

    function mcAuthResetForm() {
      mcAuthMode = 'login';
      mcAuthName.value = '';
      mcAuthPassword.value = '';
      mcAuthPasswordRepeat.value = '';
      mcAuthApplyMode();
    }

    if (mcAuthSwitchBtn) {
      mcAuthSwitchBtn.addEventListener('click', () => {
        mcAuthMode = mcAuthMode === 'register' ? 'login' : 'register';
        mcAuthApplyMode();
      });
    }

    function mcAuthSetupPasswordToggle(inputId, btnId) {
      const input = document.getElementById(inputId);
      const btn = document.getElementById(btnId);
      if (!input || !btn) return;
      btn.addEventListener('click', () => {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = show ? '&#128584;' : '&#128065;';
        btn.setAttribute('aria-label', show ? 'Passwort verbergen' : 'Passwort anzeigen');
      });
    }
    mcAuthSetupPasswordToggle('mcAuthPassword', 'mcAuthPasswordToggle');
    mcAuthSetupPasswordToggle('mcAuthPasswordRepeat', 'mcAuthPasswordRepeatToggle');

    async function mcAuthSubmitHandler() {
      const name = mcAuthName.value.trim();
      const password = mcAuthPassword.value;
      if (!name) { mcAuthShowError('Bitte deinen Ingame-Namen eintragen.'); mcAuthName.focus(); return; }
      if (!password) { mcAuthShowError('Bitte ein Passwort eintragen.'); mcAuthPassword.focus(); return; }
      if (mcAuthMode === 'register' && password !== mcAuthPasswordRepeat.value) {
        mcAuthShowError('Die Passwörter stimmen nicht überein.');
        mcAuthPasswordRepeat.focus();
        return;
      }
      mcAuthShowError('');
      mcAuthSubmit.disabled = true;
      const originalLabel = mcAuthSubmit.textContent;
      mcAuthSubmit.textContent = 'Wird geladen...';
      /* Bug-Report 17.07. (ByAlex0/ChronoKora): Account auf dem Handy
         gewechselt (zweiten Account angelegt, dann zurueck auf den
         Hauptaccount eingeloggt) - danach war der Hauptaccount auf einen
         quasi frischen Spielstand zurueckgesetzt (Level 13 statt hoch
         entwickelt, Prestige/Runen/Erfolge in ihren EIGENEN Tabellen aber
         unangetastet - per Live-DB-Check bestaetigt). Ursache: der Idle-Dorf-
         Kampf-Loop laeuft bewusst im Hintergrund weiter, auch bei
         geschlossenem Fenster (siehe bkmpIdleCloseModal) - signInWithPassword/
         signUp tauschen die Supabase-Session sofort aus, OHNE dass
         bkmpIdleState/bkmpPrestigeState (noch vom VORHERIGEN Account im
         Speicher) je zurueckgesetzt werden. Der naechste Autosave speichert
         dann den alten In-Memory-Spielstand unter der NEUEN Session, also im
         Datensatz des gerade aktiven Accounts. Fix: vor dem eigentlichen
         Login/Registrieren den Spielstand des BISHERIGEN Accounts (falls
         einer aktiv war) noch unter dessen eigener, noch gueltiger Session
         final speichern und den Kampf-Loop stoppen; wechselt der Name danach
         wirklich, per vollem Reload neu starten statt in-place
         weiterzumachen - garantiert einen sauberen Zustand fuer JEDES
         Account-gebundene Feature (Raid, Gilde, Arena, ...), nicht nur fuers
         Idle-Dorf. */
      const previousName = typeof bkmpGetMcName === 'function' ? bkmpGetMcName() : '';
      if (previousName) {
        if (typeof bkmpIdleStopLoop === 'function') bkmpIdleStopLoop();
        if (typeof bkmpIdleFlushSync === 'function') { try { await bkmpIdleFlushSync(); } catch (e) {} }
        if (typeof bkmpPrestigeFlushSyncNow === 'function') { try { await bkmpPrestigeFlushSyncNow(); } catch (e) {} }
      }
      try {
        const result = mcAuthMode === 'register'
          ? await bkmpPlayerRegister(name, password)
          : await bkmpPlayerLogin(name, password);
        const canonicalName = await bkmpMergeRemoteStatsIntoLocal(result.displayName);
        if (previousName && previousName.trim().toLowerCase() !== canonicalName.trim().toLowerCase()) {
          bkmpSetMcName(canonicalName);
          location.reload();
          return;
        }
        bkmpAchievementNotifyReady = false;
        bkmpSetMcName(canonicalName);
        bkmpClaimAndWatchSession(canonicalName, true);
        mcNameOverlay.classList.remove('visible');
        renderAchievementBadge();
        bkmpRefreshOwnedPlushies();
        bkmpRefreshMyWishVotes();
        if (typeof bkmpRefreshCardSaleSellerDash === 'function') bkmpRefreshCardSaleSellerDash();
        if (typeof bkmpSpawnDerLiberFigures === 'function') bkmpSpawnDerLiberFigures();
        window.setTimeout(() => {
          bkmpAchievementNotifyReady = true;
          renderAchievementBadge(true);
        }, 3000);
      } catch (e) {
        mcAuthShowError(e && e.message ? e.message : 'Das hat leider nicht geklappt. Bitte versuche es erneut.');
      } finally {
        mcAuthSubmit.disabled = false;
        mcAuthSubmit.textContent = originalLabel;
      }
    }

    if (mcAuthSubmit) mcAuthSubmit.addEventListener('click', mcAuthSubmitHandler);
    [mcAuthName, mcAuthPassword, mcAuthPasswordRepeat].forEach(input => {
      if (input) input.addEventListener('keydown', e => { if (e.key === 'Enter') mcAuthSubmitHandler(); });
    });

    if (mcNameBadge) {
      mcNameBadge.addEventListener('click', () => {
        if (bkmpGetMcName()) {
          bkmpTrackPanelOpen();
          document.getElementById('achievementsSubtabAchievements').classList.add('active');
          document.getElementById('achievementsSubtabCosmetics').classList.remove('active');
          document.getElementById('achievementsSubtabTitles').classList.remove('active');
          document.getElementById('achievementsSubtabPlushies').classList.remove('active');
          document.getElementById('achievementsList').style.display = '';
          document.getElementById('cosmeticsList').style.display = 'none';
          document.getElementById('titlesList').style.display = 'none';
          document.getElementById('plushiesPanel').style.display = 'none';
          renderAchievementsPanel();
          achievementsOverlay.classList.add('visible');
        } else {
          mcAuthResetForm();
          mcNameOverlay.classList.add('visible');
          mcAuthName.focus();
        }
      });
    }
    /* Oben-mittig-Werbe-Pille fuer die Mod-Verbindung (06.09.2026) - oeffnet
       das Erfolge-Panel direkt auf dem "Minecraft-Mod"-Tab statt erst ueber
       das Profil-Badge -> Erfolge -> Minecraft-Mod klicken zu muessen.
       Direkte getElementById-Manipulation statt ueber das erst weiter unten
       deklarierte bkmpAchievementSubtabs-Array, identisches Muster wie der
       mcNameBadge-Handler direkt darueber. */
    const modCtaTopButton = document.getElementById('modCtaTopButton');
    if (modCtaTopButton) {
      modCtaTopButton.addEventListener('click', () => {
        if (bkmpGetMcName()) {
          bkmpTrackPanelOpen();
          document.getElementById('achievementsSubtabAchievements').classList.remove('active');
          document.getElementById('achievementsSubtabCosmetics').classList.remove('active');
          document.getElementById('achievementsSubtabTitles').classList.remove('active');
          document.getElementById('achievementsSubtabPlushies').classList.remove('active');
          document.getElementById('achievementsSubtabModLink').classList.add('active');
          document.getElementById('achievementsList').style.display = 'none';
          document.getElementById('cosmeticsList').style.display = 'none';
          document.getElementById('titlesList').style.display = 'none';
          document.getElementById('plushiesPanel').style.display = 'none';
          document.getElementById('modLinkPanel').style.display = '';
          renderModLinkPanel();
          achievementsOverlay.classList.add('visible');
        } else {
          mcAuthResetForm();
          mcNameOverlay.classList.add('visible');
          mcAuthName.focus();
        }
      });
    }

    const mcNameSkipBtn = document.getElementById('mcNameSkip');
    if (mcNameSkipBtn) mcNameSkipBtn.addEventListener('click', () => mcNameOverlay.classList.remove('visible'));

    /* ---------------- Easter Egg: "AD-Free" (Idle-Dorf) ----------------
       Sieht aus wie ein typischer Werbung-entfernen-Button, ist aber reiner
       Spass - die Seite hat nie Werbung. Egal welchen der beiden Wege der
       Spieler waehlt (direkt "Auto wollen" ODER erst "Danke!" -> "Wirklich
       sicher?" -> "Hast Recht"), landet er am Ende immer beim selben
       Auto-Pluschie-Popup. BKMP_ADFREE_CODE wird NIE angezeigt, sondern nur
       im Hintergrund automatisch eingeloest (siehe redeemPlushieCode) -
       reuse desselben faelschungssicheren Codes-Systems wie Koras
       Easter-Egg-Pluschie, is_reusable=true erlaubt jedem Account genau
       eine Einloesung (siehe supabase-adfree-easter-egg.sql). */
    const BKMP_ADFREE_CODE = 'ADFREE-RANDOMAUTO-EGG';
    const idleAdFreeBtn = document.getElementById('idleAdFreeBtn');
    const adFreePopup1 = document.getElementById('adFreePopup1');
    const adFreePopupSure = document.getElementById('adFreePopupSure');
    const adFreePopupCar = document.getElementById('adFreePopupCar');
    function bkmpAdFreeSyncButton() {
      if (!idleAdFreeBtn) return;
      idleAdFreeBtn.style.display = bkmpGetEggsFound().includes('adfree') ? 'none' : '';
    }
    async function bkmpAdFreeGrantReward() {
      if (typeof bkmpMarkEggFound === 'function') bkmpMarkEggFound('adfree');
      bkmpAdFreeSyncButton();
      const name = bkmpGetMcName();
      if (name && typeof redeemPlushieCode === 'function') {
        try { await redeemPlushieCode(BKMP_ADFREE_CODE, name); } catch (e) {}
      }
      if (typeof renderAchievementBadge === 'function') renderAchievementBadge(true);
    }
    if (idleAdFreeBtn) idleAdFreeBtn.addEventListener('click', () => adFreePopup1.classList.add('visible'));
    const adFreeThanksBtn = document.getElementById('adFreeThanksBtn');
    if (adFreeThanksBtn) adFreeThanksBtn.addEventListener('click', () => {
      adFreePopup1.classList.remove('visible');
      adFreePopupSure.classList.add('visible');
    });
    const adFreeWantCarBtn = document.getElementById('adFreeWantCarBtn');
    if (adFreeWantCarBtn) adFreeWantCarBtn.addEventListener('click', () => {
      adFreePopup1.classList.remove('visible');
      adFreePopupCar.classList.add('visible');
    });
    const adFreeSureBtn = document.getElementById('adFreeSureBtn');
    if (adFreeSureBtn) adFreeSureBtn.addEventListener('click', () => {
      adFreePopupSure.classList.remove('visible');
      adFreePopupCar.classList.add('visible');
    });
    const adFreeCarConfirmBtn = document.getElementById('adFreeCarConfirmBtn');
    if (adFreeCarConfirmBtn) adFreeCarConfirmBtn.addEventListener('click', () => {
      adFreePopupCar.classList.remove('visible');
      bkmpAdFreeGrantReward();
    });
    bkmpAdFreeSyncButton();

    /* ---------------- Umfrage-Banner (oben mittig) ----------------
       Stimme ist ueber poll_votes (siehe supabase-polls-schema.sql) auf 1x
       pro Account und Umfrage begrenzt - serverseitig per
       Unique-Constraint (poll_id, auth_user_id), nicht nur hier im Client.
       "Schliessen" merkt sich das nur fuer diese Browser-Session
       (sessionStorage) - beim naechsten Seitenaufruf erscheint eine noch
       nicht beantwortete Umfrage wieder, genau wie gefordert. */
    const BKMP_POLL_DISMISSED_PREFIX = 'bkmp-poll-dismissed-';
    function bkmpPollDismissedThisSession(pollId) {
      try { return sessionStorage.getItem(BKMP_POLL_DISMISSED_PREFIX + pollId) === '1'; } catch (e) { return false; }
    }
    function bkmpMarkPollDismissed(pollId) {
      try { sessionStorage.setItem(BKMP_POLL_DISMISSED_PREFIX + pollId, '1'); } catch (e) {}
    }
    const pollBanner = document.getElementById('pollBanner');
    const pollBannerQuestion = document.getElementById('pollBannerQuestion');
    const pollBannerActions = document.getElementById('pollBannerActions');
    const pollBannerResults = document.getElementById('pollBannerResults');
    const pollBannerYesBtn = document.getElementById('pollBannerYesBtn');
    const pollBannerNoBtn = document.getElementById('pollBannerNoBtn');
    const pollBannerCloseBtn = document.getElementById('pollBannerCloseBtn');
    let bkmpCurrentPoll = null;

    function bkmpRenderPollResults(poll) {
      const total = Number(poll.yes_votes || 0) + Number(poll.no_votes || 0);
      const yesPct = total > 0 ? Math.round((poll.yes_votes / total) * 100) : 0;
      const noPct = total > 0 ? 100 - yesPct : 0;
      pollBannerResults.innerHTML = `
        <div class="poll-banner-result-row"><span>👍</span><div class="poll-banner-result-bar"><div class="poll-banner-result-fill poll-banner-result-fill-yes" style="width:${yesPct}%"></div></div><span>${yesPct}%</span></div>
        <div class="poll-banner-result-row"><span>👎</span><div class="poll-banner-result-bar"><div class="poll-banner-result-fill poll-banner-result-fill-no" style="width:${noPct}%"></div></div><span>${noPct}%</span></div>
      `;
      pollBannerResults.style.display = '';
      pollBannerActions.style.display = 'none';
    }
    function bkmpShowPollVoted(poll, myAnswer) {
      pollBanner.classList.add('poll-banner-voted');
      bkmpRenderPollResults(poll);
      pollBannerYesBtn.classList.toggle('poll-banner-btn-selected', myAnswer === 'yes');
      pollBannerNoBtn.classList.toggle('poll-banner-btn-selected', myAnswer === 'no');
    }
    async function bkmpInitPollBanner() {
      if (typeof loadActivePoll !== 'function') return;
      const poll = await loadActivePoll().catch(() => null);
      if (!poll) { pollBanner.style.display = 'none'; bkmpCurrentPoll = null; return; }
      bkmpCurrentPoll = poll;
      pollBannerQuestion.textContent = poll.question;
      pollBannerYesBtn.disabled = false;
      pollBannerNoBtn.disabled = false;
      pollBannerYesBtn.classList.remove('poll-banner-btn-selected');
      pollBannerNoBtn.classList.remove('poll-banner-btn-selected');
      pollBanner.classList.remove('poll-banner-voted');
      pollBannerResults.style.display = 'none';
      pollBannerActions.style.display = '';

      const myVote = typeof loadMyPollVote === 'function' ? await loadMyPollVote(poll.id).catch(() => null) : null;
      if (myVote) {
        pollBannerYesBtn.disabled = true;
        pollBannerNoBtn.disabled = true;
        bkmpShowPollVoted(poll, myVote);
        pollBanner.style.display = '';
        return;
      }
      pollBanner.style.display = bkmpPollDismissedThisSession(poll.id) ? 'none' : '';
    }
    async function bkmpHandlePollVote(answer) {
      if (!bkmpCurrentPoll) return;
      pollBannerYesBtn.disabled = true;
      pollBannerNoBtn.disabled = true;
      try {
        const updated = await submitPollVote(bkmpCurrentPoll.id, answer);
        if (updated) bkmpCurrentPoll = updated;
        bkmpShowPollVoted(bkmpCurrentPoll, answer);
        window.setTimeout(() => { pollBanner.style.display = 'none'; }, 2400);
      } catch (e) {
        if (e && e.message === 'already_voted') {
          const myVote = await loadMyPollVote(bkmpCurrentPoll.id).catch(() => answer);
          bkmpShowPollVoted(bkmpCurrentPoll, myVote || answer);
        } else if (e && e.message === 'not_authenticated') {
          pollBannerYesBtn.disabled = false;
          pollBannerNoBtn.disabled = false;
          mcAuthResetForm();
          mcNameOverlay.classList.add('visible');
          mcAuthName.focus();
        } else {
          pollBannerYesBtn.disabled = false;
          pollBannerNoBtn.disabled = false;
        }
      }
    }
    if (pollBannerYesBtn) pollBannerYesBtn.addEventListener('click', () => bkmpHandlePollVote('yes'));
    if (pollBannerNoBtn) pollBannerNoBtn.addEventListener('click', () => bkmpHandlePollVote('no'));
    if (pollBannerCloseBtn) pollBannerCloseBtn.addEventListener('click', () => {
      if (bkmpCurrentPoll) bkmpMarkPollDismissed(bkmpCurrentPoll.id);
      pollBanner.style.display = 'none';
    });
    bkmpInitPollBanner();

    const achievementsSubtabAchievements = document.getElementById('achievementsSubtabAchievements');
    const achievementsSubtabCosmetics = document.getElementById('achievementsSubtabCosmetics');
    const achievementsSubtabTitles = document.getElementById('achievementsSubtabTitles');
    const achievementsSubtabPlushies = document.getElementById('achievementsSubtabPlushies');
    const achievementsSubtabModLink = document.getElementById('achievementsSubtabModLink');
    const achievementsListEl = document.getElementById('achievementsList');
    const cosmeticsListEl = document.getElementById('cosmeticsList');
    const titlesListEl = document.getElementById('titlesList');
    const plushiesPanelEl = document.getElementById('plushiesPanel');
    const modLinkPanelEl = document.getElementById('modLinkPanel');
    const bkmpAchievementSubtabs = [
      { btn: achievementsSubtabAchievements, panel: achievementsListEl, render: null },
      { btn: achievementsSubtabCosmetics, panel: cosmeticsListEl, render: renderCosmeticsPanel },
      { btn: achievementsSubtabTitles, panel: titlesListEl, render: renderTitlesPanel },
      { btn: achievementsSubtabPlushies, panel: plushiesPanelEl, render: renderPlushiesPanel },
      { btn: achievementsSubtabModLink, panel: modLinkPanelEl, render: renderModLinkPanel }
    ];
    bkmpAchievementSubtabs.forEach(({ btn, panel, render }) => {
      if (!btn) return;
      btn.addEventListener('click', () => {
        bkmpAchievementSubtabs.forEach(other => {
          other.btn.classList.toggle('active', other.btn === btn);
          other.panel.style.display = other.btn === btn ? '' : 'none';
        });
        if (typeof render === 'function') render();
      });
    });

    const achievementsCloseBtn = document.getElementById('achievementsClose');
    if (achievementsCloseBtn) achievementsCloseBtn.addEventListener('click', () => achievementsOverlay.classList.remove('visible'));
    const achievementsChangeNameBtn = document.getElementById('achievementsChangeName');
    if (achievementsChangeNameBtn) {
      achievementsChangeNameBtn.addEventListener('click', async () => {
        achievementsChangeNameBtn.disabled = true;
        if (typeof bkmpStopSessionWatch === 'function') bkmpStopSessionWatch();
        if (typeof bkmpGuildStopPresenceHeartbeat === 'function') bkmpGuildStopPresenceHeartbeat();
        try { await bkmpPlayerLogout(); } catch (e) { console.warn('Ausloggen fehlgeschlagen.', e); }
        bkmpSetMcName('');
        /* Spieler-Wunsch (14.07., nach mehreren Umgehungsversuchen ueber
           immer neue Accounts): der Bonk-Zaehler ist rein lokal im
           localStorage gespeichert (geraetegebunden, nicht account-
           gebunden) - beim Account-Wechsel "erbte" ein neuer Account sonst
           den vollen lokalen Stand des vorherigen (siehe
           bkmpMergeRemoteStatsIntoLocal: nimmt das Maximum aus lokal/remote).
           Beim Ausloggen jetzt auf 0 zuruecksetzen, damit ein danach neu
           registrierter/eingeloggter Account wirklich bei seinem EIGENEN
           Server-Stand startet. Fuer denselben Account erneut einzuloggen
           bleibt verlustfrei, weil der echte Stand ja schon serverseitig
           synchronisiert ist und beim naechsten Login von dort geladen wird. */
        bkmpSetBonkCount(0);
        if (typeof bkmpUpdateBonkBadge === 'function') bkmpUpdateBonkBadge(0);
        bkmpOwnedPlushies = [];
        try { localStorage.removeItem(BKMP_OWNED_PLUSHIES_CACHE_KEY); } catch (e) {}
        try { localStorage.removeItem('bkmp-idle-achievement-fields-cache'); } catch (e) {}
        bkmpMyWishVotes = {};
        renderWishes();
        achievementsChangeNameBtn.disabled = false;
        achievementsOverlay.classList.remove('visible');
        renderAchievementBadge();
      });
    }

    /* ---------------- Namen aendern (30-Tage-Cooldown) ---------------- */
    const renameOverlay = document.getElementById('renameOverlay');
    const renameInfo = document.getElementById('renameInfo');
    const renameFormFields = document.getElementById('renameFormFields');
    const renameNewName = document.getElementById('renameNewName');
    const renameError = document.getElementById('renameError');
    const renameSubmitBtn = document.getElementById('renameSubmit');
    const renameCancelBtn = document.getElementById('renameCancel');

    function renameShowError(message) {
      renameError.textContent = message || '';
      renameError.style.display = message ? '' : 'none';
    }

    const achievementsRenameBtn = document.getElementById('achievementsRenameBtn');
    if (achievementsRenameBtn) {
      achievementsRenameBtn.addEventListener('click', async () => {
        renameShowError('');
        renameNewName.value = '';
        let cooldownUntil = null;
        try {
          const remote = typeof loadPlayerStatsByName === 'function' ? await loadPlayerStatsByName(bkmpGetMcName()) : null;
          if (remote && remote.lastNameChangeAt) {
            const nextAllowed = remote.lastNameChangeAt + 30 * 24 * 60 * 60 * 1000;
            if (nextAllowed > Date.now()) cooldownUntil = nextAllowed;
          }
        } catch (e) { console.warn('Cooldown-Status konnte nicht geladen werden.', e); }

        if (cooldownUntil) {
          renameInfo.textContent = `Nächste Namensänderung möglich am ${new Date(cooldownUntil).toLocaleDateString('de-DE')}.`;
          renameFormFields.style.display = 'none';
          renameSubmitBtn.style.display = 'none';
        } else {
          renameInfo.textContent = 'Dein Ingame-Name kann alle 30 Tage einmal geändert werden.';
          renameFormFields.style.display = '';
          renameSubmitBtn.style.display = '';
        }
        achievementsOverlay.classList.remove('visible');
        renameOverlay.classList.add('visible');
      });
    }
    if (renameCancelBtn) renameCancelBtn.addEventListener('click', () => renameOverlay.classList.remove('visible'));
    if (renameSubmitBtn) {
      renameSubmitBtn.addEventListener('click', async () => {
        const newName = renameNewName.value.trim();
        if (!newName) { renameShowError('Bitte einen Namen eintragen.'); renameNewName.focus(); return; }
        renameShowError('');
        renameSubmitBtn.disabled = true;
        const originalLabel = renameSubmitBtn.textContent;
        renameSubmitBtn.textContent = 'Wird gespeichert...';
        try {
          const canonicalName = await bkmpPlayerRename(newName);
          bkmpSetMcName(canonicalName);
          renameOverlay.classList.remove('visible');
          renderAchievementBadge();
        } catch (e) {
          renameShowError(e && e.message ? e.message : 'Der Name konnte nicht geändert werden.');
        } finally {
          renameSubmitBtn.disabled = false;
          renameSubmitBtn.textContent = originalLabel;
        }
      });
    }
    if (renameNewName) renameNewName.addEventListener('keydown', e => { if (e.key === 'Enter') renameSubmitBtn.click(); });

    /* ---------------- Passwort aendern (waehrend eingeloggt) ---------------- */
    const passwordChangeOverlay = document.getElementById('passwordChangeOverlay');
    const passwordChangeNew = document.getElementById('passwordChangeNew');
    const passwordChangeRepeat = document.getElementById('passwordChangeRepeat');
    const passwordChangeError = document.getElementById('passwordChangeError');
    const passwordChangeSubmitBtn = document.getElementById('passwordChangeSubmit');
    const passwordChangeCancelBtn = document.getElementById('passwordChangeCancel');
    mcAuthSetupPasswordToggle('passwordChangeNew', 'passwordChangeNewToggle');
    mcAuthSetupPasswordToggle('passwordChangeRepeat', 'passwordChangeRepeatToggle');

    function passwordChangeShowError(message) {
      passwordChangeError.textContent = message || '';
      passwordChangeError.style.display = message ? '' : 'none';
    }

    const achievementsChangePasswordBtn = document.getElementById('achievementsChangePasswordBtn');
    if (achievementsChangePasswordBtn) {
      achievementsChangePasswordBtn.addEventListener('click', () => {
        passwordChangeShowError('');
        passwordChangeNew.value = '';
        passwordChangeRepeat.value = '';
        achievementsOverlay.classList.remove('visible');
        passwordChangeOverlay.classList.add('visible');
      });
    }
    if (passwordChangeCancelBtn) passwordChangeCancelBtn.addEventListener('click', () => passwordChangeOverlay.classList.remove('visible'));
    if (passwordChangeSubmitBtn) {
      passwordChangeSubmitBtn.addEventListener('click', async () => {
        const newPassword = passwordChangeNew.value;
        const repeatPassword = passwordChangeRepeat.value;
        if (!newPassword || newPassword.length < 6) { passwordChangeShowError('Das Passwort braucht mindestens 6 Zeichen.'); passwordChangeNew.focus(); return; }
        if (newPassword !== repeatPassword) { passwordChangeShowError('Die Passwörter stimmen nicht überein.'); passwordChangeRepeat.focus(); return; }
        passwordChangeShowError('');
        passwordChangeSubmitBtn.disabled = true;
        const originalLabel = passwordChangeSubmitBtn.textContent;
        passwordChangeSubmitBtn.textContent = 'Wird gespeichert...';
        try {
          await bkmpPlayerChangePassword(newPassword);
          passwordChangeOverlay.classList.remove('visible');
          alert('Dein Passwort wurde geändert.');
        } catch (e) {
          passwordChangeShowError(e && e.message ? e.message : 'Das Passwort konnte nicht geändert werden.');
        } finally {
          passwordChangeSubmitBtn.disabled = false;
          passwordChangeSubmitBtn.textContent = originalLabel;
        }
      });
    }
    if (passwordChangeRepeat) passwordChangeRepeat.addEventListener('keydown', e => { if (e.key === 'Enter') passwordChangeSubmitBtn.click(); });

    /* ---------------- Account loeschen (10s-Bedenkzeit) ---------------- */
    const deleteAccountOverlay = document.getElementById('deleteAccountOverlay');
    const deleteAccountError = document.getElementById('deleteAccountError');
    const deleteAccountConfirmBtn = document.getElementById('deleteAccountConfirm');
    const deleteAccountCancelBtn = document.getElementById('deleteAccountCancel');
    const achievementsDeleteAccountBtn = document.getElementById('achievementsDeleteAccountBtn');
    let deleteAccountCountdownTimer = null;

    function deleteAccountShowError(message) {
      deleteAccountError.textContent = message || '';
      deleteAccountError.style.display = message ? '' : 'none';
    }
    function deleteAccountStopCountdown() {
      if (deleteAccountCountdownTimer) { clearInterval(deleteAccountCountdownTimer); deleteAccountCountdownTimer = null; }
    }
    function deleteAccountStartCountdown() {
      deleteAccountStopCountdown();
      let secondsLeft = 10;
      deleteAccountConfirmBtn.disabled = true;
      deleteAccountConfirmBtn.textContent = `Endgültig löschen (${secondsLeft})`;
      deleteAccountCountdownTimer = window.setInterval(() => {
        secondsLeft -= 1;
        if (secondsLeft <= 0) {
          deleteAccountStopCountdown();
          deleteAccountConfirmBtn.disabled = false;
          deleteAccountConfirmBtn.textContent = 'Endgültig löschen';
        } else {
          deleteAccountConfirmBtn.textContent = `Endgültig löschen (${secondsLeft})`;
        }
      }, 1000);
    }

    if (achievementsDeleteAccountBtn) {
      achievementsDeleteAccountBtn.addEventListener('click', () => {
        deleteAccountShowError('');
        achievementsOverlay.classList.remove('visible');
        deleteAccountOverlay.classList.add('visible');
        deleteAccountStartCountdown();
      });
    }
    if (deleteAccountCancelBtn) {
      deleteAccountCancelBtn.addEventListener('click', () => {
        deleteAccountStopCountdown();
        deleteAccountOverlay.classList.remove('visible');
      });
    }
    if (deleteAccountConfirmBtn) {
      deleteAccountConfirmBtn.addEventListener('click', async () => {
        if (deleteAccountConfirmBtn.disabled) return;
        deleteAccountShowError('');
        deleteAccountConfirmBtn.disabled = true;
        const originalLabel = deleteAccountConfirmBtn.textContent;
        deleteAccountConfirmBtn.textContent = 'Wird gelöscht...';
        try {
          if (typeof bkmpStopSessionWatch === 'function') bkmpStopSessionWatch();
          await bkmpPlayerDeleteOwnAccount();
          try { localStorage.removeItem(BKMP_OWNED_PLUSHIES_CACHE_KEY); } catch (e) {}
          try { localStorage.removeItem('bkmp-idle-achievement-fields-cache'); } catch (e) {}
          bkmpSetMcName('');
          deleteAccountOverlay.classList.remove('visible');
          alert('Dein Account und dein kompletter Spielstand wurden gelöscht.');
          window.location.reload();
        } catch (e) {
          deleteAccountShowError(e && e.message ? e.message : 'Der Account konnte nicht gelöscht werden.');
          deleteAccountConfirmBtn.disabled = false;
          deleteAccountConfirmBtn.textContent = originalLabel;
        }
      });
    }

    renderAchievementBadge();
    bkmpRefreshPlushieDefinitions().then(() => bkmpRefreshOwnedPlushies());

    /* Beim Laden eine bestehende Spieler-Session wiederherstellen (Supabase
       persistiert sie automatisch). Kein Treffer -> alten, nur optimistisch
       zwischengespeicherten Namen verwerfen und das Login/Registrieren-
       Fenster automatisch oeffnen (ausser der Nutzer ist eingeloggt). */
    (async function bkmpInitPlayerAuth() {
      try {
        const restoredName = typeof bkmpRestorePlayerSession === 'function' ? await bkmpRestorePlayerSession() : '';
        if (restoredName) {
          const canonicalName = await bkmpMergeRemoteStatsIntoLocal(restoredName);
          bkmpSetMcName(canonicalName);
          bkmpClaimAndWatchSession(canonicalName);
        } else if (bkmpGetMcName()) {
          bkmpSetMcName('');
        }
      } catch (e) {
        console.warn('Spieler-Session konnte nicht wiederhergestellt werden.', e);
      } finally {
        bkmpAchievementNotifyReady = false;
        renderAchievementBadge();
        bkmpRefreshOwnedPlushies();
        bkmpRefreshMyWishVotes();
        if (typeof bkmpRefreshCardSaleSellerDash === 'function') bkmpRefreshCardSaleSellerDash();
        if (typeof bkmpSpawnDerLiberFigures === 'function') bkmpSpawnDerLiberFigures();
        if (!bkmpGetMcName()) {
          mcAuthResetForm();
          mcNameOverlay.classList.add('visible');
        } else {
          /* Den bekannten Hintergrund-Ladevorgaengen (Pluschies/Idle-Dorf/
             Raid, siehe bkmpRefreshOwnedPlushies/bkmpIdlePreloadStateIfNamed)
             Zeit zum Fertigwerden geben, BEVOR die Popup-Benachrichtigung
             zum ersten Mal scharf geschaltet wird - siehe Kommentar bei
             bkmpAchievementNotifyReady oben. */
          window.setTimeout(() => {
            bkmpAchievementNotifyReady = true;
            renderAchievementBadge(true);
          }, 3000);
        }
      }
    })();

    /* Zeigt Admins, die zufaellig gerade auf der Hauptseite statt im Admin-
       Panel unterwegs sind, dieselbe "Neue Anfragen"-Meldung wie admin.html
       (siehe showPendingSummaryPopup dort). Nutzt absichtlich denselben
       Supabase-Auth-Client wie das Spieler-Login (beide laufen auf
       demselben Origin ueber dieselbe persistierte Session) - ein Admin, der
       sich hier gerade eingeloggt hat, hat also automatisch eine aktive
       Session, ganz ohne separates Login auf dieser Seite. is_active_admin()
       ist eine reine JWT-Pruefung (kein Tabellenzugriff) und fuer anon UND
       authenticated freigegeben - fuer normale Besucher ohne Session wird
       hier ueberhaupt kein Netzwerkaufruf ausgeloest (Sitzungspruefung ist
       rein lokal), fuer eingeloggte Spieler nur der eine leichte RPC-Call.
       Erst wenn der wirklich admin ist, werden die zusaetzlichen Anfragen-
       Tabellen geladen - schont das ohnehin knappe Egress-Kontingent. */
    async function bkmpCheckAdminPendingRequestsOnMainSite() {
      const client = bkmpGetSupabaseClient();
      if (!client) return;
      try {
        const { data: sessionData } = await client.auth.getSession();
        if (!sessionData || !sessionData.session) return;
        const { data: isAdmin } = await client.rpc('is_active_admin');
        if (!isAdmin) return;

        const [investorRequests, cardSaleRequests, wishes, partnerShops, cardCatalog, feedback] = await Promise.all([
          typeof loadInvestorRequests === 'function' ? loadInvestorRequests().catch(() => []) : [],
          typeof loadCardSaleRequests === 'function' ? loadCardSaleRequests().catch(() => []) : [],
          typeof loadWishes === 'function' ? loadWishes().catch(() => []) : [],
          typeof loadPartnerShops === 'function' ? loadPartnerShops().catch(() => []) : [],
          typeof loadCardCatalog === 'function' ? loadCardCatalog().catch(() => []) : [],
          typeof loadFeedback === 'function' ? loadFeedback().catch(() => []) : []
        ]);

        const isNewPending = item => item && item.status === 'pending' && !item.isRead;
        const pendingCardCatalog = (cardCatalog || []).filter(isNewPending).length;
        const pendingWishes = (wishes || []).filter(isNewPending).length;
        const pendingInvestorRequests = (investorRequests || []).filter(isNewPending).length;
        const pendingCardSaleRequests = (cardSaleRequests || []).filter(isNewPending).length;
        const pendingPartnerShops = (partnerShops || []).filter(isNewPending).length;
        const unreadFeedback = (feedback || []).filter(f => f && !f.isRead && !f.isArchived).length;
        const total = pendingCardCatalog + pendingWishes + pendingInvestorRequests + pendingCardSaleRequests + pendingPartnerShops + unreadFeedback;
        if (total === 0) return;

        const parts = [];
        if (pendingCardCatalog) parts.push(`${pendingCardCatalog} Karte${pendingCardCatalog === 1 ? '' : 'n'}`);
        if (pendingWishes) parts.push(`${pendingWishes} Kartenidee${pendingWishes === 1 ? '' : 'n'}`);
        if (pendingInvestorRequests) parts.push(`${pendingInvestorRequests} Investoren-Anfrage${pendingInvestorRequests === 1 ? '' : 'n'}`);
        if (pendingCardSaleRequests) parts.push(`${pendingCardSaleRequests} Verkaufsanfrage${pendingCardSaleRequests === 1 ? '' : 'n'}`);
        if (pendingPartnerShops) parts.push(`${pendingPartnerShops} PartnerShop-Anfrage${pendingPartnerShops === 1 ? '' : 'n'}`);
        if (unreadFeedback) parts.push(`${unreadFeedback} Feedback-Eintrag${unreadFeedback === 1 ? '' : 'e'}`);

        const popup = document.getElementById('bkmpAdminPendingPopup');
        if (!popup) return;
        document.getElementById('bkmpAdminPendingPopupTitle').textContent = `Du hast ${total} neue Anfrage${total === 1 ? '' : 'n'}`;
        document.getElementById('bkmpAdminPendingPopupBody').textContent = `Wartet auf Prüfung: ${parts.join(', ')}.`;
        popup.classList.add('visible');
      } catch (e) {
        console.warn('Admin-Anfragen-Hinweis auf der Hauptseite konnte nicht geladen werden.', e);
      }
    }
    const bkmpAdminPendingPopupCloseBtn = document.getElementById('bkmpAdminPendingPopupClose');
    if (bkmpAdminPendingPopupCloseBtn) bkmpAdminPendingPopupCloseBtn.addEventListener('click', () => {
      document.getElementById('bkmpAdminPendingPopup').classList.remove('visible');
    });
    bkmpCheckAdminPendingRequestsOnMainSite();

    /* ---------------- ESC schliesst alle offenen Popups ---------------- */
    /* Alle Dialoge dieser Seite sind einheitlich .joke-overlay (Login,
       Achievements, Idle-Dorf, MapArt-Workspace, Codes, ...) - ein einziger
       Listener deckt automatisch auch kuenftige Dialoge ab. Fuer Overlays
       mit echtem Zusatz-Cleanup (Idle-Dorf-Kampf-Loop stoppen, MapArt-Chat-
       Realtime abbestellen) wird die jeweils richtige Close-Funktion
       aufgerufen statt nur die "visible"-Klasse zu entfernen - sonst
       liefen z. B. Idle-Dorf-Tick oder Chat-Subscription im Hintergrund
       weiter, obwohl der Dialog optisch weg ist. */
    /* Auf window statt const, damit der App-Modus-Bootstrap (eigenes
       Skript weiter unten, fuer Android-Zurueck) dieselbe Zuordnung
       mitbenutzen kann statt sie zu duplizieren. */
    window.BKMP_OVERLAY_CLOSERS = {
      idleDorfOverlay: () => { if (typeof bkmpIdleCloseModal === 'function') bkmpIdleCloseModal(); },
      idleStagePickerOverlay: () => { if (typeof bkmpIdleCloseStagePicker === 'function') bkmpIdleCloseStagePicker(); },
      /* Bug-Report 17.07. (ChronoKora): "Streamer-Ticker bewegt sich nicht
         mehr", ueberlebte sogar einen Reload. Ursache: idleSkillHelpOverlay/
         idleRunenHelpOverlay setzen beim Oeffnen zusaetzlich body.modal-open
         (pausiert u.a. den Ticker per CSS), hatten hier aber KEINEN Eintrag -
         der generische Fallback unten entfernte nur die "visible"-Klasse des
         jeweiligen Popups, nie modal-open selbst. idleDorfOverlay ist
         waehrenddessen ebenfalls sichtbar und raeumt ueber seinen eigenen
         Closer oben modal-open korrekt mit auf, faellt also i. d. R. nicht
         auf - trotzdem hier explizit abgesichert. */
      idleSkillHelpOverlay: () => {
        const overlay = document.getElementById('idleSkillHelpOverlay');
        if (overlay) overlay.classList.remove('visible');
        document.body.classList.remove('modal-open');
      },
      idleRunenHelpOverlay: () => {
        const overlay = document.getElementById('idleRunenHelpOverlay');
        if (overlay) overlay.classList.remove('visible');
        document.body.classList.remove('modal-open');
      },
      /* Bewusst ein No-op: das Event-Drachen-Vorbereitungs-Popup darf NUR
         ueber den "Ich bin bereit"-Button verlassen werden, nicht per ESC -
         siehe Auftrag Abschnitt 3 ("Das Popup darf erst geschlossen werden,
         wenn der vorgesehene Button gedrueckt wurde"). Ohne diesen Eintrag
         wuerde der generische Sweep unten die "visible"-Klasse einfach
         entfernen. */
      idleEventDragonOverlay: () => {},
      /* Grimbold-Dialogszene: gleicher Grund wie beim Event-Drachen-Popup
         oben - nur ueber den Weiter/Willkommen-Button verlassbar. */
      idleMeisterDialogOverlay: () => {},
      /* Ohne diesen Eintrag wuerde der ESC-Sweep nur die "visible"-Klasse
         entfernen, der laufende 10s-Bedenkzeit-Countdown-Timer aber
         unbemerkt im Hintergrund weiterlaufen. */
      deleteAccountOverlay: () => {
        if (typeof deleteAccountStopCountdown === 'function') deleteAccountStopCountdown();
        document.getElementById('deleteAccountOverlay').classList.remove('visible');
      },
      /* Sorgt dafuer, dass ESC bei bkmpConfirmDialog() genauso wie der
         Abbrechen-Button behandelt wird (Promise loest mit false auf,
         Klick-Listener werden sauber entfernt) statt die "visible"-Klasse
         einfach kommentarlos zu entfernen und das Promise ewig haengen zu
         lassen. */
      bkmpConfirmOverlay: () => {
        const btn = document.getElementById('bkmpConfirmCancelBtn');
        if (btn) btn.click();
      },
      /* Section C (18.07.): waehrend der finale Bestaetigungs-Klick gerade
         verarbeitet wird (bkmpPrestigeConfirmSubmitting), darf ESC den
         Dialog NICHT wegreissen - gleiches Prinzip wie beim Event-Drachen-
         Popup oben, hier aber nur zeitweise (vor/nach der Verarbeitung
         funktioniert ESC ganz normal wie Abbrechen). */
      idlePrestigeConfirmOverlay: () => {
        if (typeof bkmpPrestigeConfirmSubmitting !== 'undefined' && bkmpPrestigeConfirmSubmitting) return;
        if (typeof bkmpPrestigeConfirmCancel === 'function') bkmpPrestigeConfirmCancel();
      },
      /* Waehrend der animierten Sammel-/Aufloese-Phase blockiert ESC
         (die kurze Sequenz soll nicht mitten drin abbrechen) - sobald die
         Ergebnis-Phase sichtbar ist, wirkt ESC wie der "Weiter"-Button. */
      idlePrestigeCeremonyOverlay: () => {
        const overlay = document.getElementById('idlePrestigeCeremonyOverlay');
        if (!overlay || !overlay.classList.contains('phase-result')) return;
        if (typeof bkmpPrestigeCloseCeremony === 'function') bkmpPrestigeCloseCeremony();
      },
      /* Auszahlungs-Beantragen-Prank (23.08.2026): ohne diesen Eintrag
         wuerde der generische Sweep unten die "visible"-Klasse einfach
         entfernen und damit die 10-Sekunden-Schliess-Sperre umgehen -
         window.bkmpCloseInvestorPayoutPrank() traegt diese Sperre bereits
         selbst und ist ein No-op, solange sie noch aktiv ist. */
      investorPayoutPrankOverlay: () => {
        if (typeof window.bkmpCloseInvestorPayoutPrank === 'function') window.bkmpCloseInvestorPayoutPrank();
      },
      /* Fake-Sicherheitspruefung (06.09.2026): bewusster No-op - "der
         Nutzer darf nicht einfach auf eine spaetere Stufe springen" gilt
         auch fuer ESC, das den generischen Sweep sonst die "visible"-
         Klasse einfach entfernen wuerde (Overlay verschwaende mitten in
         der Sequenz, laufende Timer blieben unbereinigt haengen). */
      investorSecurityCheckOverlay: () => {}
    };
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      document.querySelectorAll('.joke-overlay.visible').forEach(el => {
        const closer = BKMP_OVERLAY_CLOSERS[el.id];
        if (closer) closer(); else el.classList.remove('visible');
      });
    });
