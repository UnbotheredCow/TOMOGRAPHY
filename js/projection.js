/* ========================================
   CT Scan Visualizer — Forward Projection
   Discrete Radon Transform Implementation
   ======================================== */

const Projection = {
  /**
   * Perform a full Radon Transform on a density image
   * @param {Float32Array|Array} density - flattened 2D density grid
   * @param {number} size - width/height of the square image
   * @param {number} numAngles - number of projection angles
   * @param {number} detectorCount - number of detector elements
   * @param {object} options - { noise, limitedAngle, noiseLevel }
   * @param {function} onProgress - callback(fraction, angleIndex)
   * @returns {{ projections, angles }}
   */
  radonTransform(density, size, numAngles, detectorCount, options = {}, onProgress = null) {
    const { noise = false, limitedAngle = 180, noiseLevel = 0.02 } = options;

    const angles = new Float32Array(numAngles);
    const projections = [];

    const maxAngle = (limitedAngle / 180) * Math.PI;
    const centerX = size / 2;
    const centerY = size / 2;
    const radius = size / 2;

    for (let ai = 0; ai < numAngles; ai++) {
      const angle = (ai / numAngles) * maxAngle;
      angles[ai] = angle;

      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      const projection = new Float32Array(detectorCount);

      for (let di = 0; di < detectorCount; di++) {
        // Detector position: offset from center, perpendicular to beam
        const t = ((di / (detectorCount - 1)) - 0.5) * 2 * radius;

        // Ray direction along the beam (along angle direction)
        // Beam travels along (cosA, sinA), detector offset is perpendicular (-sinA, cosA)
        const detX = -sinA * t;
        const detY = cosA * t;

        // Sample along the ray
        let sum = 0;
        const numSamples = size;
        const stepSize = (2 * radius) / numSamples;

        for (let si = 0; si < numSamples; si++) {
          const s = ((si / numSamples) - 0.5) * 2 * radius;

          const px = centerX + detX + cosA * s;
          const py = centerY + detY + sinA * s;

          // Bilinear interpolation
          const ix = Math.floor(px);
          const iy = Math.floor(py);

          if (ix >= 0 && ix < size - 1 && iy >= 0 && iy < size - 1) {
            const fx = px - ix;
            const fy = py - iy;

            const v00 = density[iy * size + ix];
            const v10 = density[iy * size + ix + 1];
            const v01 = density[(iy + 1) * size + ix];
            const v11 = density[(iy + 1) * size + ix + 1];

            const val = v00 * (1 - fx) * (1 - fy) +
                        v10 * fx * (1 - fy) +
                        v01 * (1 - fx) * fy +
                        v11 * fx * fy;

            sum += val * stepSize;
          }
        }

        // Add noise if enabled
        if (noise) {
          sum += Projection.gaussianNoise() * noiseLevel * sum;
        }

        projection[di] = sum;
      }

      projections.push(projection);

      if (onProgress) {
        onProgress((ai + 1) / numAngles, ai);
      }
    }

    return { projections, angles };
  },

  /**
   * Compute a single projection at a given angle (for animation)
   */
  singleProjection(density, size, angle, detectorCount, noise = false, noiseLevel = 0.02) {
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const centerX = size / 2;
    const centerY = size / 2;
    const radius = size / 2;

    const projection = new Float32Array(detectorCount);

    for (let di = 0; di < detectorCount; di++) {
      const t = ((di / (detectorCount - 1)) - 0.5) * 2 * radius;
      const detX = -sinA * t;
      const detY = cosA * t;

      let sum = 0;
      const numSamples = size;
      const stepSize = (2 * radius) / numSamples;

      for (let si = 0; si < numSamples; si++) {
        const s = ((si / numSamples) - 0.5) * 2 * radius;
        const px = centerX + detX + cosA * s;
        const py = centerY + detY + sinA * s;

        const ix = Math.floor(px);
        const iy = Math.floor(py);

        if (ix >= 0 && ix < size - 1 && iy >= 0 && iy < size - 1) {
          const fx = px - ix;
          const fy = py - iy;

          const v00 = density[iy * size + ix];
          const v10 = density[iy * size + ix + 1];
          const v01 = density[(iy + 1) * size + ix];
          const v11 = density[(iy + 1) * size + ix + 1];

          sum += (v00 * (1 - fx) * (1 - fy) +
                  v10 * fx * (1 - fy) +
                  v01 * (1 - fx) * fy +
                  v11 * fx * fy) * stepSize;
        }
      }

      if (noise) {
        sum += Projection.gaussianNoise() * noiseLevel * sum;
      }

      projection[di] = sum;
    }

    return projection;
  },

  /**
   * Get ray endpoints for visualization at a given angle
   */
  getRayEndpoints(angle, detectorCount, size, spacing = 4) {
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const center = size / 2;
    const radius = size / 2;
    const rays = [];

    for (let di = 0; di < detectorCount; di += spacing) {
      const t = ((di / (detectorCount - 1)) - 0.5) * 2 * radius;
      const detX = -sinA * t;
      const detY = cosA * t;

      rays.push({
        x1: center + detX - cosA * radius,
        y1: center + detY - sinA * radius,
        x2: center + detX + cosA * radius,
        y2: center + detY + sinA * radius
      });
    }
    return rays;
  },

  /**
   * Box-Muller Gaussian noise
   */
  gaussianNoise() {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }
};

if (typeof window !== 'undefined') {
  window.Projection = Projection;
}
