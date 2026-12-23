/**
 * Starry Fables — Main PWA Controller
 * Orchestrates live sky sensors, geolocation, smooth touch/mouse exploration,
 * two-step constellation reveal, local ancient fable audio playback,
 * AR camera pass-through, and offline persistence.
 */

(() => {
  const STORAGE_KEY = 'starry_fables_state_v2';
  const LEGACY_STORAGE_KEY = 'starry_fables_state_v1';

  // Application State
  const state = {
    // Observer location & time
    lat: 40.0,
    lon: -74.0,
    locationName: 'Default Sky (40.0°N, 74.0°W)',
    userLat: 40.0,
    userLon: -74.0,
    userLocationName: 'Default Sky (40.0°N, 74.0°W)',
    timePreset: 'live', // 'live' | 'tonight' | 'winter' | 'spring' | 'summer' | 'south'
    customDate: null,
    deferredInstallPrompt: null,

    // Camera view direction (degrees)
    viewAz: 180,
    viewAlt: 38,
    viewRoll: 0,
    fovDeg: 65,
    compassOffsetDeg: 0,

    // Smooth slew animation (Explore Mode)
    slew: null, // { fromAz, fromAlt, toAz, toAlt, startMs, durationMs, onDone }

    // Live device orientation sensor state
    sensorMode: false,
    sensorAvailable: false,
    usingAbsoluteSensor: false,
    rawSensorENU: null,
    smoothSensorENU: null,
    sensorListenerAttached: false,

    // Two-step targeting & reveal state
    targetMatch: null,
    targetStarMatch: null,
    targetBodyMatch: null,
    revealedConstellation: null,
    revealedBody: null,
    revealStartMs: 0,
    guidedConstellation: null,

    // Real-time Solar System ephemeris cache
    solarSystem: null,
    solarSystemComputedAtMs: 0,
    riseSetCacheKey: '',
    riseSetCache: {},
    solarInfoCollapsed: false,

    // Display toggles
    nightVision: false,
    showAllLines: true,
    showSolarSystem: true,
    showGrid: true,
    arMode: false,
    arStream: null,

    // Atlas & progress
    atlasFilter: 'visible',
    atlasQuery: '',
    heardIds: new Set(),
  };

  // DOM References
  const el = {
    canvas: document.getElementById('sky-canvas'),
    arVideo: document.getElementById('ar-video'),

    // Top HUD
    hudTop: document.querySelector('.hud-top'),
    openAtlasBrand: document.getElementById('open-atlas-brand'),
    hudProgressLabel: document.getElementById('hud-progress-label'),
    modeDot: document.getElementById('mode-dot'),
    hudDirection: document.getElementById('hud-direction'),
    sensorToggleBtn: document.getElementById('sensor-toggle-btn'),
    sensorToggleLabel: document.getElementById('sensor-toggle-label'),
    nightVisionBtn: document.getElementById('night-vision-btn'),
    hudShareBtn: document.getElementById('hud-share-btn'),
    openSettingsBtn: document.getElementById('open-settings-btn'),

    // Quick Info Box (Sun, Moon & Visible Planets)
    solarInfoBox: document.getElementById('solar-info-box'),
    solarInfoToggle: document.getElementById('solar-info-toggle'),
    solarInfoSummary: document.getElementById('solar-info-summary'),
    solarInfoList: document.getElementById('solar-info-list'),
    solarInfoMinimizeBtn: document.getElementById('solar-info-minimize-btn'),

    // Banners & Toast
    guideBanner: document.getElementById('guide-banner'),
    guideBannerText: document.getElementById('guide-banner-text'),
    guideBannerClose: document.getElementById('guide-banner-close'),
    toast: document.getElementById('toast'),

    // Step 1 Dock
    skyDock: document.getElementById('sky-dock'),
    aimHint: document.getElementById('aim-hint'),
    aimHintText: document.getElementById('aim-hint-text'),
    openAtlasBtn: document.getElementById('open-atlas-btn'),
    revealBtn: document.getElementById('reveal-btn'),
    revealBtnLabel: document.getElementById('reveal-btn-label'),
    arToggleBtn: document.getElementById('ar-toggle-btn'),
    arToggleLabel: document.getElementById('ar-toggle-label'),

    // Step 2 Guide Sheet
    guideSheet: document.getElementById('guide-sheet'),
    guideEmblem: document.getElementById('guide-emblem'),
    guideName: document.getElementById('guide-name'),
    guideMeaning: document.getElementById('guide-meaning'),
    guideChips: document.getElementById('guide-chips'),
    fablePlayBtn: document.getElementById('fable-play-btn'),
    fablePlayIcon: document.getElementById('fable-play-icon'),
    fablePlayLabel: document.getElementById('fable-play-label'),
    guideShareBtn: document.getElementById('guide-share-btn'),
    closeGuideBtn: document.getElementById('close-guide-btn'),
    tabGuide: document.getElementById('tab-guide'),
    tabStory: document.getElementById('tab-story'),
    panelGuide: document.getElementById('panel-guide'),
    panelStory: document.getElementById('panel-story'),
    guideSpotTip: document.getElementById('guide-spot-tip'),
    guideFunFact: document.getElementById('guide-fun-fact'),
    storyText: document.getElementById('story-text'),
    storyReplayBtn: document.getElementById('story-replay-btn'),
    storyStopBtn: document.getElementById('story-stop-btn'),
    backToSkyBtn: document.getElementById('back-to-sky-btn'),
    nextConstellationBtn: document.getElementById('next-constellation-btn'),

    // Modals
    welcomeModal: document.getElementById('welcome-modal'),
    startStargazingBtn: document.getElementById('start-stargazing-btn'),

    atlasModal: document.getElementById('atlas-modal'),
    closeAtlasBtn: document.getElementById('close-atlas-btn'),
    atlasProgressCount: document.getElementById('atlas-progress-count'),
    atlasProgressBar: document.getElementById('atlas-progress-bar'),
    atlasSearch: document.getElementById('atlas-search'),
    atlasFilters: document.getElementById('atlas-filters'),
    atlasList: document.getElementById('atlas-list'),

    settingsModal: document.getElementById('settings-modal'),
    closeSettingsBtn: document.getElementById('close-settings-btn'),
    setSensors: document.getElementById('set-sensors'),
    sensorStatusDesc: document.getElementById('sensor-status-desc'),
    setNightVision: document.getElementById('set-night-vision'),
    setAllLines: document.getElementById('set-all-lines'),
    setSolarSystem: document.getElementById('set-solar-system'),
    setSkyGrid: document.getElementById('set-sky-grid'),
    setFov: document.getElementById('set-fov'),
    fovValue: document.getElementById('fov-value'),
    setCompassOffset: document.getElementById('set-compass-offset'),
    compassOffsetValue: document.getElementById('compass-offset-value'),
    locationDisplay: document.getElementById('location-display'),
    skyTimeDisplay: document.getElementById('sky-time-display'),
    detectLocationBtn: document.getElementById('detect-location-btn'),
    timePresets: document.getElementById('time-presets'),
    setVoice: document.getElementById('set-voice'),
    setChimes: document.getElementById('set-chimes'),
    installPwaSection: document.getElementById('install-pwa-section'),
    installPwaBtn: document.getElementById('install-pwa-btn'),
    forceRefreshBtn: document.getElementById('force-refresh-btn'),

    shareModal: document.getElementById('share-modal'),
    closeShareBtn: document.getElementById('close-share-btn'),
    sharePreviewIcon: document.getElementById('share-preview-icon'),
    sharePreviewTitle: document.getElementById('share-preview-title'),
    sharePreviewText: document.getElementById('share-preview-text'),
    shareCopyBtn: document.getElementById('share-copy-btn'),
  };

  let toastTimer = null;
  function showToast(message, durationMs = 2900) {
    el.toast.textContent = message;
    el.toast.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove('visible');
    }, durationMs);
  }

  /* ------------------------------------------------------------------------
     Unified App Share (Always shares the full Starry Fables invite)
     ------------------------------------------------------------------------ */
  function buildSharePayload() {
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    return {
      icon: '🌌',
      title: '✨ Starry Fables — Live Night Sky, Planets & Ancient Fables',
      text:
        '✨🔭 Point your phone at the stars! Explore all 88 constellations, track the live Sun, Moon & planets with rise/set times, and listen to ancient sky fables — 100% free & offline! 🌙🪐📖',
      url: baseUrl,
    };
  }

  async function copyTextFallback(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }

  let activeSharePayload = null;

  function openShareModal() {
    const payload = buildSharePayload();
    activeSharePayload = payload;

    if (el.sharePreviewIcon) el.sharePreviewIcon.textContent = payload.icon;
    if (el.sharePreviewTitle) el.sharePreviewTitle.textContent = payload.title;
    if (el.sharePreviewText) el.sharePreviewText.textContent = payload.text;
    if (el.shareModal) {
      el.shareModal.classList.add('open');
    }
  }

  function closeShareModal() {
    if (el.shareModal) el.shareModal.classList.remove('open');
  }

  function shareCurrentSky() {
    openShareModal();
  }

  function handleDeepLinkFromURL() {
    const params = new URLSearchParams(window.location.search || '');
    const bodyId = params.get('body');
    const constId = params.get('constellation');
    if (bodyId) {
      const body = getSolarSystem(true).bodies.find((b) => b.id === bodyId);
      if (body) {
        el.welcomeModal.classList.remove('open');
        aimAtConstellation(body, false, () => revealSolarSystemBody(body, false));
        return true;
      }
    }
    if (constId) {
      const c = ConstellationData.CONSTELLATIONS.find((x) => x.id === constId);
      if (c) {
        el.welcomeModal.classList.remove('open');
        aimAtConstellation(c, false, () => revealConstellation(c, false));
        return true;
      }
    }
    return false;
  }

  /* ------------------------------------------------------------------------
     Local Storage Persistence
     ------------------------------------------------------------------------ */
  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        // Migrate heard fables from v1 while keeping new default light celestial grid enabled
        const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacyRaw) {
          const legacy = JSON.parse(legacyRaw);
          if (Array.isArray(legacy.heardIds)) state.heardIds = new Set(legacy.heardIds);
        }
        return;
      }
      const saved = JSON.parse(raw);
      if (Array.isArray(saved.heardIds)) {
        state.heardIds = new Set(saved.heardIds);
      }
      if (typeof saved.nightVision === 'boolean') state.nightVision = saved.nightVision;
      if (typeof saved.showAllLines === 'boolean') state.showAllLines = saved.showAllLines;
      if (typeof saved.showSolarSystem === 'boolean') state.showSolarSystem = saved.showSolarSystem;
      if (typeof saved.showGrid === 'boolean') state.showGrid = saved.showGrid;
      if (typeof saved.fovDeg === 'number') state.fovDeg = Astronomy.clamp(saved.fovDeg, 40, 90);
      if (typeof saved.compassOffsetDeg === 'number') {
        state.compassOffsetDeg = Astronomy.clamp(saved.compassOffsetDeg, -180, 180);
      }
      if (typeof saved.chimesEnabled === 'boolean') {
        StoryAudio.setChimesEnabled(saved.chimesEnabled);
      }
      if (typeof saved.rate === 'number') {
        StoryAudio.setRate(saved.rate);
      }
      if (typeof saved.voiceURI === 'string') {
        StoryAudio.setVoiceURI(saved.voiceURI);
      }
    } catch {
      // Ignore storage restrictions
    }
  }

  function saveState() {
    try {
      const audioSt = StoryAudio.getState();
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          heardIds: Array.from(state.heardIds),
          nightVision: state.nightVision,
          showAllLines: state.showAllLines,
          showSolarSystem: state.showSolarSystem,
          showGrid: state.showGrid,
          fovDeg: state.fovDeg,
          compassOffsetDeg: state.compassOffsetDeg,
          chimesEnabled: audioSt.chimesEnabled,
          rate: audioSt.rate,
          voiceURI: audioSt.voiceURI,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }

  /* ------------------------------------------------------------------------
     Sky Time & Observer Location
     ------------------------------------------------------------------------ */
  function getEffectiveDate() {
    if (state.timePreset === 'live' || !state.customDate) {
      return new Date();
    }
    return state.customDate;
  }

  function getLST() {
    return Astronomy.lstDegrees(getEffectiveDate(), state.lon);
  }

  const QUICK_INFO_BODY_IDS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];

  function formatShortTime(d) {
    if (!d) return '—';
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  function getBodyRiseSet(bodyId, date) {
    const dayKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}_${state.lat.toFixed(2)}_${state.lon.toFixed(2)}`;
    if (state.riseSetCacheKey !== dayKey) {
      state.riseSetCacheKey = dayKey;
      state.riseSetCache = {};
    }
    if (!state.riseSetCache[bodyId]) {
      state.riseSetCache[bodyId] = Astronomy.computeRiseSet(bodyId, date, state.lat, state.lon);
    }
    return state.riseSetCache[bodyId];
  }

  function getBodyConstellationName(body) {
    const match = Astronomy.findTargetConstellation(
      ConstellationData.CONSTELLATIONS,
      body.ra,
      body.dec,
      65
    );
    return match ? match.constellation.name : '—';
  }

  function setSolarInfoCollapsed(collapsed) {
    if (!el.solarInfoBox || !el.solarInfoToggle) return;
    state.solarInfoCollapsed = collapsed;
    el.solarInfoBox.classList.toggle('collapsed', collapsed);
    el.solarInfoToggle.setAttribute('aria-expanded', String(!collapsed));
  }

  function renderSolarInfoBox(force = false) {
    if (!el.solarInfoBox || !el.solarInfoList) return;
    el.solarInfoBox.classList.toggle('hidden-solar', !state.showSolarSystem);
    if (!state.showSolarSystem) return;

    const ss = getSolarSystem(force);
    const effDate = getEffectiveDate();
    const bodies = QUICK_INFO_BODY_IDS
      .map((id) => ss.bodies.find((b) => b.id === id))
      .filter(Boolean)
      .sort((a, b) => b.alt - a.alt);

    const aboveBodies = bodies
      .filter((b) => b.alt > 0)
      .sort((a, b) => {
        const ea = Astronomy.altAzToENU(a.az, a.alt).e;
        const eb = Astronomy.altAzToENU(b.az, b.alt).e;
        return ea - eb || b.alt - a.alt;
      });
    const belowBodies = bodies
      .filter((b) => b.alt <= 0)
      .map((b) => {
        const nextRise = Astronomy.computeNextRise(b.id, effDate, state.lat, state.lon);
        return { body: b, nextRiseMs: nextRise ? nextRise.getTime() : Infinity };
      })
      .sort((a, b) => a.nextRiseMs - b.nextRiseMs || b.body.alt - a.body.alt)
      .map((entry) => entry.body);

    if (el.solarInfoSummary) {
      el.solarInfoSummary.textContent = `${aboveBodies.length} up now`;
    }

    const renderRow = (b) => {
      const meta = SolarSystemData.getMeta(b.id);
      const rs = getBodyRiseSet(b.id, effDate);
      const constName = getBodyConstellationName(b);
      const isUp = b.alt > 0;
      const dir = Astronomy.azimuthToCardinal(b.az);
      const posLabel = isUp ? `${dir} ${Math.round(b.alt)}°` : `${dir} ${Math.round(b.alt)}°`;
      const riseText = rs.alwaysUp
        ? 'Always up'
        : rs.alwaysDown
          ? 'Never rises'
          : `↑ ${formatShortTime(rs.rise)}  •  ↓ ${formatShortTime(rs.set)}`;
      const extraTag =
        b.type === 'moon'
          ? `<span class="solar-row-extra">${b.illuminationPct}%</span>`
          : '';

      return `
        <button class="solar-row ${isUp ? 'above-horizon' : 'below-horizon'}" type="button" data-quick-body="${b.id}" title="View ${escapeHtml(b.name)} in sky">
          <div class="solar-row-top">
            <span class="solar-row-name-wrap">
              <span class="solar-status-dot ${isUp ? 'up' : ''}" aria-hidden="true"></span>
              <span class="solar-row-symbol" aria-hidden="true">${meta ? meta.symbol : '•'}</span>
              <span class="solar-row-name">${escapeHtml(b.name)}</span>
              ${extraTag}
            </span>
            <span class="solar-row-const">${escapeHtml(constName)}</span>
          </div>
          <div class="solar-row-bottom">
            <span class="solar-row-times">${riseText}</span>
            <span class="solar-row-pos ${isUp ? 'up' : ''}">${posLabel}</span>
          </div>
        </button>
      `;
    };

    const dividerHtml =
      belowBodies.length > 0
        ? `<div class="solar-horizon-divider" role="separator" aria-label="Horizon"><span>Horizon</span></div>`
        : '';

    el.solarInfoList.innerHTML =
      aboveBodies.map(renderRow).join('') +
      dividerHtml +
      belowBodies.map(renderRow).join('');

    el.solarInfoList.querySelectorAll('button[data-quick-body]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.quickBody;
        const liveBody = getSolarSystem(true).bodies.find((x) => x.id === id);
        if (!liveBody) return;
        StoryAudio.unlockAudio();
        if (state.revealedConstellation || state.revealedBody) {
          closeConstellationGuide();
        }
        if (window.innerWidth <= 640 && !state.solarInfoCollapsed) {
          setSolarInfoCollapsed(true);
        }
        if (state.sensorMode) {
          startGuidance(liveBody);
          showToast(`Follow the arrow to find ${liveBody.name}!`);
        } else {
          aimAtConstellation(liveBody, true);
        }
      });
    });
  }

  function syncSolarBoxPosition() {
    if (!el.solarInfoBox || !el.hudTop) return;
    if (typeof el.hudTop.getBoundingClientRect === 'function') {
      const rect = el.hudTop.getBoundingClientRect();
      if (rect && rect.bottom > 0) {
        el.solarInfoBox.style.top = `${Math.ceil(rect.bottom + 8)}px`;
      }
    }
  }

  function getSolarSystem(force = false) {
    const now = performance.now();
    if (!force && state.solarSystem && now - state.solarSystemComputedAtMs < 1000) {
      return state.solarSystem;
    }
    const date = getEffectiveDate();
    const lst = Astronomy.lstDegrees(date, state.lon);
    state.solarSystem = Astronomy.computeSolarSystem(date, lst, state.lat);
    state.solarSystemComputedAtMs = now;
    return state.solarSystem;
  }

  const STAR_TINT_LABELS = {
    O: 'Blue',
    B: 'Blue-white',
    A: null,
    F: 'Yellow-white',
    G: 'Yellow',
    K: 'Orange',
    M: 'Red-orange',
  };

  function getStarTint(spectralType) {
    return Object.prototype.hasOwnProperty.call(STAR_TINT_LABELS, spectralType)
      ? STAR_TINT_LABELS[spectralType]
      : null;
  }

  function findTargetStar(viewRaHours, viewDecDeg, maxAngleDeg = 2.6) {
    let best = null;
    let bestDist = maxAngleDeg;
    const constellations = ConstellationData.CONSTELLATIONS;
    for (let ci = 0; ci < constellations.length; ci++) {
      const c = constellations[ci];
      const stars = c.stars;
      if (!stars) continue;
      for (let si = 0; si < stars.length; si++) {
        const star = stars[si];
        if (!star || !star.name) continue;
        const dist = Astronomy.angularSeparationRaDec(viewRaHours, viewDecDeg, star.ra, star.dec);
        if (dist < bestDist) {
          bestDist = dist;
          best = { star, constellation: c, angleDeg: dist };
        }
      }
    }
    return best;
  }

  const BODY_TINT_LABELS = {
    sun: 'Yellow-white',
    moon: null,
    mercury: 'Gray-white',
    venus: 'Creamy white',
    mars: 'Red-orange',
    jupiter: 'Creamy gold',
    saturn: 'Pale gold',
    uranus: 'Pale aqua',
    neptune: 'Deep blue',
  };

  function formatBodyHint(body) {
    const parts = [body.name];
    const constName = getBodyConstellationName(body);
    if (constName && constName !== '—') parts.push(constName);
    if (typeof body.mag === 'number' && !Number.isNaN(body.mag)) {
      parts.push(`Mag ${body.mag.toFixed(2)}`);
    }
    const tint = Object.prototype.hasOwnProperty.call(BODY_TINT_LABELS, body.id)
      ? BODY_TINT_LABELS[body.id]
      : null;
    if (tint) parts.push(`${tint} tint`);
    return parts.join(' • ');
  }

  function formatStarHint(match) {
    const { star, constellation } = match;
    const parts = [star.name, constellation.name, `Mag ${star.mag.toFixed(2)}`];
    const tint = getStarTint(star.color);
    if (tint) parts.push(`${tint} tint`);
    return parts.join(' • ');
  }

  function findTargetSolarSystemBody(solarSystem, viewRaHours, viewDecDeg, maxAngleDeg = 7.5) {
    if (!state.showSolarSystem || !solarSystem || !solarSystem.bodies) return null;
    let best = null;
    let bestDist = maxAngleDeg;
    for (const body of solarSystem.bodies) {
      const dist = Astronomy.angularSeparationRaDec(viewRaHours, viewDecDeg, body.ra, body.dec);
      if (dist < bestDist) {
        bestDist = dist;
        best = { body, angleDeg: dist };
      }
    }
    return best;
  }

  function formatCoords(lat, lon) {
    const ns = lat >= 0 ? 'N' : 'S';
    const ew = lon >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(1)}°${ns}, ${Math.abs(lon).toFixed(1)}°${ew}`;
  }

  function updateLocationDisplay() {
    el.locationDisplay.textContent = state.locationName;
    const d = getEffectiveDate();
    if (state.timePreset === 'live') {
      el.skyTimeDisplay.textContent = `Live Clock • ${d.toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })}`;
    } else {
      el.skyTimeDisplay.textContent = `Simulated • ${d.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
      })}, ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
    }
  }

  function applyTimePreset(preset) {
    state.timePreset = preset;
    const now = new Date();
    let focusId = null;

    if (preset === 'live') {
      state.lat = state.userLat;
      state.lon = state.userLon;
      state.locationName = state.userLocationName;
      state.customDate = null;
    } else if (preset === 'tonight') {
      state.lat = state.userLat;
      state.lon = state.userLon;
      state.locationName = state.userLocationName;
      const tonight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21, 30, 0);
      state.customDate = tonight;
    } else if (preset === 'winter') {
      state.lat = 40.0;
      state.lon = -74.0;
      state.locationName = 'Northern Winter Sky (40°N)';
      state.customDate = new Date(now.getFullYear(), 0, 20, 21, 30, 0); // Jan 20 9:30 PM
      focusId = 'orion';
    } else if (preset === 'spring') {
      state.lat = 40.0;
      state.lon = -74.0;
      state.locationName = 'Northern Spring Sky (40°N)';
      state.customDate = new Date(now.getFullYear(), 3, 18, 21, 30, 0); // Apr 18 9:30 PM
      focusId = 'leo';
    } else if (preset === 'summer') {
      state.lat = 40.0;
      state.lon = -74.0;
      state.locationName = 'Northern Summer Sky (40°N)';
      state.customDate = new Date(now.getFullYear(), 6, 20, 22, 0, 0); // Jul 20 10:00 PM
      focusId = 'scorpius';
    } else if (preset === 'south') {
      state.lat = -33.86;
      state.lon = 151.21;
      state.locationName = 'Sydney, Australia (33.9°S)';
      state.customDate = new Date(Date.UTC(now.getFullYear(), 4, 15, 11, 30, 0)); // May evening AU
      focusId = 'crux';
    }

    // Highlight active preset button
    el.timePresets.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.preset === preset);
    });

    updateLocationDisplay();
    getSolarSystem(true);
    renderSolarInfoBox(true);
    if (focusId && !state.sensorMode) {
      const c = ConstellationData.CONSTELLATIONS.find((x) => x.id === focusId);
      if (c) aimAtConstellation(c, false);
    }
    showToast(`Sky updated: ${el.skyTimeDisplay.textContent}`);
  }

  function requestGeolocation(silent = false) {
    if (!('geolocation' in navigator)) {
      if (!silent) showToast('GPS is unavailable on this browser — using default sky coordinates.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.lat = pos.coords.latitude;
        state.lon = pos.coords.longitude;
        state.locationName = `Your Sky (${formatCoords(state.lat, state.lon)})`;
        state.userLat = state.lat;
        state.userLon = state.lon;
        state.userLocationName = state.locationName;
        updateLocationDisplay();
        getSolarSystem(true);
        renderSolarInfoBox(true);
        if (!silent) {
          showToast(`Location synced: ${formatCoords(state.lat, state.lon)}`);
        }
        if (!state.sensorMode && !state.revealedConstellation) {
          aimAtBestVisibleConstellation();
        }
      },
      () => {
        if (!silent) {
          showToast('Location permission declined — using default sky coordinates.');
        }
      },
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 600000 }
    );
  }

  /* ------------------------------------------------------------------------
     Live Phone DeviceOrientation Sensors (iOS 13+ & Android Chrome)
     Uses strictly ONE orientation stream (never mixing Android's relative
     `deviceorientation` with absolute `deviceorientationabsolute`).
     ------------------------------------------------------------------------ */
  function processOrientationEvent(ev) {
    if (ev.beta === null && ev.gamma === null) return;

    state.sensorAvailable = true;

    // On iOS Safari, webkitCompassHeading gives true/magnetic heading clockwise from North
    let compassHeading = null;
    if (typeof ev.webkitCompassHeading === 'number' && !Number.isNaN(ev.webkitCompassHeading)) {
      compassHeading = ev.webkitCompassHeading;
    }

    const alpha = typeof ev.alpha === 'number' ? ev.alpha : 0;
    const beta = typeof ev.beta === 'number' ? ev.beta : 90;
    const gamma = typeof ev.gamma === 'number' ? ev.gamma : 0;

    state.rawSensorENU = Astronomy.deviceOrientationToENU(alpha, beta, gamma, compassHeading);
  }

  function handleAbsoluteOrientation(ev) {
    if (ev.alpha === null && ev.beta === null && ev.gamma === null) return;
    if (!state.usingAbsoluteSensor) {
      state.usingAbsoluteSensor = true;
      // Immediately detach relative listener so streams never fight each other
      window.removeEventListener('deviceorientation', handleRelativeOrientation, true);
    }
    processOrientationEvent(ev);
  }

  function handleRelativeOrientation(ev) {
    if (state.usingAbsoluteSensor) return;
    processOrientationEvent(ev);
  }

  function attachSensorListeners() {
    if (state.sensorListenerAttached) return;
    state.usingAbsoluteSensor = false;
    if ('ondeviceorientationabsolute' in window) {
      window.addEventListener('deviceorientationabsolute', handleAbsoluteOrientation, true);
    }
    // Fallback for iOS Safari / browsers without deviceorientationabsolute
    window.addEventListener('deviceorientation', handleRelativeOrientation, true);
    state.sensorListenerAttached = true;
  }

  async function enableSensorMode(fromWelcome = false) {
    if (typeof DeviceOrientationEvent === 'undefined') {
      if (!fromWelcome) {
        showToast('Motion sensors are not available on this device — drag the sky to explore!');
      }
      setSensorModeUI(false);
      return false;
    }

    // iOS 13+ requires explicit user gesture permission request
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const perm = await DeviceOrientationEvent.requestPermission();
        if (perm !== 'granted') {
          if (!fromWelcome) {
            showToast('Compass & motion permission denied — using drag-to-explore mode.');
          }
          setSensorModeUI(false);
          return false;
        }
      } catch {
        if (!fromWelcome) {
          showToast('Could not enable motion sensors — using drag-to-explore mode.');
        }
        setSensorModeUI(false);
        return false;
      }
    }

    attachSensorListeners();

    // Check briefly whether actual orientation events arrive (desktop browsers often emit none)
    state.rawSensorENU = null;
    return new Promise((resolve) => {
      setTimeout(() => {
        if (state.rawSensorENU) {
          state.sensorMode = true;
          state.slew = null;
          state.smoothSensorENU = { ...state.rawSensorENU };
          setSensorModeUI(true);
          showToast('Live Sky Sensors active! Point your phone at the stars.');
          resolve(true);
        } else {
          state.sensorMode = false;
          setSensorModeUI(false);
          if (!fromWelcome) {
            showToast('No compass sensor detected here — drag or swipe to explore the sky!');
          }
          resolve(false);
        }
      }, 650);
    });
  }

  function disableSensorMode(showNote = false) {
    state.sensorMode = false;
    setSensorModeUI(false);
    if (showNote) {
      showToast('Switched to Touch/Mouse Explore Mode');
    }
  }

  function setSensorModeUI(active) {
    el.sensorToggleBtn.classList.toggle('active', active);
    el.sensorToggleBtn.setAttribute('aria-pressed', String(active));
    if (el.sensorToggleLabel) {
      el.sensorToggleLabel.textContent = active ? 'Track: ON' : 'Track: OFF';
    }
    el.modeDot.classList.toggle('live', active);
    el.setSensors.checked = active;
    el.sensorStatusDesc.textContent = active
      ? 'Active — moving your phone moves the sky'
      : 'Off — drag sky manually (tap Track: OFF above to re-enable)';
  }

  /* ------------------------------------------------------------------------
     Optional AR Rear Camera Pass-Through
     ------------------------------------------------------------------------ */
  async function toggleARCamera() {
    if (state.arMode) {
      stopARCamera();
      showToast('Night Sky Canvas restored');
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Camera access is not supported on this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      state.arStream = stream;
      el.arVideo.srcObject = stream;
      await el.arVideo.play();
      el.arVideo.classList.add('active');
      state.arMode = true;
      el.arToggleBtn.classList.add('active');
      if (el.arToggleLabel) el.arToggleLabel.textContent = 'Exit Sky Cam';
      showToast('Live Sky Cam on — star guides overlay your real sky!');
    } catch {
      showToast('Camera unavailable or permission declined — showing simulated night sky.');
    }
  }

  function stopARCamera() {
    if (state.arStream) {
      state.arStream.getTracks().forEach((t) => t.stop());
      state.arStream = null;
    }
    el.arVideo.srcObject = null;
    el.arVideo.classList.remove('active');
    state.arMode = false;
    el.arToggleBtn.classList.remove('active');
    if (el.arToggleLabel) el.arToggleLabel.textContent = 'Live Sky Cam';
  }

  /* ------------------------------------------------------------------------
     Smooth Sky Aiming & Slew Navigation
     ------------------------------------------------------------------------ */
  function getConstellationAltAz(c) {
    const ra = c.center ? c.center.ra : c.ra;
    const dec = c.center ? c.center.dec : c.dec;
    return Astronomy.raDecToAltAz(ra, dec, getLST(), state.lat);
  }

  function aimAtConstellation(c, animate = true, onDone = null) {
    const { alt, az } = getConstellationAltAz(c);
    const targetAlt = Astronomy.clamp(alt, -25, 86);

    if (!animate) {
      state.viewAz = az;
      state.viewAlt = targetAlt;
      state.slew = null;
      if (onDone) onDone();
      return;
    }

    state.slew = {
      fromAz: state.viewAz,
      fromAlt: state.viewAlt,
      toAz: az,
      toAlt: targetAlt,
      startMs: performance.now(),
      durationMs: 680,
      onDone,
    };
  }

  function aimAtBestVisibleConstellation() {
    const lst = getLST();
    let best = ConstellationData.CONSTELLATIONS[0];
    let bestScore = -Infinity;

    for (const c of ConstellationData.CONSTELLATIONS) {
      const { alt } = Astronomy.raDecToAltAz(c.center.ra, c.center.dec, lst, state.lat);
      // Prefer iconic constellations comfortably between 20° and 72° altitude
      const heightScore = alt > 12 ? 90 - Math.abs(alt - 44) : alt - 40;
      const iconicBonus = ['orion', 'ursa-major', 'cassiopeia', 'scorpius', 'cygnus', 'leo', 'crux'].includes(c.id)
        ? 14
        : 0;
      if (heightScore + iconicBonus > bestScore) {
        bestScore = heightScore + iconicBonus;
        best = c;
      }
    }
    aimAtConstellation(best, false);
  }

  /* ------------------------------------------------------------------------
     Step 2: Reveal Constellation or Solar System Guide & Story Playback
     ------------------------------------------------------------------------ */
  function getActiveStoryTarget() {
    if (state.revealedConstellation) return state.revealedConstellation;
    if (state.revealedBody) return SolarSystemData.getMeta(state.revealedBody.id);
    return null;
  }

  function populateStoryReadAlong(storyObj) {
    const intro = `${storyObj.name}, ${storyObj.meaning}.`;
    const allSentences = [intro, ...StoryAudio.splitSentences(storyObj.story)];
    el.storyText.innerHTML = allSentences
      .map(
        (sent, idx) =>
          `<span class="story-sentence" data-idx="${idx}">${escapeHtml(sent)}</span> `
      )
      .join('');

    el.storyText.querySelectorAll('.story-sentence').forEach((span) => {
      span.addEventListener('click', () => {
        const idx = Number(span.dataset.idx);
        const audioSt = StoryAudio.getState();
        if (!audioSt.constellation || audioSt.constellation.id !== storyObj.id) {
          startFableFor(storyObj);
          setTimeout(() => StoryAudio.jumpToSentence(idx), 60);
        } else {
          StoryAudio.jumpToSentence(idx);
        }
      });
    });
  }

  function revealConstellation(c, autoPlayStory = false) {
    if (!c) return;
    state.revealedBody = null;
    state.revealedConstellation = c;
    state.revealStartMs = performance.now();
    clearGuidance();

    StoryAudio.playRevealChime();

    // Populate Guide Sheet
    el.guideEmblem.textContent = c.symbol;
    el.guideName.textContent = c.name;
    el.guideMeaning.textContent = c.meaning;
    el.guideSpotTip.textContent = c.spotTip;
    el.guideFunFact.textContent = c.funFact;

    const { alt, az } = getConstellationAltAz(c);
    const posText = Astronomy.describePosition(alt, az);
    const heardBadge = state.heardIds.has(c.id) ? '<span class="meta-chip accent">★ Fable Heard</span>' : '';

    el.guideChips.innerHTML = `
      <span class="meta-chip accent">${posText}</span>
      <span class="meta-chip">${c.culture}</span>
      <span class="meta-chip">Best: ${c.season}</span>
      ${heardBadge}
    `;

    populateStoryReadAlong(c);

    // Show Guide Sheet, hide Step 1 Dock
    el.skyDock.classList.add('dock-hidden');
    el.guideSheet.classList.add('open');

    if (autoPlayStory) {
      setGuideTab('story');
      startFableFor(c);
    } else {
      const audioSt = StoryAudio.getState();
      if (audioSt.constellation && audioSt.constellation.id !== c.id) {
        StoryAudio.stop();
      }
      setGuideTab('guide');
      updatePlayButtonUI();
    }
  }

  function revealSolarSystemBody(body, autoPlayStory = false) {
    if (!body) return;
    const meta = SolarSystemData.getMeta(body.id);
    if (!meta) return;

    // Refresh live position for accuracy
    const ss = getSolarSystem(true);
    const liveBody = ss.bodies.find((b) => b.id === body.id) || body;

    state.revealedConstellation = null;
    state.revealedBody = liveBody;
    state.revealStartMs = performance.now();
    clearGuidance();

    StoryAudio.playRevealChime();

    el.guideEmblem.textContent = meta.symbol;
    el.guideName.textContent = meta.name;
    el.guideMeaning.textContent =
      liveBody.type === 'moon'
        ? `${liveBody.phaseName} (${liveBody.illuminationPct}% illuminated)`
        : meta.meaning;
    el.guideSpotTip.textContent = meta.spotTip;
    el.guideFunFact.textContent = meta.funFact;

    const posText = Astronomy.describePosition(liveBody.alt, liveBody.az);
    const nearestConst = Astronomy.findTargetConstellation(
      ConstellationData.CONSTELLATIONS,
      liveBody.ra,
      liveBody.dec,
      45
    );
    const backdropChip = nearestConst
      ? `<span class="meta-chip">In ${escapeHtml(nearestConst.constellation.name)}</span>`
      : '';

    const effDate = getEffectiveDate();
    const rs = getBodyRiseSet(liveBody.id, effDate);
    const riseSetChip = rs.alwaysUp
      ? '<span class="meta-chip">Always above horizon</span>'
      : rs.alwaysDown
        ? '<span class="meta-chip">Below horizon all day</span>'
        : `<span class="meta-chip">↑ ${formatShortTime(rs.rise)} • ↓ ${formatShortTime(rs.set)}</span>`;

    const detailChip =
      liveBody.type === 'sun'
        ? `<span class="meta-chip">${liveBody.distAU.toFixed(3)} AU away</span>`
        : liveBody.type === 'moon'
          ? `<span class="meta-chip">${liveBody.distKm.toLocaleString()} km away</span>`
          : `<span class="meta-chip">Mag ${liveBody.mag.toFixed(1)} • ${liveBody.distAU.toFixed(2)} AU</span>`;

    el.guideChips.innerHTML = `
      <span class="meta-chip accent">${posText}</span>
      ${riseSetChip}
      ${backdropChip}
      ${detailChip}
      <span class="meta-chip">${meta.culture}</span>
    `;

    populateStoryReadAlong(meta);

    el.skyDock.classList.add('dock-hidden');
    el.guideSheet.classList.add('open');

    if (autoPlayStory) {
      setGuideTab('story');
      startFableFor(meta);
    } else {
      const audioSt = StoryAudio.getState();
      if (audioSt.constellation && audioSt.constellation.id !== meta.id) {
        StoryAudio.stop();
      }
      setGuideTab('guide');
      updatePlayButtonUI();
    }
  }

  function closeConstellationGuide() {
    StoryAudio.stop();
    state.revealedConstellation = null;
    state.revealedBody = null;
    el.guideSheet.classList.remove('open');
    el.skyDock.classList.remove('dock-hidden');
  }

  function setGuideTab(tabName) {
    const isStory = tabName === 'story';
    el.tabGuide.classList.toggle('active', !isStory);
    el.tabGuide.setAttribute('aria-selected', String(!isStory));
    el.tabStory.classList.toggle('active', isStory);
    el.tabStory.setAttribute('aria-selected', String(isStory));
    el.panelGuide.classList.toggle('hidden', isStory);
    el.panelStory.classList.toggle('hidden', !isStory);
  }

  function startFableFor(c) {
    if (!c) return;
    setGuideTab('story');
    if (ConstellationData.CONSTELLATIONS.some((x) => x.id === c.id)) {
      markConstellationHeard(c.id);
    }

    StoryAudio.toggle(c, {
      onSentence: (idx) => {
        highlightStorySentence(idx);
      },
      onState: () => {
        updatePlayButtonUI();
      },
    });
    updatePlayButtonUI();
  }

  function highlightStorySentence(activeIdx) {
    const spans = el.storyText.querySelectorAll('.story-sentence');
    spans.forEach((s) => {
      const idx = Number(s.dataset.idx);
      const isCurrent = idx === activeIdx;
      s.classList.toggle('active-sentence', isCurrent);
      if (isCurrent) {
        s.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  function updatePlayButtonUI() {
    const audioSt = StoryAudio.getState();
    const activeTarget = getActiveStoryTarget();
    const isThisConstellation =
      activeTarget &&
      audioSt.constellation &&
      audioSt.constellation.id === activeTarget.id;
    const isPlaying = isThisConstellation && audioSt.state === 'playing';
    const isPaused = isThisConstellation && audioSt.state === 'paused';

    el.fablePlayBtn.classList.toggle('playing', isPlaying);

    if (isPlaying) {
      el.fablePlayLabel.textContent = 'Pause Fable';
      el.fablePlayIcon.innerHTML =
        '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';
    } else if (isPaused) {
      el.fablePlayLabel.textContent = 'Resume Fable';
      el.fablePlayIcon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
    } else {
      el.fablePlayLabel.textContent = 'Hear Fable';
      el.fablePlayIcon.innerHTML =
        '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
        '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>' +
        '<path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>';
    }
  }

  function markConstellationHeard(id) {
    if (!state.heardIds.has(id)) {
      state.heardIds.add(id);
      saveState();
      updateProgressUI();
    }
  }

  function updateProgressUI() {
    const total = ConstellationData.CONSTELLATIONS.length;
    const count = state.heardIds.size;
    el.hudProgressLabel.textContent = `★ ${count} / ${total} Fables`;
    el.atlasProgressCount.textContent = `${count} / ${total}`;
    el.atlasProgressBar.style.width = `${Math.round((count / total) * 100)}%`;
  }

  /* ------------------------------------------------------------------------
     Step 1 "Reveal Guide" Button Handler
     ------------------------------------------------------------------------ */
  function handleRevealTrigger() {
    StoryAudio.unlockAudio();

    // 1. If the user is aiming right at the Moon or a planet, reveal it!
    if (state.targetBodyMatch && state.targetBodyMatch.body) {
      revealSolarSystemBody(state.targetBodyMatch.body, false);
      return;
    }

    // 2. If a constellation is currently right in the viewfinder reticle, reveal it immediately!
    if (state.targetMatch && state.targetMatch.constellation) {
      revealConstellation(state.targetMatch.constellation, false);
      return;
    }

    if (state.targetStarMatch && state.targetStarMatch.constellation) {
      revealConstellation(state.targetStarMatch.constellation, false);
      return;
    }

    // 2. Otherwise find the nearest constellation in the sky dome so the button always rewards the user!
    const lst = getLST();
    const centerRaDec = Astronomy.altAzToRaDec(state.viewAlt, state.viewAz, lst, state.lat);
    const nearest = Astronomy.findTargetConstellation(
      ConstellationData.CONSTELLATIONS,
      centerRaDec.ra,
      centerRaDec.dec,
      180
    );

    if (!nearest) return;

    if (state.sensorMode) {
      // Guide the user's phone toward the nearest constellation
      startGuidance(nearest.constellation);
      showToast(`Follow the golden arrow to ${nearest.constellation.name}!`);
    } else {
      // Smoothly glide the sky to the nearest constellation and illuminate its guide!
      aimAtConstellation(nearest.constellation, true, () => {
        revealConstellation(nearest.constellation, false);
      });
    }
  }

  /* ------------------------------------------------------------------------
     Guided Constellation Locator (Sensor Mode Arrow)
     ------------------------------------------------------------------------ */
  function startGuidance(c) {
    state.guidedConstellation = c;
    el.guideBannerText.textContent = `Point phone along the arrow to find ${c.name}`;
    el.guideBanner.classList.remove('hidden');
  }

  function clearGuidance() {
    state.guidedConstellation = null;
    el.guideBanner.classList.add('hidden');
  }

  /* ------------------------------------------------------------------------
     Sky Atlas & Fable Journal Modal
     ------------------------------------------------------------------------ */
  function openAtlas() {
    renderAtlasList();
    el.atlasModal.classList.add('open');
  }

  function closeAtlas() {
    el.atlasModal.classList.remove('open');
  }

  function renderAtlasList() {
    const lst = getLST();
    const q = state.atlasQuery.trim().toLowerCase();
    const ss = getSolarSystem(true);

    // Build Solar System cards for "Moon & Planets" filter or matching searches
    const solarItems = ss.bodies
      .map((body) => {
        const meta = SolarSystemData.getMeta(body.id);
        return { body, meta, alt: body.alt, az: body.az, visible: body.alt > 0 };
      })
      .filter(({ body, meta }) => {
        if (!meta) return false;
        if (state.atlasFilter === 'planets') {
          if (!q) return true;
          const hay = `${body.name} ${meta.meaning} ${meta.culture} ${body.phaseName || ''}`.toLowerCase();
          return hay.includes(q);
        }
        if (q) {
          const hay = `${body.name} ${meta.meaning} ${body.phaseName || ''}`.toLowerCase();
          return hay.includes(q);
        }
        return false;
      })
      .sort((a, b) => {
        const order = (x) => (x.body.type === 'sun' ? 0 : x.body.type === 'moon' ? 1 : 2);
        if (order(a) !== order(b)) return order(a) - order(b);
        return b.alt - a.alt;
      });

    const effDate = getEffectiveDate();
    const renderSolarCard = ({ body, meta, alt, az, visible }) => {
      const dir = Astronomy.azimuthToCardinal(az);
      const rs = getBodyRiseSet(body.id, effDate);
      const constName = getBodyConstellationName(body);
      const rsText = rs.alwaysUp
        ? 'Always up'
        : rs.alwaysDown
          ? 'Never rises'
          : `↑ ${formatShortTime(rs.rise)} ↓ ${formatShortTime(rs.set)}`;
      const extra =
        body.type === 'sun'
          ? `In ${constName} • ${rsText}`
          : body.type === 'moon'
            ? `${body.phaseName} (${body.illuminationPct}%) • In ${constName} • ${rsText}`
            : `In ${constName} • Mag ${body.mag.toFixed(1)} • ${rsText}`;
      const statusHtml = visible
        ? `<span class="vis-tag">● Visible Now</span> • ${dir} (Alt ${Math.round(alt)}°) • ${extra}`
        : `Below horizon • ${dir} (Alt ${Math.round(alt)}°) • ${extra}`;
      return `
        <div class="atlas-item">
          <div class="atlas-item-left">
            <div class="atlas-icon" aria-hidden="true">${meta.symbol}</div>
            <div class="atlas-item-info">
              <div class="atlas-item-name">
                <span>${escapeHtml(body.name)}</span>
                <span style="font-weight:500;color:var(--text-muted);font-size:0.82rem;">— ${escapeHtml(meta.meaning)}</span>
              </div>
              <div class="atlas-item-sub">${statusHtml}</div>
            </div>
          </div>
          <div class="atlas-item-actions">
            <button class="atlas-btn" data-solar-action="find" data-solar-id="${body.id}" type="button">
              ${state.sensorMode ? 'Guide Me' : 'View Sky'}
            </button>
            <button class="atlas-listen-btn" data-solar-action="listen" data-solar-id="${body.id}" type="button" title="Hear ${escapeHtml(body.name)} myth" aria-label="Hear ${escapeHtml(body.name)} myth">
              🔊
            </button>
          </div>
        </div>
      `;
    };

    const enriched =
      state.atlasFilter === 'planets'
        ? []
        : ConstellationData.CONSTELLATIONS.map((c) => {
            const aa = Astronomy.raDecToAltAz(c.center.ra, c.center.dec, lst, state.lat);
            return { c, alt: aa.alt, az: aa.az, visible: aa.alt > 2 };
          });

    const filtered = enriched
      .filter(({ c, visible }) => {
        if (state.atlasFilter === 'visible' && !visible) return false;
        if (state.atlasFilter === 'north' && c.center.dec < 0) return false;
        if (state.atlasFilter === 'south' && c.center.dec >= 0) return false;
        if (state.atlasFilter === 'unheard' && state.heardIds.has(c.id)) return false;
        if (q) {
          const hay = [
            c.name,
            c.meaning,
            c.culture,
            c.season,
            ...c.stars.map((s) => s.name),
          ]
            .join(' ')
            .toLowerCase();
          return hay.includes(q);
        }
        return true;
      })
      .sort((a, b) => b.alt - a.alt);

    if (!filtered.length && !solarItems.length) {
      el.atlasList.innerHTML =
        '<p style="text-align:center;color:var(--text-muted);padding:18px 0;">No celestial objects match that filter right now. Try switching to "All 88" or "Moon &amp; Planets"!</p>';
      return;
    }

    const solarHtml = solarItems.map(renderSolarCard).join('');
    const constHtml = filtered
      .map(({ c, alt, az, visible }) => {
        const heard = state.heardIds.has(c.id);
        const dir = Astronomy.azimuthToCardinal(az);
        const statusHtml = visible
          ? `<span class="vis-tag">● Visible Now</span> • ${dir} (Alt ${Math.round(alt)}°)`
          : `Below horizon • Best in ${c.season}`;
        return `
          <div class="atlas-item">
            <div class="atlas-item-left">
              <div class="atlas-icon" aria-hidden="true">${c.symbol}</div>
              <div class="atlas-item-info">
                <div class="atlas-item-name">
                  <span>${escapeHtml(c.name)}</span>
                  <span style="font-weight:500;color:var(--text-muted);font-size:0.82rem;">— ${escapeHtml(c.meaning)}</span>
                  ${heard ? '<span class="heard-badge">★ Heard</span>' : ''}
                </div>
                <div class="atlas-item-sub">${statusHtml}</div>
              </div>
            </div>
            <div class="atlas-item-actions">
              <button class="atlas-btn" data-action="find" data-id="${c.id}" type="button">
                ${state.sensorMode ? 'Guide Me' : 'View Sky'}
              </button>
              <button class="atlas-listen-btn" data-action="listen" data-id="${c.id}" type="button" title="Hear ${escapeHtml(c.name)} fable" aria-label="Hear ${escapeHtml(c.name)} fable">
                🔊
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    el.atlasList.innerHTML = solarHtml + constHtml;

    el.atlasList.querySelectorAll('button[data-solar-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.solarId;
        const action = btn.dataset.solarAction;
        const body = getSolarSystem(true).bodies.find((b) => b.id === id);
        if (!body) return;

        if (!state.showSolarSystem) {
          state.showSolarSystem = true;
          if (el.setSolarSystem) el.setSolarSystem.checked = true;
          saveState();
        }

        closeAtlas();
        if (action === 'listen') {
          if (!state.sensorMode) {
            aimAtConstellation(body, true, () => revealSolarSystemBody(body, true));
          } else {
            revealSolarSystemBody(body, true);
          }
        } else {
          if (state.sensorMode) {
            closeConstellationGuide();
            startGuidance(body);
            showToast(`Follow the arrow to aim your phone at ${body.name}!`);
          } else {
            aimAtConstellation(body, true);
          }
        }
      });
    });

    el.atlasList.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const action = btn.dataset.action;
        const target = ConstellationData.CONSTELLATIONS.find((x) => x.id === id);
        if (!target) return;

        closeAtlas();
        if (action === 'listen') {
          if (!state.sensorMode) {
            aimAtConstellation(target, true, () => revealConstellation(target, true));
          } else {
            revealConstellation(target, true);
          }
        } else {
          if (state.sensorMode) {
            closeConstellationGuide();
            startGuidance(target);
            showToast(`Follow the arrow to aim your phone at ${target.name}!`);
          } else {
            aimAtConstellation(target, true);
          }
        }
      });
    });
  }

  function jumpToNextVisibleConstellation() {
    const lst = getLST();
    const visible = ConstellationData.CONSTELLATIONS.map((c) => ({
      c,
      alt: Astronomy.raDecToAltAz(c.center.ra, c.center.dec, lst, state.lat).alt,
    }))
      .filter((x) => x.alt > 5)
      .sort((a, b) => b.alt - a.alt);

    const pool = visible.length ? visible.map((x) => x.c) : ConstellationData.CONSTELLATIONS;
    const curIdx = state.revealedConstellation
      ? pool.findIndex((x) => x.id === state.revealedConstellation.id)
      : -1;
    const next = pool[(curIdx + 1) % pool.length];

    StoryAudio.stop();
    if (state.sensorMode) {
      closeConstellationGuide();
      startGuidance(next);
      showToast(`Next up: follow the arrow to ${next.name}!`);
    } else {
      aimAtConstellation(next, true, () => revealConstellation(next, false));
    }
  }

  /* ------------------------------------------------------------------------
     Canvas Pointer Interactions (Drag to Pan, Pinch/Wheel Zoom, Tap to Pick)
     ------------------------------------------------------------------------ */
  function setupCanvasGestures() {
    const pointers = new Map();
    let isDragging = false;
    let totalDragPx = 0;
    let lastX = 0;
    let lastY = 0;
    let pinchStartDist = 0;
    let pinchStartFov = 65;

    el.canvas.addEventListener('pointerdown', (e) => {
      el.canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 1) {
        isDragging = true;
        totalDragPx = 0;
        lastX = e.clientX;
        lastY = e.clientY;
      } else if (pointers.size === 2) {
        isDragging = false;
        const pts = Array.from(pointers.values());
        pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        pinchStartFov = state.fovDeg;
      }
    });

    el.canvas.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // Two-finger pinch zoom
      if (pointers.size === 2 && pinchStartDist > 10) {
        const pts = Array.from(pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const ratio = pinchStartDist / Math.max(10, dist);
        setFov(pinchStartFov * ratio);
        return;
      }

      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      totalDragPx += Math.hypot(dx, dy);

      if (totalDragPx > 6) {
        state.slew = null;
        if (state.sensorMode) {
          disableSensorMode(false);
          showToast('Explore Mode — tap the Compass icon anytime to re-enable live sensors');
        }
      }

      const scaleDegPerPx = state.fovDeg / Math.min(window.innerWidth, window.innerHeight);
      // Adjust azimuth speed gracefully near zenith
      const cosAlt = Math.max(0.28, Math.cos(state.viewAlt * Astronomy.DEG));
      state.viewAz = Astronomy.normalizeDeg(state.viewAz - (dx * scaleDegPerPx) / cosAlt);
      state.viewAlt = Astronomy.clamp(state.viewAlt + dy * scaleDegPerPx, -30, 89.2);
    });

    function onPointerUp(e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);

      // Treat clean short tap as aiming at the Moon, a planet, or a constellation (Reveal Guide only opens when clicked)
      if (pointers.size === 0 && isDragging && totalDragPx < 9) {
        const pickedBody = state.showSolarSystem
          ? SkyRenderer.pickSolarSystemAt(e.clientX, e.clientY, 42)
          : null;
        if (pickedBody) {
          StoryAudio.unlockAudio();
          if (!state.sensorMode) {
            aimAtConstellation(pickedBody, true);
          }
        } else {
          const picked = SkyRenderer.pickConstellationAt(e.clientX, e.clientY, 72);
          if (picked) {
            StoryAudio.unlockAudio();
            if (!state.sensorMode) {
              aimAtConstellation(picked, true);
            }
          }
        }
      }

      if (pointers.size === 0) {
        isDragging = false;
      }
    }

    el.canvas.addEventListener('pointerup', onPointerUp);
    el.canvas.addEventListener('pointercancel', onPointerUp);

    // Desktop mouse wheel zoom
    el.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        setFov(state.fovDeg + Math.sign(e.deltaY) * 3.5);
      },
      { passive: false }
    );
  }

  function setFov(deg) {
    state.fovDeg = Astronomy.clamp(Math.round(deg), 40, 90);
    el.setFov.value = String(state.fovDeg);
    el.fovValue.textContent = `${state.fovDeg}°`;
  }

  /* ------------------------------------------------------------------------
     Settings Sync & Night Vision
     ------------------------------------------------------------------------ */
  function applyNightVision(enabled) {
    state.nightVision = !!enabled;
    document.body.classList.toggle('night-vision', state.nightVision);
    el.nightVisionBtn.classList.toggle('active', state.nightVision);
    el.setNightVision.checked = state.nightVision;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', state.nightVision ? '#1a0305' : '#08122b');
    }
    saveState();
  }

  function populateVoices(voiceList) {
    const currentURI = StoryAudio.getState().voiceURI;
    const englishFirst = [...voiceList].sort((a, b) => {
      const aEn = /^en/i.test(a.lang) ? 0 : 1;
      const bEn = /^en/i.test(b.lang) ? 0 : 1;
      if (aEn !== bEn) return aEn - bEn;
      return a.name.localeCompare(b.name);
    });

    el.setVoice.innerHTML =
      '<option value="">Auto (Best Local Voice)</option>' +
      englishFirst
        .map(
          (v) =>
            `<option value="${escapeHtml(v.voiceURI)}" ${
              v.voiceURI === currentURI ? 'selected' : ''
            }>${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`
        )
        .join('');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ------------------------------------------------------------------------
     Main 60 FPS Animation & Targeting Loop
     ------------------------------------------------------------------------ */
  let lastHudUpdateMs = 0;
  let lastSolarInfoUpdateMs = 0;

  function tick(nowMs) {
    const nowSec = nowMs * 0.001;

    // 1. Update camera orientation from Live Sensors OR Slew animation
    if (state.sensorMode && state.rawSensorENU) {
      if (!state.smoothSensorENU) {
        state.smoothSensorENU = { ...state.rawSensorENU };
      } else {
        const s = state.smoothSensorENU;
        const r = state.rawSensorENU;
        const dot = Astronomy.clamp(s.e * r.e + s.n * r.n + s.u * r.u, -1, 1);
        const angleDeg = Math.acos(dot) * Astronomy.RAD;

        // Deadband micro-jitter (< 0.12°), gently damp hand tremor, stay snappy on sweeps
        if (angleDeg > 0.12) {
          const k =
            angleDeg < 1.2
              ? 0.06
              : angleDeg < 8
                ? 0.06 + ((angleDeg - 1.2) / 6.8) * 0.2
                : 0.28;
          s.e += (r.e - s.e) * k;
          s.n += (r.n - s.n) * k;
          s.u += (r.u - s.u) * k;
          const len = Math.hypot(s.e, s.n, s.u) || 1;
          s.e /= len;
          s.n /= len;
          s.u /= len;
        }
      }
      const aa = Astronomy.enuToAltAz(state.smoothSensorENU);
      state.viewAz = Astronomy.normalizeDeg(aa.az + state.compassOffsetDeg);
      state.viewAlt = Astronomy.clamp(aa.alt, -85, 89.5);
    } else if (state.slew) {
      const t = Astronomy.clamp((nowMs - state.slew.startMs) / state.slew.durationMs, 0, 1);
      // Smooth cubic ease-in-out
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const dAz = Astronomy.shortestAngleDiff(state.slew.fromAz, state.slew.toAz);
      state.viewAz = Astronomy.normalizeDeg(state.slew.fromAz + dAz * ease);
      state.viewAlt = state.slew.fromAlt + (state.slew.toAlt - state.slew.fromAlt) * ease;
      if (t >= 1) {
        const cb = state.slew.onDone;
        state.slew = null;
        if (cb) cb();
      }
    }

    // 2. Compute current sky LST, Solar System positions & what the device is pointing at
    const lstDeg = getLST();
    const solarSystem = getSolarSystem(false);
    const centerRaDec = Astronomy.altAzToRaDec(state.viewAlt, state.viewAz, lstDeg, state.lat);
    state.targetBodyMatch = findTargetSolarSystemBody(
      solarSystem,
      centerRaDec.ra,
      centerRaDec.dec,
      7.5
    );
    const maxStarAngleDeg = Math.min(3.5, Math.max(1.2, state.fovDeg * 0.04));
    state.targetStarMatch = findTargetStar(
      centerRaDec.ra,
      centerRaDec.dec,
      maxStarAngleDeg
    );
    state.targetMatch = Astronomy.findTargetConstellation(
      ConstellationData.CONSTELLATIONS,
      centerRaDec.ra,
      centerRaDec.dec,
      19
    );

    // Keep revealed solar system body coordinates synced with live clock
    if (state.revealedBody && solarSystem) {
      const updated = solarSystem.bodies.find((b) => b.id === state.revealedBody.id);
      if (updated) state.revealedBody = updated;
    }

    // If following a guided arrow and we've aimed right onto the target, clear the arrow without auto-opening Reveal Guide
    if (state.guidedConstellation) {
      const gRa = state.guidedConstellation.center
        ? state.guidedConstellation.center.ra
        : state.guidedConstellation.ra;
      const gDec = state.guidedConstellation.center
        ? state.guidedConstellation.center.dec
        : state.guidedConstellation.dec;
      const targetAA = Astronomy.raDecToAltAz(gRa, gDec, lstDeg, state.lat);
      const sep = Astronomy.angularSeparationAltAz(
        state.viewAz,
        state.viewAlt,
        targetAA.az,
        targetAA.alt
      );
      if (sep < 11) {
        const found = state.guidedConstellation;
        clearGuidance();
        showToast(`${found.name} in sights — tap Reveal Guide for details!`);
      }
    }

    // 3. Render Live Sky Canvas
    const hasRevealed = !!(state.revealedConstellation || state.revealedBody);
    const revealProgress = hasRevealed
      ? Astronomy.clamp((nowMs - state.revealStartMs) / 760, 0, 1)
      : 0;

    const solarCardRect =
      state.showSolarSystem &&
      el.solarInfoBox &&
      typeof el.solarInfoBox.getBoundingClientRect === 'function'
        ? el.solarInfoBox.getBoundingClientRect()
        : null;

    SkyRenderer.render({
      viewAz: state.viewAz,
      viewAlt: state.viewAlt,
      viewRoll: state.viewRoll,
      fovDeg: state.fovDeg,
      lstDeg,
      latDeg: state.lat,
      targetMatch: state.targetBodyMatch || state.targetStarMatch || state.targetMatch,
      revealedConstellation: state.revealedConstellation,
      revealedBody: state.revealedBody,
      revealProgress,
      guidedConstellation: state.guidedConstellation,
      solarSystem,
      solarCardRect,
      showSolarSystem: state.showSolarSystem,
      showAllLines: state.showAllLines,
      showGrid: state.showGrid,
      arMode: state.arMode,
      nightVision: state.nightVision,
      nowSec,
    });

    // 4. Update lightweight HUD telemetry ~6 times/sec (avoids unnecessary DOM churn)
    if (nowMs - lastHudUpdateMs > 150) {
      lastHudUpdateMs = nowMs;
      const card = Astronomy.azimuthToCardinal(state.viewAz);
      el.hudDirection.textContent = `${card} ${Math.round(state.viewAz)}° • Alt ${Math.round(
        state.viewAlt
      )}°`;

      if (!hasRevealed) {
        const directBody = state.targetBodyMatch && state.targetBodyMatch.angleDeg <= 3.0;
        if (directBody) {
          const b = state.targetBodyMatch.body;
          el.aimHint.classList.add('spotted');
          el.aimHintText.textContent = formatBodyHint(b);
          el.revealBtn.classList.add('pulse');
          el.revealBtnLabel.textContent = 'Reveal Guide';
        } else if (state.targetStarMatch) {
          el.aimHint.classList.add('spotted');
          el.aimHintText.textContent = formatStarHint(state.targetStarMatch);
          el.revealBtn.classList.add('pulse');
          el.revealBtnLabel.textContent = 'Reveal Guide';
        } else if (state.targetBodyMatch) {
          const b = state.targetBodyMatch.body;
          el.aimHint.classList.add('spotted');
          el.aimHintText.textContent = formatBodyHint(b);
          el.revealBtn.classList.add('pulse');
          el.revealBtnLabel.textContent = 'Reveal Guide';
        } else if (state.targetMatch) {
          el.aimHint.classList.add('spotted');
          el.aimHintText.textContent = state.targetMatch.constellation.name;
          el.revealBtn.classList.add('pulse');
          el.revealBtnLabel.textContent = 'Reveal Guide';
        } else {
          el.aimHint.classList.remove('spotted');
          el.aimHintText.textContent = state.sensorMode
            ? 'Sweep phone across the stars to spot a constellation'
            : 'Drag the sky to aim at stars, or tap Reveal Nearest';
          el.revealBtn.classList.remove('pulse');
          el.revealBtnLabel.textContent = 'Reveal Nearest';
        }
      }
    }

    // Refresh Quick Info Box every ~15s in live mode so altitudes stay fresh
    if (nowMs - lastSolarInfoUpdateMs > 15000) {
      lastSolarInfoUpdateMs = nowMs;
      renderSolarInfoBox(false);
    }

    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     Wire UI Events & Initialize App
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Welcome start
    el.startStargazingBtn.addEventListener('click', async () => {
      StoryAudio.unlockAudio();
      el.welcomeModal.classList.remove('open');
      requestGeolocation(true);
      const sensorsOn = await enableSensorMode(true);
      if (!sensorsOn) {
        showToast('Drag the night sky to explore — press Reveal Guide to illuminate constellations!', 3800);
      }
    });

    // Step 1 controls
    el.revealBtn.addEventListener('click', handleRevealTrigger);
    el.openAtlasBtn.addEventListener('click', openAtlas);
    el.openAtlasBrand.addEventListener('click', openAtlas);
    el.arToggleBtn.addEventListener('click', toggleARCamera);

    // Top HUD icons
    el.sensorToggleBtn.addEventListener('click', () => {
      if (state.sensorMode) {
        disableSensorMode(true);
      } else {
        enableSensorMode(false);
      }
    });

    el.nightVisionBtn.addEventListener('click', () => {
      applyNightVision(!state.nightVision);
      showToast(state.nightVision ? 'Red Night-Vision Mode On' : 'Standard Starlight Colors');
    });

    if (el.hudShareBtn) {
      el.hudShareBtn.addEventListener('click', shareCurrentSky);
    }

    el.openSettingsBtn.addEventListener('click', () => {
      updateLocationDisplay();
      el.settingsModal.classList.add('open');
    });

    el.guideBannerClose.addEventListener('click', clearGuidance);

    // Quick Info Box collapse/expand toggle, sticky Minimize bar, & swipe-up to close
    if (el.solarInfoToggle && el.solarInfoBox) {
      el.solarInfoToggle.addEventListener('click', () => {
        setSolarInfoCollapsed(!state.solarInfoCollapsed);
      });
    }

    if (el.solarInfoMinimizeBtn && el.solarInfoBox) {
      el.solarInfoMinimizeBtn.addEventListener('click', () => {
        setSolarInfoCollapsed(true);
      });
    }

    if (el.solarInfoBox) {
      let swipeStartY = null;
      const onSwipeStart = (e) => {
        if (state.solarInfoCollapsed) return;
        if (e.touches && e.touches.length === 1) {
          swipeStartY = e.touches[0].clientY;
        }
      };
      const onSwipeEnd = (e) => {
        if (swipeStartY === null || state.solarInfoCollapsed) return;
        const touch = e.changedTouches && e.changedTouches[0];
        if (touch && swipeStartY - touch.clientY >= 40) {
          setSolarInfoCollapsed(true);
        }
        swipeStartY = null;
      };
      if (el.solarInfoToggle) {
        el.solarInfoToggle.addEventListener('touchstart', onSwipeStart, { passive: true });
        el.solarInfoToggle.addEventListener('touchend', onSwipeEnd, { passive: true });
      }
      if (el.solarInfoMinimizeBtn) {
        el.solarInfoMinimizeBtn.addEventListener('touchstart', onSwipeStart, { passive: true });
        el.solarInfoMinimizeBtn.addEventListener('touchend', onSwipeEnd, { passive: true });
      }
    }

    // Step 2 Guide Sheet controls
    el.fablePlayBtn.addEventListener('click', () => {
      StoryAudio.unlockAudio();
      startFableFor(getActiveStoryTarget());
    });

    if (el.guideShareBtn) {
      el.guideShareBtn.addEventListener('click', shareCurrentSky);
    }

    el.closeGuideBtn.addEventListener('click', closeConstellationGuide);
    el.backToSkyBtn.addEventListener('click', closeConstellationGuide);
    el.nextConstellationBtn.addEventListener('click', jumpToNextVisibleConstellation);

    el.tabGuide.addEventListener('click', () => setGuideTab('guide'));
    el.tabStory.addEventListener('click', () => setGuideTab('story'));

    el.storyReplayBtn.addEventListener('click', () => {
      const target = getActiveStoryTarget();
      if (!target) return;
      StoryAudio.stop();
      startFableFor(target);
    });

    el.storyStopBtn.addEventListener('click', () => {
      StoryAudio.stop();
      updatePlayButtonUI();
    });

    document.querySelectorAll('.speed-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rate = Number(btn.dataset.rate);
        StoryAudio.setRate(rate);
        document.querySelectorAll('.speed-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        saveState();
      });
    });

    // Atlas modal controls
    el.closeAtlasBtn.addEventListener('click', closeAtlas);
    el.atlasModal.addEventListener('click', (e) => {
      if (e.target === el.atlasModal) closeAtlas();
    });

    el.atlasSearch.addEventListener('input', (e) => {
      state.atlasQuery = e.target.value;
      renderAtlasList();
    });

    el.atlasFilters.querySelectorAll('.filter-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        state.atlasFilter = pill.dataset.filter;
        el.atlasFilters.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        renderAtlasList();
      });
    });

    // Settings modal controls
    el.closeSettingsBtn.addEventListener('click', () => el.settingsModal.classList.remove('open'));
    el.settingsModal.addEventListener('click', (e) => {
      if (e.target === el.settingsModal) el.settingsModal.classList.remove('open');
    });

    el.setSensors.addEventListener('change', (e) => {
      if (e.target.checked) {
        enableSensorMode(false);
      } else {
        disableSensorMode(true);
      }
    });

    el.setNightVision.addEventListener('change', (e) => applyNightVision(e.target.checked));

    el.setAllLines.addEventListener('change', (e) => {
      state.showAllLines = e.target.checked;
      saveState();
    });

    if (el.setSolarSystem) {
      el.setSolarSystem.addEventListener('change', (e) => {
        state.showSolarSystem = e.target.checked;
        if (!state.showSolarSystem && state.revealedBody) {
          closeConstellationGuide();
        }
        renderSolarInfoBox(true);
        saveState();
      });
    }

    el.setSkyGrid.addEventListener('change', (e) => {
      state.showGrid = e.target.checked;
      saveState();
    });

    el.setFov.addEventListener('input', (e) => {
      setFov(Number(e.target.value));
      saveState();
    });

    el.setCompassOffset.addEventListener('input', (e) => {
      state.compassOffsetDeg = Number(e.target.value);
      el.compassOffsetValue.textContent = `${state.compassOffsetDeg}°`;
      saveState();
    });

    el.detectLocationBtn.addEventListener('click', () => requestGeolocation(false));

    el.timePresets.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyTimePreset(btn.dataset.preset));
    });

    el.setVoice.addEventListener('change', (e) => {
      StoryAudio.setVoiceURI(e.target.value);
      saveState();
    });

    el.setChimes.addEventListener('change', (e) => {
      StoryAudio.setChimesEnabled(e.target.checked);
      saveState();
    });

    // Native PWA Install Prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      el.installPwaSection.classList.remove('hidden');
    });

    el.installPwaBtn.addEventListener('click', async () => {
      if (!state.deferredInstallPrompt) return;
      state.deferredInstallPrompt.prompt();
      const result = await state.deferredInstallPrompt.userChoice;
      state.deferredInstallPrompt = null;
      if (result && result.outcome === 'accepted') {
        el.installPwaSection.classList.add('hidden');
        showToast('Starry Fables installed for offline stargazing!');
      }
    });

    // One-tap Force Refresh (clears offline caches & reloads latest deployment)
    if (el.forceRefreshBtn) {
      el.forceRefreshBtn.addEventListener('click', async () => {
        showToast('Refreshing Starry Fables from server...');
        try {
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
          }
          if ('serviceWorker' in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map((r) => r.unregister()));
          }
        } catch {
          // Proceed to reload even if storage APIs fail
        }
        window.location.reload();
      });
    }

    // Share modal controls
    if (el.closeShareBtn) {
      el.closeShareBtn.addEventListener('click', closeShareModal);
    }
    if (el.shareModal) {
      el.shareModal.addEventListener('click', (e) => {
        if (e.target === el.shareModal) closeShareModal();
      });
    }
    if (el.shareCopyBtn) {
      el.shareCopyBtn.addEventListener('click', async () => {
        const p = activeSharePayload || buildSharePayload();
        const fullInvite = `${p.title}\n\n${p.text}\n\n${p.url}`;
        try {
          await copyTextFallback(fullInvite);
          showToast('✨ Full invite & link copied to clipboard!');
          closeShareModal();
        } catch {
          showToast('Could not copy automatically — select the text above.', 3500);
        }
      });
    }

    // Escape key closes open overlays cleanly
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (el.shareModal && el.shareModal.classList.contains('open')) {
          closeShareModal();
        } else if (el.settingsModal.classList.contains('open')) {
          el.settingsModal.classList.remove('open');
        } else if (el.atlasModal.classList.contains('open')) {
          closeAtlas();
        } else if (state.revealedConstellation || state.revealedBody) {
          closeConstellationGuide();
        }
      }
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      const hadController = !!navigator.serviceWorker.controller;
      let reloaded = false;

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadController && !reloaded) {
          reloaded = true;
          window.location.reload();
        }
      });

      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('./sw.js', { updateViaCache: 'none' })
          .then((reg) => {
            reg.update().catch(() => {});
            document.addEventListener('visibilitychange', () => {
              if (document.visibilityState === 'visible') {
                reg.update().catch(() => {});
              }
            });
          })
          .catch(() => {});
      });
    }
  }

  // Screen Wake Lock state (keeps display awake while stargazing)
  let wakeLockSentinel = null;
  let wakeLockRequesting = false;

  async function requestWakeLock() {
    if (
      !('wakeLock' in navigator) ||
      document.visibilityState !== 'visible' ||
      wakeLockSentinel ||
      wakeLockRequesting
    ) {
      return;
    }
    wakeLockRequesting = true;
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel = sentinel;
      sentinel.addEventListener('release', () => {
        if (wakeLockSentinel === sentinel) {
          wakeLockSentinel = null;
        }
      });
    } catch {
      // Ignored: may be denied by power-saver mode, policy, or lack of gesture
    } finally {
      wakeLockRequesting = false;
    }
  }

  function setupWakeLock() {
    if (!('wakeLock' in navigator)) return;
    requestWakeLock();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        requestWakeLock();
      }
    });
    // Retry on user interaction in case the browser deferred the lock until a gesture
    window.addEventListener('pointerdown', requestWakeLock, { passive: true });
    window.addEventListener('keydown', requestWakeLock, { passive: true });
  }

  function init() {
    loadSavedState();
    SkyRenderer.init(el.canvas);
    setupCanvasGestures();
    bindEvents();

    // Apply loaded preferences to UI
    applyNightVision(state.nightVision);
    el.setAllLines.checked = state.showAllLines;
    if (el.setSolarSystem) el.setSolarSystem.checked = state.showSolarSystem;
    el.setSkyGrid.checked = state.showGrid;
    setFov(state.fovDeg);
    el.setCompassOffset.value = String(state.compassOffsetDeg);
    el.compassOffsetValue.textContent = `${state.compassOffsetDeg}°`;
    el.setChimes.checked = StoryAudio.getState().chimesEnabled;

    // Sync active speed button
    const curRate = StoryAudio.getState().rate;
    document.querySelectorAll('.speed-btn').forEach((btn) => {
      btn.classList.toggle('active', Math.abs(Number(btn.dataset.rate) - curRate) < 0.05);
    });

    StoryAudio.onVoicesReady(populateVoices);
    StoryAudio.onStateChange(updatePlayButtonUI);

    updateProgressUI();
    updateLocationDisplay();
    renderSolarInfoBox(true);
    syncSolarBoxPosition();
    window.addEventListener('resize', syncSolarBoxPosition);
    if (!handleDeepLinkFromURL()) {
      aimAtBestVisibleConstellation();
    }
    registerServiceWorker();
    setupWakeLock();

    requestAnimationFrame(tick);
  }

  init();
})();
