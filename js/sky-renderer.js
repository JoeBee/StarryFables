/**
 * Starry Fables — Real-Time Celestial Sky Canvas Renderer
 * Renders an accurate, high-DPI live night sky with spectral stars,
 * Milky Way dust band, compass horizon, animated golden constellation guides,
 * red night-vision astronomer mode, and optional transparent AR camera overlay.
 */

const SkyRenderer = (() => {
  const milkyWayPts = Astronomy.generateMilkyWayPoints(96);

  // Subtle deterministic pine tree heights along the 360° horizon (inspired by StarryFables1.jpg)
  const horizonTrees = [];
  for (let i = 0; i < 180; i++) {
    const az = i * 2;
    const h1 = Math.sin(i * 0.41) * 0.5 + 0.5;
    const h2 = Math.sin(i * 1.37 + 1.2) * 0.5 + 0.5;
    const h3 = Math.sin(i * 3.1 + 0.5) * 0.5 + 0.5;
    const altDeg = 0.35 + h1 * 1.4 + h2 * 1.1 + h3 * 0.65;
    horizonTrees.push({ az, altDeg });
  }

  let canvas = null;
  let ctx = null;
  let width = 0;
  let height = 0;
  let dpr = 1;

  // Cached screen positions for click/tap picking
  let lastProjectedCenters = [];
  let lastProjectedBodies = [];

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d', { alpha: true });
    resize();
    window.addEventListener('resize', resize);
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getStarColor(spectralType, nightVision) {
    if (nightVision) {
      return '#ff6b5c';
    }
    return ConstellationData.STAR_COLORS[spectralType] || '#ffffff';
  }

  function magToRadius(mag) {
    // Visual hierarchy: mag -1.5 (Sirius) ~ 5.2px, mag 0 ~ 3.9px, mag 2 ~ 2.4px, mag 5.5 ~ 0.9px
    const r = 3.9 - mag * 0.58;
    return Math.max(0.75, Math.min(5.4, r));
  }

  function drawSkyBackground(basis, cx, cy, scale, options) {
    const { arMode, nightVision } = options;
    ctx.clearRect(0, 0, width, height);

    if (arMode) {
      // Very light vignette so white/gold star lines stay legible over live camera feed
      const vig = ctx.createRadialGradient(
        cx,
        cy,
        Math.min(width, height) * 0.25,
        cx,
        cy,
        Math.max(width, height) * 0.75
      );
      vig.addColorStop(0, 'rgba(5, 10, 26, 0.10)');
      vig.addColorStop(1, 'rgba(3, 6, 18, 0.45)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);
      return;
    }

    // Dynamic twilight gradient aligned with viewer's elevation
    const viewAlt = Astronomy.enuToAltAz(basis.F).alt;
    const zenithFactor = Astronomy.clamp((viewAlt + 20) / 110, 0, 1);

    const grad = ctx.createLinearGradient(0, 0, 0, height);
    if (nightVision) {
      grad.addColorStop(0, '#0a0102');
      grad.addColorStop(0.55, '#170305');
      grad.addColorStop(1, '#260609');
    } else {
      const topBlue = Math.round(14 + (1 - zenithFactor) * 14);
      const midBlue = Math.round(28 + (1 - zenithFactor) * 26);
      grad.addColorStop(0, `rgb(4, 7, ${topBlue + 12})`);
      grad.addColorStop(0.55, `rgb(8, 16, ${midBlue + 22})`);
      grad.addColorStop(1, `rgb(15, 29, ${midBlue + 42})`);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  function drawMilkyWay(lstDeg, latDeg, basis, cx, cy, scale, options) {
    if (options.arMode) return;
    const { nightVision } = options;

    ctx.save();
    for (const pt of milkyWayPts) {
      const { alt, az } = Astronomy.raDecToAltAz(pt.ra, pt.dec, lstDeg, latDeg);
      if (alt < -8) continue;
      const enu = Astronomy.altAzToENU(az, alt);
      const proj = Astronomy.projectENU(enu, basis, cx, cy, scale);
      if (!proj) continue;
      if (proj.x < -180 || proj.x > width + 180 || proj.y < -180 || proj.y > height + 180) {
        continue;
      }

      const r = (95 + pt.intensity * 85) * (scale / 360);
      const alpha = (0.028 + pt.intensity * 0.042) * (alt < 0 ? 0.35 : 1);
      const grad = ctx.createRadialGradient(proj.x, proj.y, 0, proj.x, proj.y, r);
      if (nightVision) {
        grad.addColorStop(0, `rgba(180, 35, 35, ${alpha})`);
        grad.addColorStop(1, 'rgba(180, 35, 35, 0)');
      } else {
        grad.addColorStop(0, `rgba(130, 175, 255, ${alpha})`);
        grad.addColorStop(0.45, `rgba(218, 172, 128, ${alpha * 0.55})`);
        grad.addColorStop(1, 'rgba(30, 50, 110, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Draw a light Celestial Coordinate Grid (Declination latitude parallels every 15°
   * and Right Ascension longitude meridians every 1h / 15°), clearly visible on both
   * desktop and high-DPI phone screens in Sky View and AR Camera mode.
   */
  function drawSkyGrid(lstDeg, latDeg, basis, cx, cy, scale, options) {
    if (!options.showGrid) return;
    const { nightVision, arMode } = options;

    const minorAlpha = arMode ? 0.24 : 0.15;
    const majorAlpha = arMode ? 0.42 : 0.28;
    const eqAlpha = arMode ? 0.62 : 0.44;
    const labelAlpha = arMode ? 0.85 : 0.72;

    const strokeMinor = nightVision
      ? `rgba(255, 95, 85, ${minorAlpha})`
      : `rgba(145, 200, 255, ${minorAlpha})`;
    const strokeMajor = nightVision
      ? `rgba(255, 105, 95, ${majorAlpha})`
      : `rgba(155, 210, 255, ${majorAlpha})`;
    const strokeEquator = nightVision
      ? `rgba(255, 125, 110, ${eqAlpha})`
      : `rgba(120, 224, 255, ${eqAlpha})`;
    const labelColor = nightVision
      ? `rgba(255, 145, 135, ${labelAlpha})`
      : `rgba(195, 228, 255, ${labelAlpha})`;
    const eqLabelColor = nightVision
      ? `rgba(255, 170, 155, ${Math.min(0.95, labelAlpha + 0.12)})`
      : `rgba(160, 240, 255, ${Math.min(0.95, labelAlpha + 0.12)})`;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.font = '600 10px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const maxJump = Math.max(width, height) * 0.55;

    function strokeCurve(points) {
      ctx.beginPath();
      let prev = null;
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (
          p &&
          p.dz > 0.06 &&
          p.x > -width * 0.4 &&
          p.x < width * 1.4 &&
          p.y > -height * 0.4 &&
          p.y < height * 1.4
        ) {
          if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) < maxJump) {
            ctx.lineTo(p.x, p.y);
          } else {
            ctx.moveTo(p.x, p.y);
          }
          prev = p;
        } else {
          prev = null;
        }
      }
      ctx.stroke();
    }

    // 1. Declination (Celestial Latitude) parallels every 15°
    const decParallels = [-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75];
    for (const decDeg of decParallels) {
      const pts = [];
      for (let step = 0; step <= 96; step++) {
        const raHours = (step / 96) * 24;
        const aa = Astronomy.raDecToAltAz(raHours, decDeg, lstDeg, latDeg);
        pts.push(Astronomy.projectENU(Astronomy.altAzToENU(aa.az, aa.alt), basis, cx, cy, scale));
      }
      const isMajor = decDeg % 30 === 0;
      ctx.strokeStyle = decDeg === 0 ? strokeEquator : isMajor ? strokeMajor : strokeMinor;
      ctx.lineWidth = decDeg === 0 ? 1.5 : isMajor ? 1.15 : 0.85;
      strokeCurve(pts);
    }

    // 2. Right Ascension (Celestial Longitude) meridians every 1h (15°)
    for (let raHours = 0; raHours < 24; raHours += 1) {
      const pts = [];
      const maxDec = raHours % 2 === 0 ? 80 : 75;
      for (let decDeg = -maxDec; decDeg <= maxDec; decDeg += 5) {
        const aa = Astronomy.raDecToAltAz(raHours, decDeg, lstDeg, latDeg);
        pts.push(Astronomy.projectENU(Astronomy.altAzToENU(aa.az, aa.alt), basis, cx, cy, scale));
      }
      const isMajor = raHours % 2 === 0;
      ctx.strokeStyle = isMajor ? strokeMajor : strokeMinor;
      ctx.lineWidth = isMajor ? 1.15 : 0.8;
      strokeCurve(pts);
    }

    // 3. Crisp coordinate labels at visible grid intersections
    const placedLabels = [];
    function placeLabel(text, x, y, color) {
      if (x < 30 || x > width - 30 || y < 68 || y > height - 110) return;
      const box = { x1: x - 28, y1: y - 10, x2: x + 28, y2: y + 10 };
      if (
        placedLabels.some(
          (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)
        )
      ) {
        return;
      }
      placedLabels.push(box);
      ctx.fillStyle = 'rgba(4, 8, 22, 0.62)';
      ctx.fillText(text, x + 1, y + 1);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    }

    for (let raHours = 0; raHours < 24; raHours += 2) {
      for (const decDeg of [0, 30, -30, 60, -60, 15, -15, 45, -45]) {
        const aa = Astronomy.raDecToAltAz(raHours, decDeg, lstDeg, latDeg);
        const p = Astronomy.projectENU(Astronomy.altAzToENU(aa.az, aa.alt), basis, cx, cy, scale);
        if (!p || p.dz <= 0.15) continue;

        if (decDeg === 0) {
          placeLabel(`${raHours}h  0°`, p.x, p.y - 9, eqLabelColor);
        } else if (decDeg % 30 === 0) {
          const decText = decDeg > 0 ? `+${decDeg}°` : `${decDeg}°`;
          placeLabel(`${raHours}h ${decText}`, p.x, p.y - 9, labelColor);
        } else if (raHours % 4 === 0) {
          const decText = decDeg > 0 ? `+${decDeg}°` : `${decDeg}°`;
          placeLabel(`${decText}`, p.x, p.y - 9, labelColor);
        }
      }
    }

    // 4. North & South Celestial Pole markers
    const poles = [
      { label: 'NCP +90°', dec: 90 },
      { label: 'SCP −90°', dec: -90 },
    ];
    for (const pole of poles) {
      const aa = Astronomy.raDecToAltAz(0, pole.dec, lstDeg, latDeg);
      const p = Astronomy.projectENU(Astronomy.altAzToENU(aa.az, aa.alt), basis, cx, cy, scale);
      if (!p || p.dz <= 0.1) continue;
      if (p.x < 24 || p.x > width - 24 || p.y < 60 || p.y > height - 90) continue;

      ctx.strokeStyle = strokeEquator;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = eqLabelColor;
      ctx.fillText(pole.label, p.x, p.y - 13);
    }

    ctx.restore();
  }

  function drawStar(x, y, mag, spectral, alpha, nowSec, phase, nightVision, emphasize = false) {
    const baseR = magToRadius(mag);
    const twinkle = 0.88 + 0.12 * Math.sin(nowSec * 2.4 + phase);
    const r = baseR * (emphasize ? 1.28 : 1) * twinkle;
    const color = getStarColor(spectral, nightVision);

    ctx.save();
    ctx.globalAlpha = alpha;

    // Outer starlight halo for bright or emphasized stars
    if (mag < 2.6 || emphasize) {
      const haloR = r * (emphasize ? 4.4 : 3.2);
      const halo = ctx.createRadialGradient(x, y, 0, x, y, haloR);
      if (emphasize) {
        halo.addColorStop(0, nightVision ? 'rgba(255, 120, 90, 0.85)' : 'rgba(255, 224, 145, 0.85)');
        halo.addColorStop(0.4, nightVision ? 'rgba(255, 70, 60, 0.25)' : 'rgba(246, 201, 107, 0.28)');
        halo.addColorStop(1, 'rgba(246, 201, 107, 0)');
      } else {
        halo.addColorStop(0, color);
        halo.addColorStop(0.35, color + '55');
        halo.addColorStop(1, 'rgba(0,0,0,0)');
      }
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, haloR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp 4-point sparkle on dazzling stars (mag < 1.2)
    if (mag < 1.2 && alpha > 0.5) {
      const spike = r * 3.4 * twinkle;
      ctx.strokeStyle = nightVision ? 'rgba(255, 130, 110, 0.5)' : 'rgba(255, 248, 230, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - spike, y);
      ctx.lineTo(x + spike, y);
      ctx.moveTo(x, y - spike);
      ctx.lineTo(x, y + spike);
      ctx.stroke();
    }

    // Bright star core
    ctx.fillStyle = emphasize && !nightVision ? '#fff9e6' : color;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.7, r), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawHorizon(basis, cx, cy, scale, options) {
    const { arMode, nightVision } = options;

    // Sample horizon circle every 2 degrees
    const horizonPts = [];
    for (let i = 0; i <= 180; i++) {
      const idx = i % 180;
      const t = horizonTrees[idx];
      const p0 = Astronomy.projectENU(Astronomy.altAzToENU(t.az, 0), basis, cx, cy, scale);
      const pTree = Astronomy.projectENU(
        Astronomy.altAzToENU(t.az, t.altDeg),
        basis,
        cx,
        cy,
        scale
      );
      horizonPts.push({ az: t.az, p0, pTree });
    }

    // Draw subtle ground silhouette below horizon when not in AR mode
    if (!arMode) {
      // Check if any part of the horizon or ground is visible
      const viewAlt = Astronomy.enuToAltAz(basis.F).alt;
      if (viewAlt < 68) {
        ctx.save();
        // Draw pine tree ridgeline segments where visible
        ctx.strokeStyle = nightVision
          ? 'rgba(130, 28, 28, 0.55)'
          : 'rgba(65, 110, 170, 0.35)';
        ctx.lineWidth = 1.5;

        // Collect contiguous visible runs of horizon line
        let run = [];
        const flushRun = () => {
          if (run.length < 2) {
            run = [];
            return;
          }
          // Fill subtle ground veil beneath the horizon curve
          ctx.beginPath();
          ctx.moveTo(run[0].pTree.x, run[0].pTree.y);
          for (let k = 1; k < run.length; k++) {
            ctx.lineTo(run[k].pTree.x, run[k].pTree.y);
          }
          // Extend down to bottom corners along screen normal to ground
          const last = run[run.length - 1].pTree;
          const first = run[0].pTree;
          ctx.lineTo(last.x, height + 200);
          ctx.lineTo(first.x, height + 200);
          ctx.closePath();

          ctx.fillStyle = nightVision
            ? 'rgba(14, 2, 3, 0.68)'
            : 'rgba(5, 11, 24, 0.68)';
          ctx.fill();

          // Subtle glowing horizon rim
          ctx.beginPath();
          ctx.moveTo(run[0].p0.x, run[0].p0.y);
          for (let k = 1; k < run.length; k++) {
            ctx.lineTo(run[k].p0.x, run[k].p0.y);
          }
          ctx.stroke();

          run = [];
        };

        for (let i = 0; i < horizonPts.length; i++) {
          const item = horizonPts[i];
          if (
            item.p0 &&
            item.pTree &&
            item.p0.dz > 0.05 &&
            Math.abs(item.p0.x - cx) < width * 1.4 &&
            Math.abs(item.p0.y - cy) < height * 1.4
          ) {
            if (
              run.length > 0 &&
              Math.hypot(
                item.p0.x - run[run.length - 1].p0.x,
                item.p0.y - run[run.length - 1].p0.y
              ) > width * 0.6
            ) {
              flushRun();
            }
            run.push(item);
          } else {
            flushRun();
          }
        }
        flushRun();
        ctx.restore();
      }
    }

    // Cardinal & intercardinal compass badges along horizon
    const cardinals = [
      { label: 'N', az: 0, major: true },
      { label: 'NE', az: 45, major: false },
      { label: 'E', az: 90, major: true },
      { label: 'SE', az: 135, major: false },
      { label: 'S', az: 180, major: true },
      { label: 'SW', az: 225, major: false },
      { label: 'W', az: 270, major: true },
      { label: 'NW', az: 315, major: false },
    ];

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const c of cardinals) {
      const p = Astronomy.projectENU(Astronomy.altAzToENU(c.az, 1.5), basis, cx, cy, scale);
      if (!p || p.dz <= 0.1) continue;
      if (p.x < -30 || p.x > width + 30 || p.y < -30 || p.y > height + 30) continue;

      ctx.font = c.major
        ? '700 13px system-ui, -apple-system, sans-serif'
        : '600 11px system-ui, -apple-system, sans-serif';

      // Pill backdrop for crispness
      const padX = c.major ? 9 : 7;
      const pillH = c.major ? 22 : 18;
      const textW = ctx.measureText(c.label).width;
      ctx.fillStyle = nightVision
        ? 'rgba(35, 5, 8, 0.72)'
        : 'rgba(10, 20, 46, 0.68)';
      roundRect(ctx, p.x - textW / 2 - padX, p.y - pillH / 2, textW + padX * 2, pillH, 9);
      ctx.fill();

      ctx.strokeStyle = c.major
        ? nightVision
          ? 'rgba(255, 95, 85, 0.6)'
          : 'rgba(246, 201, 107, 0.55)'
        : nightVision
          ? 'rgba(255, 95, 85, 0.25)'
          : 'rgba(160, 195, 255, 0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = c.major
        ? nightVision
          ? '#ff8578'
          : '#f6c96b'
        : nightVision
          ? 'rgba(255, 130, 120, 0.8)'
          : 'rgba(200, 220, 255, 0.82)';
      ctx.fillText(c.label, p.x, p.y + 0.5);
    }
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /**
   * Draw a constellation's stick figure, glow aura, and star labels.
   */
  function drawConstellationOverlay(
    c,
    projectedStars,
    centerProj,
    mode, // 'subtle' (all-lines / guide-map mode) | 'revealed'
    revealProgress,
    nowSec,
    nightVision,
    placedLabels = null,
    guideSheetOpen = false
  ) {
    const isRevealed = mode === 'revealed';
    const ease = 1 - Math.pow(1 - Astronomy.clamp(revealProgress, 0, 1), 3);
    const bottomSafeMargin = guideSheetOpen ? Math.min(height * 0.48, 310) : 135;

    // 1. Soft mythic starlight nebula glow behind revealed constellation
    if (isRevealed && centerProj && centerProj.dz > 0) {
      // Estimate screen span of constellation
      let maxDist = 70;
      for (const ps of projectedStars) {
        if (ps) {
          const d = Math.hypot(ps.x - centerProj.x, ps.y - centerProj.y);
          if (d > maxDist) maxDist = d;
        }
      }
      const auraR = Math.min(Math.max(maxDist * 1.35, 90), Math.min(width, height) * 0.48);
      const pulse = 0.92 + 0.08 * Math.sin(nowSec * 2.1);

      ctx.save();
      const grad = ctx.createRadialGradient(
        centerProj.x,
        centerProj.y,
        0,
        centerProj.x,
        centerProj.y,
        auraR * pulse
      );
      if (nightVision) {
        grad.addColorStop(0, `rgba(255, 70, 55, ${0.14 * ease})`);
        grad.addColorStop(0.55, `rgba(200, 35, 30, ${0.06 * ease})`);
        grad.addColorStop(1, 'rgba(200, 35, 30, 0)');
      } else {
        grad.addColorStop(0, `rgba(246, 201, 107, ${0.14 * ease})`);
        grad.addColorStop(0.48, `rgba(90, 210, 232, ${0.07 * ease})`);
        grad.addColorStop(1, 'rgba(90, 210, 232, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(centerProj.x, centerProj.y, auraR * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Constellation connecting lines
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const totalLines = c.lines.length;
    c.lines.forEach(([i, j], idx) => {
      const a = projectedStars[i];
      const b = projectedStars[j];
      if (!a || !b) return;
      if (a.dz <= 0 && b.dz <= 0) return;

      // Progressive draw-in when revealed
      let segT = 1;
      if (isRevealed && ease < 1) {
        const segStart = (idx / Math.max(1, totalLines)) * 0.55;
        const segDur = 0.45;
        segT = Astronomy.clamp((ease - segStart) / segDur, 0, 1);
        if (segT <= 0) return;
      }

      const ex = a.x + (b.x - a.x) * segT;
      const ey = a.y + (b.y - a.y) * segT;

      if (isRevealed) {
        // Warm outer golden glow
        ctx.strokeStyle = nightVision
          ? 'rgba(255, 85, 70, 0.34)'
          : 'rgba(246, 201, 107, 0.32)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Crisp luminous inner line
        ctx.strokeStyle = nightVision
          ? 'rgba(255, 130, 115, 0.92)'
          : 'rgba(255, 224, 148, 0.94)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      } else {
        // Subtle atlas / revealed-guide neighborhood lines
        ctx.strokeStyle = nightVision
          ? 'rgba(255, 90, 80, 0.22)'
          : 'rgba(140, 185, 255, 0.24)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    });
    ctx.restore();

    // 3. Star names & Constellation banner when revealed
    if (isRevealed && ease > 0.25) {
      const labelAlpha = Astronomy.clamp((ease - 0.25) / 0.5, 0, 1);
      ctx.save();
      ctx.globalAlpha = labelAlpha;

      // Highlight brightest named stars (up to 6) avoiding overlapping text boxes
      const placedBoxes = placedLabels ? [...placedLabels] : [];
      const sortedStarIndices = c.stars
        .map((s, idx) => ({ s, idx }))
        .filter(({ s }) => s.name && !/^(Pi|Nu|Eta|Theta|Zeta|Kappa|Delta|Epsilon|Rho|Gamma|Iota|Tau|Phi|Mu|Lambda|41)\b/i.test(s.name))
        .sort((a, b) => a.s.mag - b.s.mag)
        .slice(0, 6);

      ctx.font = '600 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      for (const { s, idx } of sortedStarIndices) {
        const p = projectedStars[idx];
        if (!p || p.dz <= 0.1) continue;
        if (p.x < 16 || p.x > width - 80 || p.y < 70 || p.y > height - 160) continue;

        const lx = p.x + 9;
        const ly = p.y - 6;
        const tw = ctx.measureText(s.name).width;
        const box = { x1: lx - 4, y1: ly - 9, x2: lx + tw + 4, y2: ly + 9 };

        const overlaps = placedBoxes.some(
          (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)
        );
        if (overlaps) continue;
        placedBoxes.push(box);
        if (placedLabels) placedLabels.push(box);

        // Star ring indicator
        ctx.strokeStyle = nightVision
          ? 'rgba(255, 130, 115, 0.7)'
          : 'rgba(246, 201, 107, 0.75)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp readable star name with dark halo
        ctx.fillStyle = 'rgba(4, 8, 22, 0.78)';
        ctx.fillText(s.name, lx + 1, ly + 1);
        ctx.fillStyle = nightVision ? '#ffb0a6' : '#ffedc2';
        ctx.fillText(s.name, lx, ly);
      }

      // Floating constellation name badge above the constellation
      if (centerProj && centerProj.dz > 0.05) {
        let topY = centerProj.y;
        for (const p of projectedStars) {
          if (p && p.dz > 0 && p.y < topY) topY = p.y;
        }
        const maxBadgeY = Math.max(88, height - bottomSafeMargin);
        const badgeY = Astronomy.clamp(topY - 26, 78, maxBadgeY);
        const badgeX = Astronomy.clamp(centerProj.x, 90, width - 90);
        const titleText = `${c.name.toUpperCase()}  •  ${c.meaning}`;

        ctx.font = '700 12px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw = ctx.measureText(titleText).width;
        const pw = tw + 24;
        const ph = 26;

        if (placedLabels) {
          placedLabels.push({
            x1: badgeX - pw / 2 - 4,
            y1: badgeY - ph / 2 - 4,
            x2: badgeX + pw / 2 + 4,
            y2: badgeY + ph / 2 + 4,
          });
        }

        ctx.fillStyle = nightVision
          ? 'rgba(42, 6, 8, 0.85)'
          : 'rgba(10, 19, 44, 0.82)';
        roundRect(ctx, badgeX - pw / 2, badgeY - ph / 2, pw, ph, 13);
        ctx.fill();

        ctx.strokeStyle = nightVision
          ? 'rgba(255, 100, 90, 0.75)'
          : 'rgba(246, 201, 107, 0.78)';
        ctx.lineWidth = 1.25;
        ctx.stroke();

        ctx.fillStyle = nightVision ? '#ff9d92' : '#f8d37b';
        ctx.fillText(titleText, badgeX, badgeY + 0.5);
      }

      ctx.restore();
    }
  }

  /**
   * Check whether a screen coordinate falls behind the centered bottom Guide Sheet.
   */
  function isBehindGuideSheet(x, y, guideSheetOpen) {
    if (!guideSheetOpen) return y > height - 96;
    const sheetHalfW = Math.min(285, width * 0.5 - 8);
    const sheetTopY = height - Math.min(height * 0.48, 310);
    if (y > height - 24) return true;
    return y > sheetTopY && x > width * 0.5 - sheetHalfW && x < width * 0.5 + sheetHalfW;
  }

  /**
   * Draw clean, small-print collision-free constellation name labels across the visible sky
   * on BOTH the main star / live camera map and the revealed constellation guide map.
   */
  function drawConstellationLabels(items, revealedId, nightVision, placedLabels, guideSheetOpen, arMode) {
    if (!items.length) return;
    const minY = 66;

    ctx.save();
    ctx.font = guideSheetOpen
      ? '600 10px system-ui, -apple-system, sans-serif'
      : '500 9.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const item of items) {
      const c = item.constellation;
      if (revealedId && c.id === revealedId) continue;

      const x = item.x;
      const y = item.y - 12;
      if (x < 34 || x > width - 34 || y < minY || isBehindGuideSheet(x, y, guideSheetOpen)) continue;

      const label = c.name;
      const tw = ctx.measureText(label).width;
      const box = { x1: x - tw / 2 - 5, y1: y - 8, x2: x + tw / 2 + 5, y2: y + 8 };

      const overlaps = placedLabels.some(
        (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)
      );
      if (overlaps) continue;
      placedLabels.push(box);

      const aboveHorizon = item.alt >= -2;
      const baseAlpha = guideSheetOpen || arMode ? 0.84 : 0.7;
      const alpha = aboveHorizon ? baseAlpha : 0.34;

      ctx.globalAlpha = alpha;
      // Soft dark legibility backdrop
      ctx.fillStyle = 'rgba(4, 8, 22, 0.82)';
      ctx.fillText(label, x + 1, y + 1);
      ctx.fillStyle = nightVision ? '#ff9f94' : '#b8d7ff';
      ctx.fillText(label, x, y);
    }

    ctx.restore();
  }

  /**
   * Draw real-time Moon (with realistic phase oriented toward the Sun)
   * and all 7 major planets (with Saturn's rings, steady planetary glow, and crisp labels).
   */
  function drawSolarSystem(
    solarSystem,
    basis,
    cx,
    cy,
    scale,
    revealedBody,
    revealProgress,
    nowSec,
    nightVision,
    placedLabels,
    guideSheetOpen
  ) {
    lastProjectedBodies = [];
    if (!solarSystem || !solarSystem.bodies) return;

    const sunENU = solarSystem.sun
      ? Astronomy.altAzToENU(solarSystem.sun.az, solarSystem.sun.alt)
      : null;

    // Draw planets first, then Sun, then Moon on top
    const ordered = [...solarSystem.bodies].sort((a, b) => {
      const rank = (x) => (x.type === 'moon' ? 2 : x.type === 'sun' ? 1 : 0);
      if (rank(a) !== rank(b)) return rank(a) - rank(b);
      return b.mag - a.mag;
    });

    for (const body of ordered) {
      const enu = Astronomy.altAzToENU(body.az, body.alt);
      const p = Astronomy.projectENU(enu, basis, cx, cy, scale);
      if (!p || p.dz <= 0.04) continue;
      if (p.x < -60 || p.x > width + 60 || p.y < -60 || p.y > height + 60) continue;

      const meta = typeof SolarSystemData !== 'undefined' ? SolarSystemData.getMeta(body.id) : null;
      const isSelected = revealedBody && revealedBody.id === body.id;
      const aboveHorizon = body.alt >= 0;
      const alpha = aboveHorizon ? 1.0 : isSelected ? 0.62 : 0.32;

      lastProjectedBodies.push({
        body,
        x: p.x,
        y: p.y,
        alt: body.alt,
      });

      if (body.type === 'moon') {
        drawMoon(body, enu, sunENU, p, basis, cx, cy, scale, alpha, isSelected, nowSec, nightVision);
      } else if (body.type === 'sun') {
        drawSun(p, alpha, isSelected, nowSec, nightVision);
      } else {
        drawPlanet(body, meta, p, alpha, isSelected, nowSec, nightVision);
      }

      // Label placement (avoiding collisions)
      const labelOffset =
        body.type === 'moon' || body.type === 'sun'
          ? isSelected
            ? 23
            : 19
          : isSelected
            ? 15
            : 12;
      const lx = p.x;
      const ly = p.y + labelOffset;
      const maxLabelY = guideSheetOpen ? height - Math.min(height * 0.44, 285) : height - 96;

      if (isSelected) {
        // Prominent floating title pill above selected Moon / Planet
        const ease = 1 - Math.pow(1 - Astronomy.clamp(revealProgress, 0, 1), 3);
        const subtitle =
          body.type === 'moon'
            ? `${body.phaseName} (${body.illuminationPct}%)`
            : meta
              ? meta.meaning
              : `Mag ${body.mag.toFixed(1)}`;
        const titleText = `${body.name.toUpperCase()}  •  ${subtitle}`;

        ctx.save();
        ctx.globalAlpha = Astronomy.clamp(ease, 0.35, 1);
        ctx.font = '700 12px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw = ctx.measureText(titleText).width;
        const pw = tw + 24;
        const ph = 26;
        const bx = Astronomy.clamp(p.x, pw / 2 + 12, width - pw / 2 - 12);
        const by = Astronomy.clamp(p.y - (body.type === 'moon' ? 32 : 26), 78, Math.max(92, maxLabelY));

        placedLabels.push({
          x1: bx - pw / 2 - 4,
          y1: by - ph / 2 - 4,
          x2: bx + pw / 2 + 4,
          y2: by + ph / 2 + 4,
        });

        ctx.fillStyle = nightVision ? 'rgba(42, 6, 8, 0.88)' : 'rgba(10, 19, 44, 0.86)';
        roundRect(ctx, bx - pw / 2, by - ph / 2, pw, ph, 13);
        ctx.fill();
        ctx.strokeStyle = nightVision ? 'rgba(255, 110, 95, 0.82)' : 'rgba(246, 201, 107, 0.84)';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.fillStyle = nightVision ? '#ffb4a8' : '#ffe39b';
        ctx.fillText(titleText, bx, by + 0.5);
        ctx.restore();
      } else if (lx > 28 && lx < width - 28 && ly > 66 && !isBehindGuideSheet(lx, ly, guideSheetOpen)) {
        const labelText =
          body.type === 'moon' ? `Moon (${body.illuminationPct}%)` : body.name;
        ctx.save();
        ctx.font =
          body.type === 'moon'
            ? '700 11.5px system-ui, -apple-system, sans-serif'
            : '600 11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw = ctx.measureText(labelText).width;
        const box = { x1: lx - tw / 2 - 5, y1: ly - 9, x2: lx + tw / 2 + 5, y2: ly + 9 };
        const overlaps = placedLabels.some(
          (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)
        );
        if (!overlaps) {
          placedLabels.push(box);
          ctx.globalAlpha = aboveHorizon ? 0.96 : 0.45;
          ctx.fillStyle = 'rgba(4, 8, 22, 0.82)';
          ctx.fillText(labelText, lx + 1, ly + 1);
          ctx.fillStyle = nightVision
            ? '#ff9d90'
            : body.type === 'sun'
              ? '#ffe27a'
              : body.type === 'moon'
                ? '#fff6dc'
                : '#7be8ff';
          ctx.fillText(labelText, lx, ly);
        }
        ctx.restore();
      }
    }
  }

  function drawSun(p, alpha, isSelected, nowSec, nightVision) {
    const r = isSelected ? 14 : 11.5;
    const pulse = 1 + 0.04 * Math.sin(nowSec * 2.5);

    ctx.save();
    ctx.globalAlpha = alpha;

    // Warm radiant solar corona
    const haloR = r * 4.2 * pulse;
    const halo = ctx.createRadialGradient(p.x, p.y, r * 0.3, p.x, p.y, haloR);
    if (nightVision) {
      halo.addColorStop(0, 'rgba(255, 110, 85, 0.85)');
      halo.addColorStop(0.35, 'rgba(220, 55, 40, 0.32)');
      halo.addColorStop(1, 'rgba(220, 55, 40, 0)');
    } else {
      halo.addColorStop(0, 'rgba(255, 244, 185, 0.95)');
      halo.addColorStop(0.32, 'rgba(255, 198, 74, 0.42)');
      halo.addColorStop(0.65, 'rgba(255, 152, 46, 0.14)');
      halo.addColorStop(1, 'rgba(255, 152, 46, 0)');
    }
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle 8-ray solar shimmer
    ctx.strokeStyle = nightVision ? 'rgba(255, 130, 110, 0.5)' : 'rgba(255, 224, 128, 0.6)';
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 + nowSec * 0.06;
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(ang) * (r + 2), p.y + Math.sin(ang) * (r + 2));
      ctx.lineTo(p.x + Math.cos(ang) * (r + 7.5), p.y + Math.sin(ang) * (r + 7.5));
      ctx.stroke();
    }

    // Luminous solar disc
    const discGrad = ctx.createRadialGradient(p.x - r * 0.2, p.y - r * 0.2, r * 0.1, p.x, p.y, r);
    if (nightVision) {
      discGrad.addColorStop(0, '#ffbeb2');
      discGrad.addColorStop(1, '#d9483b');
    } else {
      discGrad.addColorStop(0, '#fffbe6');
      discGrad.addColorStop(0.7, '#ffe078');
      discGrad.addColorStop(1, '#f5a836');
    }
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();

    if (isSelected) {
      const selPulse = 1 + 0.08 * Math.sin(nowSec * 3.8);
      ctx.strokeStyle = nightVision ? 'rgba(255, 120, 105, 0.92)' : 'rgba(246, 201, 107, 0.94)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (r + 6) * selPulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawMoon(moon, moonENU, sunENU, p, basis, cx, cy, scale, alpha, isSelected, nowSec, nightVision) {
    const r = isSelected ? 14 : 11;

    // Find screen direction from Moon toward the Sun so the illuminated crescent points realistically
    let sunScreenAngle = moon.waxing ? Math.PI : 0;
    if (sunENU) {
      const dot = sunENU.e * moonENU.e + sunENU.n * moonENU.n + sunENU.u * moonENU.u;
      let te = sunENU.e - dot * moonENU.e;
      let tn = sunENU.n - dot * moonENU.n;
      let tu = sunENU.u - dot * moonENU.u;
      const tLen = Math.hypot(te, tn, tu);
      if (tLen > 1e-4) {
        te /= tLen;
        tn /= tLen;
        tu /= tLen;
        const stepENU = {
          e: moonENU.e + te * 0.025,
          n: moonENU.n + tn * 0.025,
          u: moonENU.u + tu * 0.025,
        };
        const sp = Astronomy.projectENU(stepENU, basis, cx, cy, scale);
        if (sp) {
          sunScreenAngle = Math.atan2(sp.y - p.y, sp.x - p.x);
        }
      }
    }

    ctx.save();
    ctx.globalAlpha = alpha;

    // Outer moonlight glow halo
    const haloR = r * (2.6 + moon.illumination * 1.4);
    const halo = ctx.createRadialGradient(p.x, p.y, r * 0.4, p.x, p.y, haloR);
    if (nightVision) {
      halo.addColorStop(0, `rgba(255, 110, 95, ${0.28 + moon.illumination * 0.25})`);
      halo.addColorStop(0.5, 'rgba(200, 45, 38, 0.12)');
      halo.addColorStop(1, 'rgba(200, 45, 38, 0)');
    } else {
      halo.addColorStop(0, `rgba(255, 248, 222, ${0.28 + moon.illumination * 0.28})`);
      halo.addColorStop(0.45, 'rgba(185, 212, 255, 0.12)');
      halo.addColorStop(1, 'rgba(120, 165, 240, 0)');
    }
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Draw phase disc clipped to circle
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(sunScreenAngle);

    const darkColor = nightVision ? '#2b0709' : '#182442';
    const litColor = nightVision ? '#ff998c' : '#f7f1dd';

    // Dark side (subtle earthshine)
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = darkColor;
    ctx.fill();
    ctx.clip();

    // Lit hemisphere facing +X (toward Sun)
    if (moon.illumination > 0.01) {
      ctx.fillStyle = litColor;
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
      ctx.closePath();
      ctx.fill();

      // Terminator ellipse: cos(phaseAngle) = 2 * illumination - 1
      const k = 2 * moon.illumination - 1; // -1 (new) .. 0 (quarter) .. +1 (full)
      const rx = Math.abs(k) * r;
      if (rx > 0.25) {
        ctx.fillStyle = k >= 0 ? litColor : darkColor;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, r, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle lunar maria shading on the lit face
      ctx.fillStyle = nightVision ? 'rgba(130, 30, 28, 0.24)' : 'rgba(145, 140, 128, 0.24)';
      ctx.beginPath();
      ctx.arc(r * 0.22, -r * 0.2, r * 0.34, 0, Math.PI * 2);
      ctx.arc(-r * 0.25, r * 0.16, r * 0.28, 0, Math.PI * 2);
      ctx.arc(r * 0.08, r * 0.36, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Subtle rim outline so New/Crescent Moon remains visible against dark sky
    ctx.strokeStyle = nightVision ? 'rgba(255, 130, 115, 0.65)' : 'rgba(255, 245, 215, 0.62)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();

    if (isSelected) {
      const pulse = 1 + 0.08 * Math.sin(nowSec * 3.8);
      ctx.strokeStyle = nightVision ? 'rgba(255, 120, 105, 0.9)' : 'rgba(246, 201, 107, 0.92)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (r + 5) * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawPlanet(body, meta, p, alpha, isSelected, nowSec, nightVision) {
    const baseR =
      body.id === 'venus'
        ? 5.0
        : body.id === 'jupiter'
          ? 4.6
          : body.id === 'mars'
            ? 4.1
            : body.id === 'saturn'
              ? 3.9
              : body.id === 'mercury'
                ? 3.3
                : 2.9;
    const r = isSelected ? baseR * 1.25 : baseR;
    const fillColor = nightVision ? '#ff7c6e' : meta ? meta.color : '#ffe8b6';

    ctx.save();
    ctx.globalAlpha = alpha;

    // Steady planetary halo (no twinkle spikes, distinguishing planets from stars)
    const haloR = r * (isSelected ? 4.5 : 3.4);
    const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
    if (nightVision) {
      halo.addColorStop(0, 'rgba(255, 110, 95, 0.72)');
      halo.addColorStop(0.45, 'rgba(220, 55, 45, 0.22)');
      halo.addColorStop(1, 'rgba(220, 55, 45, 0)');
    } else {
      halo.addColorStop(0, fillColor);
      halo.addColorStop(0.42, meta ? meta.glowColor : 'rgba(246, 201, 107, 0.3)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Saturn's iconic tilted rings!
    if (meta && meta.ring) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-0.36);
      ctx.strokeStyle = nightVision ? 'rgba(255, 145, 130, 0.85)' : 'rgba(246, 224, 165, 0.88)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 2.25, r * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Solid planetary disc
    ctx.fillStyle = fillColor;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Crisp subtle planetary marker ring (distinguishes planets cleanly from background stars)
    const ringR = isSelected ? (r + 6) * (1 + 0.08 * Math.sin(nowSec * 3.8)) : r + 3.8;
    ctx.strokeStyle = isSelected
      ? nightVision
        ? 'rgba(255, 120, 105, 0.92)'
        : 'rgba(246, 201, 107, 0.94)'
      : nightVision
        ? 'rgba(255, 115, 105, 0.48)'
        : 'rgba(115, 225, 255, 0.56)';
    ctx.lineWidth = isSelected ? 1.8 : 1.1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Draw the center aiming reticle (Step 1 viewfinder).
   */
  function drawReticle(cx, cy, hasTarget, isRevealed, nowSec, nightVision) {
    if (isRevealed) return; // Keep view clean once constellation guide is revealed

    ctx.save();
    const pulse = hasTarget ? 1 + 0.06 * Math.sin(nowSec * 4.5) : 1;
    const r = (hasTarget ? 34 : 28) * pulse;

    ctx.strokeStyle = hasTarget
      ? nightVision
        ? 'rgba(255, 110, 95, 0.88)'
        : 'rgba(246, 201, 107, 0.85)'
      : nightVision
        ? 'rgba(255, 95, 85, 0.35)'
        : 'rgba(180, 210, 255, 0.35)';
    ctx.lineWidth = hasTarget ? 2 : 1.3;

    // 4 delicate viewfinder arcs
    for (let q = 0; q < 4; q++) {
      const start = q * (Math.PI / 2) + 0.25;
      const end = (q + 1) * (Math.PI / 2) - 0.25;
      ctx.beginPath();
      ctx.arc(cx, cy, r, start, end);
      ctx.stroke();
    }

    // Center dot
    ctx.fillStyle = hasTarget
      ? nightVision
        ? '#ff8578'
        : '#f6c96b'
      : 'rgba(200, 220, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(cx, cy, hasTarget ? 3 : 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Draw a golden directional guide arrow pointing toward a chosen constellation or solar system body.
   */
  function drawGuideArrow(target, lstDeg, latDeg, basis, cx, cy, scale, nowSec, nightVision, solarCardRect = null) {
    if (!target) return;
    const ra = target.center ? target.center.ra : target.ra;
    const dec = target.center ? target.center.dec : target.dec;
    const { alt, az } = Astronomy.raDecToAltAz(ra, dec, lstDeg, latDeg);
    const targetENU = Astronomy.altAzToENU(az, alt);
    const dot =
      targetENU.e * basis.F.e + targetENU.n * basis.F.n + targetENU.u * basis.F.u;
    const angleDeg = Math.acos(Astronomy.clamp(dot, -1, 1)) * Astronomy.RAD;

    if (angleDeg < 10) return; // Already aimed right at it!

    const dx = targetENU.e * basis.R.e + targetENU.n * basis.R.n + targetENU.u * basis.R.u;
    const dy = targetENU.e * basis.U.e + targetENU.n * basis.U.n + targetENU.u * basis.U.u;
    const screenAngle = Math.atan2(-dy, dx); // canvas Y is down

    const orbitR = Math.min(width, height) * 0.32;
    const pulse = 1 + 0.05 * Math.sin(nowSec * 5);
    let ax = cx + Math.cos(screenAngle) * orbitR * pulse;
    let ay = cy + Math.sin(screenAngle) * orbitR * pulse;

    // Keep the arrow & its label clear of the Sun, Moon & Planets card so it's never hidden behind it
    if (solarCardRect && solarCardRect.width > 0 && solarCardRect.height > 0) {
      const pad = 26;
      const rLeft = solarCardRect.left - pad;
      const rRight = solarCardRect.right + pad;
      const rTop = solarCardRect.top - pad;
      const rBottom = solarCardRect.bottom + pad;
      if (ax >= rLeft && ax <= rRight && ay >= rTop && ay <= rBottom) {
        const pushRightX = Math.min(width - 42, rRight + 10);
        const pushBottomY = Math.min(height - 110, rBottom + 10);
        if (Math.abs(pushRightX - ax) < Math.abs(pushBottomY - ay) && pushRightX < width - 50) {
          ax = pushRightX;
        } else {
          ay = pushBottomY;
        }
      }
    }

    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(screenAngle);

    // Glowing chevron arrow
    ctx.fillStyle = nightVision ? '#ff7a6b' : '#f6c96b';
    ctx.shadowColor = nightVision ? '#ff4433' : '#f6c96b';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Distance & name tag next to arrow
    ctx.save();
    const label = `${target.name} • ${Math.round(angleDeg)}°`;
    ctx.font = '700 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(label).width;
    const lx = Astronomy.clamp(
      ax - Math.cos(screenAngle) * 34,
      tw / 2 + 16,
      width - tw / 2 - 16
    );
    const ly = Astronomy.clamp(
      ay - Math.sin(screenAngle) * 34,
      72,
      height - 110
    );

    ctx.fillStyle = nightVision ? 'rgba(42, 6, 8, 0.86)' : 'rgba(10, 19, 44, 0.85)';
    roundRect(ctx, lx - tw / 2 - 10, ly - 12, tw + 20, 24, 12);
    ctx.fill();
    ctx.strokeStyle = nightVision ? 'rgba(255, 100, 90, 0.7)' : 'rgba(246, 201, 107, 0.7)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = nightVision ? '#ffb0a6' : '#ffe29a';
    ctx.fillText(label, lx, ly + 0.5);
    ctx.restore();
  }

  /**
   * Main per-frame sky render routine.
   */
  function render(state) {
    if (!ctx) return;
    const {
      viewAz,
      viewAlt,
      viewRoll,
      fovDeg,
      lstDeg,
      latDeg,
      targetMatch,
      revealedConstellation,
      revealedBody,
      revealProgress,
      guidedConstellation,
      solarSystem,
      solarCardRect,
      showSolarSystem = true,
      showAllLines,
      showGrid,
      arMode,
      nightVision,
      nowSec,
    } = state;

    const cx = width * 0.5;
    const cy = height * 0.5;
    const scale = Astronomy.computeProjectionScale(width, height, fovDeg);
    const basis = Astronomy.buildCameraBasis(viewAz, viewAlt, viewRoll);
    const guideSheetOpen = !!(revealedConstellation || revealedBody);
    const showGuideNamesAndLines = showAllLines || guideSheetOpen;

    // 1. Deep twilight sky backdrop
    drawSkyBackground(basis, cx, cy, scale, { arMode, nightVision });

    // 2. Real Milky Way band
    drawMilkyWay(lstDeg, latDeg, basis, cx, cy, scale, { arMode, nightVision });

    // 3. Light Celestial Coordinate Grid (Declination latitude & Right Ascension longitude)
    drawSkyGrid(lstDeg, latDeg, basis, cx, cy, scale, { showGrid, nightVision, arMode });

    // 4. Faint deterministic background starfield
    for (let i = 0; i < ConstellationData.FAINT_STARS.length; i++) {
      const s = ConstellationData.FAINT_STARS[i];
      const { alt, az } = Astronomy.raDecToAltAz(s.ra, s.dec, lstDeg, latDeg);
      if (alt < -18) continue;
      const p = Astronomy.projectENU(Astronomy.altAzToENU(az, alt), basis, cx, cy, scale);
      if (!p || p.dz <= 0) continue;
      if (p.x < -10 || p.x > width + 10 || p.y < -10 || p.y > height + 10) continue;

      const horizonFade = alt >= 0 ? 0.72 : 0.16;
      drawStar(p.x, p.y, s.mag, s.color, horizonFade, nowSec, s.twinklePhase, nightVision, false);
    }

    // 5. Extra bright real stars
    for (let i = 0; i < ConstellationData.EXTRA_BRIGHT_STARS.length; i++) {
      const s = ConstellationData.EXTRA_BRIGHT_STARS[i];
      const { alt, az } = Astronomy.raDecToAltAz(s.ra, s.dec, lstDeg, latDeg);
      const p = Astronomy.projectENU(Astronomy.altAzToENU(az, alt), basis, cx, cy, scale);
      if (!p || p.dz <= 0) continue;
      if (p.x < -20 || p.x > width + 20 || p.y < -20 || p.y > height + 20) continue;

      const alpha = alt >= 0 ? 0.96 : 0.24;
      drawStar(p.x, p.y, s.mag, s.color, alpha, nowSec, i * 1.3, nightVision, false);
    }

    // 6. Project all 88 constellations & render lines / stars
    lastProjectedCenters = [];
    let revealedBundle = null;

    for (let ci = 0; ci < ConstellationData.CONSTELLATIONS.length; ci++) {
      const c = ConstellationData.CONSTELLATIONS[ci];
      const centerAA = Astronomy.raDecToAltAz(c.center.ra, c.center.dec, lstDeg, latDeg);
      const centerProj = Astronomy.projectENU(
        Astronomy.altAzToENU(centerAA.az, centerAA.alt),
        basis,
        cx,
        cy,
        scale
      );

      if (centerProj && centerProj.dz > 0) {
        lastProjectedCenters.push({
          constellation: c,
          x: centerProj.x,
          y: centerProj.y,
          alt: centerAA.alt,
        });
      }

      const projectedStars = c.stars.map((s) => {
        const aa = Astronomy.raDecToAltAz(s.ra, s.dec, lstDeg, latDeg);
        const p = Astronomy.projectENU(Astronomy.altAzToENU(aa.az, aa.alt), basis, cx, cy, scale);
        if (!p) return null;
        return { ...p, alt: aa.alt, star: s };
      });

      const isRevealed = revealedConstellation && revealedConstellation.id === c.id;

      if (showGuideNamesAndLines && !isRevealed) {
        drawConstellationOverlay(c, projectedStars, centerProj, 'subtle', 1, nowSec, nightVision);
      }

      if (isRevealed) {
        revealedBundle = { c, projectedStars, centerProj };
      }

      // Draw constellation's stars
      for (let si = 0; si < projectedStars.length; si++) {
        const ps = projectedStars[si];
        if (!ps || ps.dz <= 0) continue;
        if (ps.x < -24 || ps.x > width + 24 || ps.y < -24 || ps.y > height + 24) continue;
        const alpha = ps.alt >= 0 ? 1.0 : isRevealed ? 0.55 : 0.25;
        drawStar(
          ps.x,
          ps.y,
          ps.star.mag,
          ps.star.color,
          alpha,
          nowSec,
          ci * 7 + si * 2.1,
          nightVision,
          isRevealed
        );
      }
    }

    // 7. Horizon silhouette & cardinal compass markers
    drawHorizon(basis, cx, cy, scale, { arMode, nightVision });

    // Shared label collision tracker (highest-priority labels placed first)
    const placedLabels = [];

    // 8. Draw the Revealed Constellation Guide on top so it shines unmistakably!
    if (revealedBundle) {
      drawConstellationOverlay(
        revealedBundle.c,
        revealedBundle.projectedStars,
        revealedBundle.centerProj,
        'revealed',
        revealProgress,
        nowSec,
        nightVision,
        placedLabels,
        guideSheetOpen
      );
      // Re-stamp star cores cleanly over the golden lines
      for (let si = 0; si < revealedBundle.projectedStars.length; si++) {
        const ps = revealedBundle.projectedStars[si];
        if (!ps || ps.dz <= 0) continue;
        drawStar(
          ps.x,
          ps.y,
          ps.star.mag,
          ps.star.color,
          1,
          nowSec,
          si * 1.9,
          nightVision,
          true
        );
      }
    }

    // 9. Real-time Moon (with phase) & 7 major planets
    if (showSolarSystem && solarSystem) {
      drawSolarSystem(
        solarSystem,
        basis,
        cx,
        cy,
        scale,
        revealedBody,
        revealProgress,
        nowSec,
        nightVision,
        placedLabels,
        guideSheetOpen
      );
    } else {
      lastProjectedBodies = [];
    }

    // 10. Small-print constellation names on BOTH the main star/camera map and revealed guide map
    drawConstellationLabels(
      lastProjectedCenters,
      revealedConstellation ? revealedConstellation.id : null,
      nightVision,
      placedLabels,
      guideSheetOpen,
      arMode
    );

    // 11. Guided locator arrow (when user picks a constellation or planet to find)
    if (guidedConstellation) {
      drawGuideArrow(
        guidedConstellation,
        lstDeg,
        latDeg,
        basis,
        cx,
        cy,
        scale,
        nowSec,
        nightVision,
        solarCardRect
      );
    }

    // 12. Center aiming viewfinder reticle
    drawReticle(cx, cy, !!targetMatch, guideSheetOpen, nowSec, nightVision);
  }

  /**
   * Pick a solar system body (Moon or planet) near a screen tap coordinate (x, y).
   */
  function pickSolarSystemAt(x, y, maxPx = 42) {
    let best = null;
    let bestD = maxPx;
    for (const item of lastProjectedBodies) {
      const d = Math.hypot(item.x - x, item.y - y);
      if (d < bestD) {
        bestD = d;
        best = item.body;
      }
    }
    return best;
  }

  /**
   * Pick a constellation near a screen tap coordinate (x, y).
   */
  function pickConstellationAt(x, y, maxPx = 75) {
    let best = null;
    let bestD = maxPx;
    for (const item of lastProjectedCenters) {
      const d = Math.hypot(item.x - x, item.y - y);
      if (d < bestD) {
        bestD = d;
        best = item.constellation;
      }
    }
    return best;
  }

  return {
    init,
    resize,
    render,
    pickSolarSystemAt,
    pickConstellationAt,
  };
})();
