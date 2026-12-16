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
  };
})();
