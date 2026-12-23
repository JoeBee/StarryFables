/**
 * Starry Fables — Astronomy & Celestial Geometry Engine
 * Pure vanilla JS: Sidereal time, Equatorial <-> Horizontal coordinates,
 * Stereographic sky projection, 3D DeviceOrientation sensor math,
 * and constellation angular targeting.
 */

const Astronomy = (() => {
  const DEG = Math.PI / 180;
  const RAD = 180 / Math.PI;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function normalizeDeg(deg) {
    let d = deg % 360;
    if (d < 0) d += 360;
    return d;
  }

  function shortestAngleDiff(a, b) {
    let diff = ((b - a + 540) % 360) - 180;
    return diff;
  }

  /**
   * Convert JS Date to Julian Date (UT).
   */
  function dateToJulianDate(date) {
    return date.getTime() / 86400000 + 2440587.5;
  }

  /**
   * Greenwich Mean Sidereal Time in degrees [0, 360).
   */
  function gmstDegrees(jd) {
    const d = jd - 2451545.0;
    const T = d / 36525.0;
    const gmst =
      280.46061837 +
      360.98564736629 * d +
      0.000387933 * T * T -
      (T * T * T) / 38710000.0;
    return normalizeDeg(gmst);
  }

  /**
   * Local Sidereal Time in degrees [0, 360).
   */
  function lstDegrees(date, lonDeg) {
    const jd = dateToJulianDate(date);
    return normalizeDeg(gmstDegrees(jd) + lonDeg);
  }

  /**
   * Convert Equatorial (RA in hours, Dec in degrees) to Horizontal (Alt, Az in degrees).
   * Azimuth: 0 = North, 90 = East, 180 = South, 270 = West.
   */
  function raDecToAltAz(raHours, decDeg, lstDeg, latDeg) {
    const raDeg = raHours * 15;
    const haRad = (lstDeg - raDeg) * DEG;
    const decRad = decDeg * DEG;
    const latRad = latDeg * DEG;

    const sinDec = Math.sin(decRad);
    const cosDec = Math.cos(decRad);
    const sinLat = Math.sin(latRad);
    const cosLat = Math.cos(latRad);
    const cosHA = Math.cos(haRad);
    const sinHA = Math.sin(haRad);

    const sinAlt = clamp(sinDec * sinLat + cosDec * cosLat * cosHA, -1, 1);
    const alt = Math.asin(sinAlt) * RAD;

    const y = -sinHA * cosDec;
    const x = sinDec * cosLat - cosDec * sinLat * cosHA;
    const az = normalizeDeg(Math.atan2(y, x) * RAD);

    return { alt, az };
  }

  /**
   * Convert Horizontal (Alt, Az in degrees) to Equatorial (RA in hours, Dec in degrees).
   */
  function altAzToRaDec(altDeg, azDeg, lstDeg, latDeg) {
    const altRad = altDeg * DEG;
    const azRad = azDeg * DEG;
    const latRad = latDeg * DEG;

    const sinAlt = Math.sin(altRad);
    const cosAlt = Math.cos(altRad);
    const sinLat = Math.sin(latRad);
    const cosLat = Math.cos(latRad);
    const cosAz = Math.cos(azRad);
    const sinAz = Math.sin(azRad);

    const sinDec = clamp(sinAlt * sinLat + cosAlt * cosLat * cosAz, -1, 1);
    const dec = Math.asin(sinDec) * RAD;

    const y = -sinAz * cosAlt;
    const x = sinAlt * cosLat - cosAlt * sinLat * cosAz;
    const haDeg = Math.atan2(y, x) * RAD;
    const ra = normalizeDeg(lstDeg - haDeg) / 15;

    return { ra, dec };
  }

  /**
   * Convert Horizontal (Az, Alt in degrees) to 3D unit vector in East-North-Up (ENU).
   */
  function altAzToENU(azDeg, altDeg) {
    const az = azDeg * DEG;
    const alt = altDeg * DEG;
    const cosAlt = Math.cos(alt);
    return {
      e: cosAlt * Math.sin(az),
      n: cosAlt * Math.cos(az),
      u: Math.sin(alt),
    };
  }

  /**
   * Convert 3D ENU unit vector to (az, alt) in degrees.
   */
  function enuToAltAz(v) {
    const len = Math.hypot(v.e, v.n, v.u) || 1;
    const e = v.e / len;
    const n = v.n / len;
    const u = clamp(v.u / len, -1, 1);
    const alt = Math.asin(u) * RAD;
    const az = normalizeDeg(Math.atan2(e, n) * RAD);
    return { az, alt };
  }

  /**
   * Convert RA/Dec directly to a unit celestial vector (for fast angular separation).
   */
  function raDecToVec(raHours, decDeg) {
    const ra = raHours * 15 * DEG;
    const dec = decDeg * DEG;
    const cosDec = Math.cos(dec);
    return {
      x: cosDec * Math.cos(ra),
      y: cosDec * Math.sin(ra),
      z: Math.sin(dec),
    };
  }

  /**
   * Angular separation in degrees between two Equatorial positions.
   */
  function angularSeparationRaDec(ra1Hours, dec1Deg, ra2Hours, dec2Deg) {
    const v1 = raDecToVec(ra1Hours, dec1Deg);
    const v2 = raDecToVec(ra2Hours, dec2Deg);
    const dot = clamp(v1.x * v2.x + v1.y * v2.y + v1.z * v2.z, -1, 1);
    return Math.acos(dot) * RAD;
  }

  /**
   * Angular separation in degrees between two Alt/Az positions.
   */
  function angularSeparationAltAz(az1, alt1, az2, alt2) {
    const v1 = altAzToENU(az1, alt1);
    const v2 = altAzToENU(az2, alt2);
    const dot = clamp(v1.e * v2.e + v1.n * v2.n + v1.u * v2.u, -1, 1);
    return Math.acos(dot) * RAD;
  }

  /**
   * Build an orthonormal camera basis in ENU coordinates for stereographic projection.
   * Analytical R0 avoids gimbal lock at zenith/nadir.
   */
  function buildCameraBasis(viewAzDeg, viewAltDeg, rollDeg = 0) {
    const az = viewAzDeg * DEG;
    const alt = viewAltDeg * DEG;
    const cosAz = Math.cos(az);
    const sinAz = Math.sin(az);
    const cosAlt = Math.cos(alt);
    const sinAlt = Math.sin(alt);

    // Forward look vector
    const F = {
      e: cosAlt * sinAz,
      n: cosAlt * cosAz,
      u: sinAlt,
    };

    // Horizon-level Right vector (F x Up normalized)
    const R0 = {
      e: cosAz,
      n: -sinAz,
      u: 0,
    };

    // Up vector in screen plane (R0 x F)
    const U0 = {
      e: -sinAlt * sinAz,
      n: -sinAlt * cosAz,
      u: cosAlt,
    };

    if (!rollDeg) {
      return { F, R: R0, U: U0 };
    }

    const r = rollDeg * DEG;
    const cr = Math.cos(r);
    const sr = Math.sin(r);

    const R = {
      e: R0.e * cr + U0.e * sr,
      n: R0.n * cr + U0.n * sr,
      u: R0.u * cr + U0.u * sr,
    };
    const U = {
      e: -R0.e * sr + U0.e * cr,
      n: -R0.n * sr + U0.n * cr,
      u: -R0.u * sr + U0.u * cr,
    };
    return { F, R, U };
  }

  /**
   * Project an ENU unit vector onto canvas coordinates using conformal stereographic projection.
   * Returns { x, y, visible, depth } or null if behind the projection hemisphere.
   */
  function projectENU(vec, basis, cx, cy, scale) {
    const dz = vec.e * basis.F.e + vec.n * basis.F.n + vec.u * basis.F.u;
    if (dz <= -0.35) return null; // Behind viewer

    const dx = vec.e * basis.R.e + vec.n * basis.R.n + vec.u * basis.R.u;
    const dy = vec.e * basis.U.e + vec.n * basis.U.n + vec.u * basis.U.u;

    const k = 2 / (1 + dz);
    return {
      x: cx + dx * k * scale,
      y: cy - dy * k * scale,
      dz,
      dx,
      dy,
    };
  }

  /**
   * Compute projection pixel scale for a given vertical/min-axis FOV in degrees.
   */
  function computeProjectionScale(width, height, fovDeg) {
    const halfMin = Math.min(width, height) * 0.5;
    const maxRadius = 2 * Math.tan((fovDeg * DEG) * 0.25);
    return halfMin / maxRadius;
  }

  /**
   * Convert W3C DeviceOrientationEvent (alpha, beta, gamma) into the rear-camera
   * sky look direction in ENU coordinates.
   * Handles both absolute Android/W3C events and iOS webkitCompassHeading.
   */
  function deviceOrientationToENU(alphaDeg, betaDeg, gammaDeg, compassHeadingOverride = null) {
    const a = (alphaDeg || 0) * DEG;
    const b = (betaDeg || 0) * DEG;
    const g = (gammaDeg || 0) * DEG;

    const cA = Math.cos(a);
    const sA = Math.sin(a);
    const cB = Math.cos(b);
    const sB = Math.sin(b);
    const cG = Math.cos(g);
    const sG = Math.sin(g);

    // Rear camera vector (-z_device) transformed by Rz(alpha)*Rx(beta)*Ry(gamma)
    let e = -(cA * sG + sA * sB * cG);
    let n = -(sA * sG - cA * sB * cG);
    const u = -(cB * cG);

    // If iOS provides true/magnetic webkitCompassHeading (clockwise from North),
    // rotate horizontal (e, n) vector so azimuth aligns with compassHeadingOverride.
    if (typeof compassHeadingOverride === 'number' && !Number.isNaN(compassHeadingOverride)) {
      const horizLen = Math.hypot(e, n);
      if (horizLen > 0.08) {
        const headingRad = compassHeadingOverride * DEG;
        e = horizLen * Math.sin(headingRad);
        n = horizLen * Math.cos(headingRad);
      }
    }

    return { e, n, u };
  }

  /**
   * Human-readable 8-point cardinal direction from Azimuth degrees.
   */
  function azimuthToCardinal(azDeg) {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const idx = Math.round(normalizeDeg(azDeg) / 45) % 8;
    return dirs[idx];
  }

  function azimuthToFullDirection(azDeg) {
    const dirs = [
      'North',
      'Northeast',
      'East',
      'Southeast',
      'South',
      'Southwest',
      'West',
      'Northwest',
    ];
    const idx = Math.round(normalizeDeg(azDeg) / 45) % 8;
    return dirs[idx];
  }

  /**
   * Describe sky elevation in kid-friendly plain language.
   */
  function describePosition(altDeg, azDeg) {
    const dir = azimuthToFullDirection(azDeg);
    if (altDeg < -5) return `Below horizon (${dir})`;
    if (altDeg < 8) return `Near the ${dir} horizon`;
    if (altDeg < 35) return `Low in the ${dir}`;
    if (altDeg < 65) return `Mid-sky to the ${dir}`;
    if (altDeg < 82) return `High in the ${dir}`;
    return 'Almost straight overhead!';
  }

  /**
   * Find the constellation closest to the given celestial direction (viewRa, viewDec).
   * Checks both the constellation center AND its member stars so large constellations
   * (Ursa Major, Draco, Orion, Scorpius) are accurately recognized when aiming at any part.
   */
  function findTargetConstellation(constellations, viewRaHours, viewDecDeg, maxAngleDeg = 22) {
    let best = null;
    let bestScore = Infinity;

    for (const c of constellations) {
      const centerDist = angularSeparationRaDec(viewRaHours, viewDecDeg, c.center.ra, c.center.dec);
      let minStarDist = centerDist;

      for (const s of c.stars) {
        const d = angularSeparationRaDec(viewRaHours, viewDecDeg, s.ra, s.dec);
        if (d < minStarDist) minStarDist = d;
      }

      // Weighted score favors constellations whose stars or center are right in the reticle,
      // normalized slightly by constellation radius so compact ones (Lyra, Crux, Corona Borealis)
      // aren't overshadowed by huge neighbors.
      const effectiveRadius = c.radius || 12;
      const inBoundsBonus = centerDist <= effectiveRadius ? 0.72 : 1.0;
      const score = (minStarDist * 0.65 + centerDist * 0.35) * inBoundsBonus;

      if (minStarDist <= maxAngleDeg && score < bestScore) {
        bestScore = score;
        best = {
          constellation: c,
          angleDeg: Math.min(minStarDist, centerDist),
          centerDist,
        };
      }
    }

    return best;
  }

  /**
   * Generate points along the Galactic Equator (Milky Way) in Equatorial RA/Dec
   * for subtle background rendering.
   * North Galactic Pole (J2000): RA = 192.8595°, Dec = +27.1284°, l_NCP = 122.932°
   */
  function generateMilkyWayPoints(numSamples = 96) {
    const raG = 192.8595 * DEG;
    const decG = 27.1284 * DEG;
    const lNCP = 122.932 * DEG;
    const pts = [];

    for (let i = 0; i < numSamples; i++) {
      const l = (i / numSamples) * 2 * Math.PI;
      const b = 0; // Galactic equator
      const sinDec =
        Math.sin(b) * Math.sin(decG) +
        Math.cos(b) * Math.cos(decG) * Math.cos(lNCP - l);
      const dec = Math.asin(clamp(sinDec, -1, 1)) * RAD;
      const y = Math.cos(b) * Math.sin(lNCP - l);
      const x =
        Math.sin(b) * Math.cos(decG) -
        Math.cos(b) * Math.sin(decG) * Math.cos(lNCP - l);
      const raDeg = normalizeDeg((raG + Math.atan2(y, x)) * RAD);
      // Brighter near Galactic Center (l ~ 0 / 360 in Sagittarius/Scorpius)
      const distToCore = Math.min(
        Math.abs(l * RAD),
        Math.abs(360 - l * RAD)
      );
      const intensity = 0.35 + 0.65 * Math.exp(-(distToCore * distToCore) / (65 * 65));
      pts.push({ ra: raDeg / 15, dec, intensity });
    }
    return pts;
  }

  /* ------------------------------------------------------------------------
     Real-Time Solar System Ephemeris (Moon & 7 Major Planets)
     NASA/JPL Standish Keplerian Elements (1800–2050 AD) for planets,
     Jean Meeus Ch. 47 lunar theory + topocentric parallax for the Moon.
     100% offline vanilla JS.
     ------------------------------------------------------------------------ */
  const PLANET_ELEMENTS = {
    mercury: {
      name: 'Mercury',
      a: [0.38709927, 0.00000037],
      e: [0.20563593, 0.00001906],
      I: [7.00497902, -0.00594749],
      L: [252.2503235, 149472.67411175],
      wBar: [77.45779628, 0.16047689],
      O: [48.33076593, -0.12534081],
      H: -0.42,
      magSlope: [0.038, -0.000273, 0.000002],
    },
    venus: {
      name: 'Venus',
      a: [0.72333566, 0.0000039],
      e: [0.00677672, -0.00004107],
      I: [3.39467605, -0.0007889],
      L: [181.9790995, 58517.81538729],
      wBar: [131.60246718, 0.00268329],
      O: [76.67984255, -0.27769418],
      H: -4.4,
      magSlope: [0.0009, 0.000239, -0.00000065],
    },
    earth: {
      name: 'Earth',
      a: [1.00000261, 0.00000562],
      e: [0.01671123, -0.00004392],
      I: [-0.00001531, -0.01294668],
      L: [100.46457166, 35999.37244981],
      wBar: [102.93768193, 0.32327364],
      O: [0.0, 0.0],
    },
    mars: {
      name: 'Mars',
      a: [1.52371034, 0.00001847],
      e: [0.0933941, 0.00007882],
      I: [1.84969142, -0.00813131],
      L: [-4.55343205, 19140.30268499],
      wBar: [-23.94362959, 0.44441088],
      O: [49.55953891, -0.29257343],
      H: -1.52,
      magSlope: [0.016, 0, 0],
    },
    jupiter: {
      name: 'Jupiter',
      a: [5.202887, -0.00011607],
      e: [0.04838624, -0.00013253],
      I: [1.30439695, -0.00183714],
      L: [34.39644051, 3034.74612775],
      wBar: [14.72847983, 0.21252668],
      O: [100.47390909, 0.20469106],
      H: -9.4,
      magSlope: [0.005, 0, 0],
    },
    saturn: {
      name: 'Saturn',
      a: [9.53667594, -0.0012506],
      e: [0.05386179, -0.00050991],
      I: [2.48599187, 0.00193609],
      L: [49.95424423, 1222.49362201],
      wBar: [92.59887831, -0.41897216],
      O: [113.66242448, -0.28867794],
      H: -8.88,
      magSlope: [0.044, 0, 0],
    },
    uranus: {
      name: 'Uranus',
      a: [19.18916464, -0.00196176],
      e: [0.04725744, -0.00004397],
      I: [0.77263783, -0.00242939],
      L: [313.23810451, 428.48202785],
      wBar: [170.9542763, 0.40805281],
      O: [74.01692503, 0.04240589],
      H: -7.19,
      magSlope: [0.002, 0, 0],
    },
    neptune: {
      name: 'Neptune',
      a: [30.06992276, 0.00026291],
      e: [0.00859048, 0.00005105],
      I: [1.77004347, 0.00035372],
      L: [-55.12002969, 218.45945325],
      wBar: [44.96476227, -0.32241464],
      O: [131.78422574, -0.00508664],
      H: -6.87,
      magSlope: [0, 0, 0],
    },
  };

  function meanObliquityRad(T) {
    return (23.4392911 - 0.013004167 * T) * DEG;
  }

  function heliocentricEclipticXYZ(el, T) {
    const a = el.a[0] + el.a[1] * T;
    const e = el.e[0] + el.e[1] * T;
    const I = (el.I[0] + el.I[1] * T) * DEG;
    const L = el.L[0] + el.L[1] * T;
    const wBar = el.wBar[0] + el.wBar[1] * T;
    const O = (el.O[0] + el.O[1] * T) * DEG;

    const w = (wBar - (el.O[0] + el.O[1] * T)) * DEG;
    let M = normalizeDeg(L - wBar);
    if (M > 180) M -= 360;
    const Mrad = M * DEG;

    // Solve Kepler's equation E - e*sin(E) = M via Newton-Raphson
    let E = Mrad + e * Math.sin(Mrad);
    for (let iter = 0; iter < 7; iter++) {
      const dE = (E - e * Math.sin(E) - Mrad) / (1 - e * Math.cos(E));
      E -= dE;
      if (Math.abs(dE) < 1e-10) break;
    }

    const xp = a * (Math.cos(E) - e);
    const yp = a * Math.sqrt(Math.max(0, 1 - e * e)) * Math.sin(E);

    const cosO = Math.cos(O);
    const sinO = Math.sin(O);
    const cosW = Math.cos(w);
    const sinW = Math.sin(w);
    const cosI = Math.cos(I);
    const sinI = Math.sin(I);

    const x =
      (cosW * cosO - sinW * sinO * cosI) * xp +
      (-sinW * cosO - cosW * sinO * cosI) * yp;
    const y =
      (cosW * sinO + sinW * cosO * cosI) * xp +
      (-sinW * sinO + cosW * cosO * cosI) * yp;
    const z = sinW * sinI * xp + cosW * sinI * yp;

    return { x, y, z, r: Math.hypot(x, y, z) };
  }

  function eclipticXYZToRaDec(xe, ye, ze, epsRad) {
    const cosE = Math.cos(epsRad);
    const sinE = Math.sin(epsRad);
    const xEq = xe;
    const yEq = ye * cosE - ze * sinE;
    const zEq = ye * sinE + ze * cosE;
    const dist = Math.hypot(xEq, yEq, zEq) || 1;
    const ra = normalizeDeg(Math.atan2(yEq, xEq) * RAD) / 15;
    const dec = Math.asin(clamp(zEq / dist, -1, 1)) * RAD;
    return { ra, dec, dist, xEq, yEq, zEq };
  }

  function moonPhaseName(phaseFraction) {
    if (phaseFraction < 0.03 || phaseFraction >= 0.97) return 'New Moon';
    if (phaseFraction < 0.22) return 'Waxing Crescent';
    if (phaseFraction < 0.28) return 'First Quarter';
    if (phaseFraction < 0.47) return 'Waxing Gibbous';
    if (phaseFraction < 0.53) return 'Full Moon';
    if (phaseFraction < 0.72) return 'Waning Gibbous';
    if (phaseFraction < 0.78) return 'Last Quarter';
    return 'Waning Crescent';
  }

  /**
   * Compute geocentric/topocentric Moon position, phase, illumination, and orientation.
   */
  function computeMoon(jd, T, lstDeg, latDeg, sunRaHours, sunDecDeg) {
    const eps = meanObliquityRad(T);
    const T2 = T * T;

    const Lp = normalizeDeg(218.3164477 + 481267.88123421 * T - 0.0015786 * T2);
    const D = normalizeDeg(297.8501921 + 445267.1114034 * T - 0.0018819 * T2) * DEG;
    const M = normalizeDeg(357.5291092 + 35999.0502909 * T - 0.0001536 * T2) * DEG;
    const Mp = normalizeDeg(134.9633964 + 477198.8675055 * T + 0.0087414 * T2) * DEG;
    const F = normalizeDeg(93.272095 + 483202.0175233 * T - 0.0036539 * T2) * DEG;

    const dLon =
      6.288774 * Math.sin(Mp) +
      1.274027 * Math.sin(2 * D - Mp) +
      0.658314 * Math.sin(2 * D) +
      0.213618 * Math.sin(2 * Mp) -
      0.185116 * Math.sin(M) -
      0.114332 * Math.sin(2 * F) +
      0.058793 * Math.sin(2 * D - 2 * Mp) +
      0.057066 * Math.sin(2 * D - M - Mp) +
      0.053322 * Math.sin(2 * D + Mp) +
      0.045758 * Math.sin(2 * D - M) -
      0.040923 * Math.sin(M - Mp) -
      0.03472 * Math.sin(D) -
      0.030383 * Math.sin(M + Mp) +
      0.015327 * Math.sin(2 * D - 2 * F) -
      0.012528 * Math.sin(Mp + 2 * F) +
      0.01098 * Math.sin(Mp - 2 * F);

    const latMoon =
      5.128122 * Math.sin(F) +
      0.280602 * Math.sin(Mp + F) +
      0.277693 * Math.sin(Mp - F) +
      0.173237 * Math.sin(2 * D - F) +
      0.055413 * Math.sin(2 * D - Mp + F) +
      0.046271 * Math.sin(2 * D - Mp - F) +
      0.032573 * Math.sin(2 * D + F) +
      0.017198 * Math.sin(2 * Mp + F);

    const distKm =
      385000.56 -
      20905.355 * Math.cos(Mp) -
      3699.111 * Math.cos(2 * D - Mp) -
      2955.968 * Math.cos(2 * D) -
      569.925 * Math.cos(2 * Mp);

    const lonRad = normalizeDeg(Lp + dLon) * DEG;
    const latRad = latMoon * DEG;
    const distER = distKm / 6378.137;

    const xe = distER * Math.cos(latRad) * Math.cos(lonRad);
    const ye = distER * Math.cos(latRad) * Math.sin(lonRad);
    const ze = distER * Math.sin(latRad);

    const geo = eclipticXYZToRaDec(xe, ye, ze, eps);

    // Topocentric parallax correction (~up to 1° shift for observer on Earth's surface)
    const obsLat = latDeg * DEG;
    const obsLst = lstDeg * DEG;
    const tx = geo.xEq - Math.cos(obsLat) * Math.cos(obsLst);
    const ty = geo.yEq - Math.cos(obsLat) * Math.sin(obsLst);
    const tz = geo.zEq - Math.sin(obsLat);
    const tDist = Math.hypot(tx, ty, tz) || 1;
    const ra = normalizeDeg(Math.atan2(ty, tx) * RAD) / 15;
    const dec = Math.asin(clamp(tz / tDist, -1, 1)) * RAD;

    const aa = raDecToAltAz(ra, dec, lstDeg, latDeg);

    // Exact illumination & phase fraction relative to Sun
    const elongationDeg = angularSeparationRaDec(ra, dec, sunRaHours, sunDecDeg);
    const illumination = 0.5 * (1 - Math.cos(elongationDeg * DEG));
    // Waxing when Moon ecliptic longitude is ahead of Sun by 0..180°
    const synodicAngle = normalizeDeg(D * RAD + dLon);
    const phaseFraction = synodicAngle / 360;
    const waxing = phaseFraction < 0.5;
    const phaseName = moonPhaseName(phaseFraction);

    // Apparent visual magnitude of the Moon (~ -12.7 at full, ~ -9.5 at quarter)
    const phaseAngleDeg = 180 - elongationDeg;
    const mag = -12.73 + 0.026 * phaseAngleDeg + 4e-9 * Math.pow(phaseAngleDeg, 4);

    return {
      id: 'moon',
      name: 'Moon',
      type: 'moon',
      ra,
      dec,
      alt: aa.alt,
      az: aa.az,
      distKm: Math.round(distKm),
      distAU: distKm / 149597870.7,
      mag,
      elongationDeg,
      illumination,
      illuminationPct: Math.round(illumination * 100),
      phaseFraction,
      waxing,
      phaseName,
    };
  }

  /**
   * Compute live positions of the Moon and all 7 other major planets (Mercury..Neptune)
   * plus the Sun's reference position (used to orient the Moon's illuminated crescent).
   */
  function computeSolarSystem(date, lstDeg, latDeg) {
    const jd = dateToJulianDate(date);
    const T = (jd - 2451545.0) / 36525.0;
    const eps = meanObliquityRad(T);

    const earth = heliocentricEclipticXYZ(PLANET_ELEMENTS.earth, T);
    // Geocentric Sun is -Earth
    const sunEq = eclipticXYZToRaDec(-earth.x, -earth.y, -earth.z, eps);
    const sunAA = raDecToAltAz(sunEq.ra, sunEq.dec, lstDeg, latDeg);
    const sun = {
      id: 'sun',
      name: 'Sun',
      type: 'sun',
      ra: sunEq.ra,
      dec: sunEq.dec,
      alt: sunAA.alt,
      az: sunAA.az,
      distAU: earth.r,
      mag: -26.74,
    };

    const moon = computeMoon(jd, T, lstDeg, latDeg, sun.ra, sun.dec);
    const bodies = [sun, moon];

    const planetKeys = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
    for (const key of planetKeys) {
      const el = PLANET_ELEMENTS[key];
      const helio = heliocentricEclipticXYZ(el, T);
      const gx = helio.x - earth.x;
      const gy = helio.y - earth.y;
      const gz = helio.z - earth.z;
      const eq = eclipticXYZToRaDec(gx, gy, gz, eps);
      const aa = raDecToAltAz(eq.ra, eq.dec, lstDeg, latDeg);

      const distAU = eq.dist;
      const r = helio.r;
      const R = earth.r;
      const cosPhase = clamp((r * r + distAU * distAU - R * R) / (2 * r * distAU), -1, 1);
      const phaseAngleDeg = Math.acos(cosPhase) * RAD;
      const elongationDeg = angularSeparationRaDec(eq.ra, eq.dec, sun.ra, sun.dec);

      const [c1, c2, c3] = el.magSlope;
      const mag =
        el.H +
        5 * Math.log10(Math.max(0.01, r * distAU)) +
        c1 * phaseAngleDeg +
        c2 * phaseAngleDeg * phaseAngleDeg +
        c3 * phaseAngleDeg * phaseAngleDeg * phaseAngleDeg;

      bodies.push({
        id: key,
        name: el.name,
        type: 'planet',
        ra: eq.ra,
        dec: eq.dec,
        alt: aa.alt,
        az: aa.az,
        distAU,
        helioDistAU: r,
        mag,
        elongationDeg,
        phaseAngleDeg,
      });
    }

    return { sun, moon, bodies };
  }

  /**
   * Compute fast altitude of a single solar system body at a given Date, lat, lon.
   */
  function getBodyAltitudeAt(bodyId, date, latDeg, lonDeg) {
    const jd = dateToJulianDate(date);
    const T = (jd - 2451545.0) / 36525.0;
    const eps = meanObliquityRad(T);
    const lst = normalizeDeg(gmstDegrees(jd) + lonDeg);

    if (bodyId === 'moon') {
      const earth = heliocentricEclipticXYZ(PLANET_ELEMENTS.earth, T);
      const sunEq = eclipticXYZToRaDec(-earth.x, -earth.y, -earth.z, eps);
      return computeMoon(jd, T, lst, latDeg, sunEq.ra, sunEq.dec).alt;
    }

    const earth = heliocentricEclipticXYZ(PLANET_ELEMENTS.earth, T);
    if (bodyId === 'sun') {
      const sunEq = eclipticXYZToRaDec(-earth.x, -earth.y, -earth.z, eps);
      return raDecToAltAz(sunEq.ra, sunEq.dec, lst, latDeg).alt;
    }

    const el = PLANET_ELEMENTS[bodyId];
    if (!el) return -90;
    const helio = heliocentricEclipticXYZ(el, T);
    const eq = eclipticXYZToRaDec(helio.x - earth.x, helio.y - earth.y, helio.z - earth.z, eps);
    return raDecToAltAz(eq.ra, eq.dec, lst, latDeg).alt;
  }

  /**
   * Compute local rise and set times for a solar system body on the observer's local calendar day.
   * Scans the 24-hour day in 30-minute increments and refines crossings via binary search (~7s accuracy).
   * Returns { rise: Date|null, set: Date|null, alwaysUp: boolean, alwaysDown: boolean }.
   */
  function computeRiseSet(bodyId, date, latDeg, lonDeg) {
    // Horizon altitude threshold accounting for atmospheric refraction (& solar/lunar semi-diameter)
    const h0 = bodyId === 'sun' || bodyId === 'moon' ? -0.833 : -0.5667;

    const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
    const startMs = startOfDay.getTime();
    const stepMs = 30 * 60 * 1000; // 30 minutes
    const steps = 48;

    let prevMs = startMs;
    let prevAlt = getBodyAltitudeAt(bodyId, new Date(prevMs), latDeg, lonDeg);
    let minAlt = prevAlt;
    let maxAlt = prevAlt;
    let rise = null;
    let set = null;

    function refineCrossing(t1, a1, t2, rising) {
      let lo = t1;
      let hi = t2;
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) * 0.5;
        const aMid = getBodyAltitudeAt(bodyId, new Date(mid), latDeg, lonDeg);
        if ((rising && aMid < h0) || (!rising && aMid >= h0)) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      return new Date((lo + hi) * 0.5);
    }

    for (let i = 1; i <= steps; i++) {
      const curMs = startMs + i * stepMs;
      const curAlt = getBodyAltitudeAt(bodyId, new Date(curMs), latDeg, lonDeg);
      if (curAlt < minAlt) minAlt = curAlt;
      if (curAlt > maxAlt) maxAlt = curAlt;

      if (!rise && prevAlt < h0 && curAlt >= h0) {
        rise = refineCrossing(prevMs, prevAlt, curMs, true);
      }
      if (!set && prevAlt >= h0 && curAlt < h0) {
        set = refineCrossing(prevMs, prevAlt, curMs, false);
      }

      prevMs = curMs;
      prevAlt = curAlt;
    }

    return {
      rise,
      set,
      alwaysUp: !rise && !set && minAlt >= h0,
      alwaysDown: !rise && !set && maxAlt < h0,
    };
  }

  /**
   * Find the next time a solar system body rises above 0° altitude after `fromDate`.
   * Scans forward up to 48 hours in 30-minute increments and refines the crossing via binary search.
   * Returns a Date, or null if the body does not rise within the next 48 hours.
   */
  function computeNextRise(bodyId, fromDate, latDeg, lonDeg) {
    const startMs = fromDate.getTime();
    const stepMs = 30 * 60 * 1000; // 30 minutes
    const steps = 96; // 48 hours

    let prevMs = startMs;
    let prevAlt = getBodyAltitudeAt(bodyId, new Date(prevMs), latDeg, lonDeg);

    for (let i = 1; i <= steps; i++) {
      const curMs = startMs + i * stepMs;
      const curAlt = getBodyAltitudeAt(bodyId, new Date(curMs), latDeg, lonDeg);

      if (prevAlt <= 0 && curAlt > 0) {
        let lo = prevMs;
        let hi = curMs;
        for (let j = 0; j < 8; j++) {
          const mid = (lo + hi) * 0.5;
          const aMid = getBodyAltitudeAt(bodyId, new Date(mid), latDeg, lonDeg);
          if (aMid <= 0) {
            lo = mid;
          } else {
            hi = mid;
          }
        }
        return new Date((lo + hi) * 0.5);
      }

      prevMs = curMs;
      prevAlt = curAlt;
    }

    return null;
  }

  return {
    DEG,
    RAD,
    clamp,
    normalizeDeg,
    shortestAngleDiff,
    dateToJulianDate,
    gmstDegrees,
    lstDegrees,
    raDecToAltAz,
    altAzToRaDec,
    altAzToENU,
    enuToAltAz,
    raDecToVec,
    angularSeparationRaDec,
    angularSeparationAltAz,
    buildCameraBasis,
    projectENU,
    computeProjectionScale,
    deviceOrientationToENU,
    azimuthToCardinal,
    azimuthToFullDirection,
    describePosition,
    findTargetConstellation,
    generateMilkyWayPoints,
    computeSolarSystem,
    computeRiseSet,
    computeNextRise,
  };
})();
