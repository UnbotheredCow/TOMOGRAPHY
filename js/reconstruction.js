/* ========================================
   CT Scan Visualizer — Reconstruction
   Backprojection & Filtered Backprojection
   ======================================== */

const Reconstruction = {
  /**
   * Simple Backprojection
   * @param {Array} projections - 2D array [angleIndex][detectorIndex]
   * @param {Float32Array} angles - array of projection angles
   * @param {number} outputSize - size of reconstructed image
   * @param {function} onProgress - callback(fraction)
   * @returns {Float32Array} - reconstructed image (flattened)
   */
  backproject(projections, angles, outputSize, onProgress = null) {
    const numAngles = projections.length;
    const detectorCount = projections[0].length;
    const image = new Float32Array(outputSize * outputSize);

    const center = outputSize / 2;
    const radius = outputSize / 2;

    for (let ai = 0; ai < numAngles; ai++) {
      const angle = angles[ai];
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const proj = projections[ai];

      for (let y = 0; y < outputSize; y++) {
        for (let x = 0; x < outputSize; x++) {
          // Map pixel to projection coordinate
          const dx = x - center;
          const dy = y - center;

          // Distance from center check (circular FOV)
          if (dx * dx + dy * dy > radius * radius) continue;

          // Project point onto detector
          const t = -dx * sinA + dy * cosA;

          // Convert to detector index
          const di = ((t / radius + 1) / 2) * (detectorCount - 1);

          // Linear interpolation on detector
          const di0 = Math.floor(di);
          const di1 = di0 + 1;
          const frac = di - di0;

          if (di0 >= 0 && di1 < detectorCount) {
            image[y * outputSize + x] += proj[di0] * (1 - frac) + proj[di1] * frac;
          }
        }
      }

      if (onProgress) {
        onProgress((ai + 1) / numAngles);
      }
    }

    return image;
  },

  /**
   * Filtered Backprojection (FBP)
   * Apply Ram-Lak filter in frequency domain, then backproject
   */
  filteredBackproject(projections, angles, outputSize, onProgress = null) {
    const numAngles = projections.length;
    const detectorCount = projections[0].length;

    // Find next power of 2 for FFT
    const fftSize = Reconstruction.nextPow2(detectorCount * 2);

    // Filter each projection
    const filteredProjections = [];

    for (let ai = 0; ai < numAngles; ai++) {
      const filtered = Reconstruction.applyRamLakFilter(projections[ai], fftSize);
      filteredProjections.push(filtered);
    }

    // Backproject the filtered projections
    return Reconstruction.backproject(filteredProjections, angles, outputSize, onProgress);
  },

  /**
   * Apply Ram-Lak (ramp) filter to a single projection
   */
  applyRamLakFilter(projection, fftSize) {
    const n = projection.length;

    // Zero-pad the projection
    const realPart = new Float64Array(fftSize);
    const imagPart = new Float64Array(fftSize);

    for (let i = 0; i < n; i++) {
      realPart[i] = projection[i];
    }

    // Forward FFT
    Reconstruction.fft(realPart, imagPart, false);

    // Apply Ram-Lak filter (ramp in frequency domain)
    const halfSize = fftSize / 2;
    for (let i = 0; i < fftSize; i++) {
      let freq;
      if (i <= halfSize) {
        freq = i / halfSize;
      } else {
        freq = (fftSize - i) / halfSize;
      }

      // Ram-Lak: |frequency|
      realPart[i] *= freq;
      imagPart[i] *= freq;
    }

    // Inverse FFT
    Reconstruction.fft(realPart, imagPart, true);

    // Extract the filtered projection
    const result = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      result[i] = realPart[i];
    }

    return result;
  },

  /**
   * Cooley-Tukey FFT (in-place)
   * @param {Float64Array} real
   * @param {Float64Array} imag
   * @param {boolean} inverse
   */
  fft(real, imag, inverse) {
    const n = real.length;
    if (n <= 1) return;

    // Bit-reversal permutation
    let j = 0;
    for (let i = 0; i < n; i++) {
      if (j > i) {
        [real[i], real[j]] = [real[j], real[i]];
        [imag[i], imag[j]] = [imag[j], imag[i]];
      }
      let m = n >> 1;
      while (m >= 1 && j >= m) {
        j -= m;
        m >>= 1;
      }
      j += m;
    }

    // Butterfly operations
    for (let size = 2; size <= n; size *= 2) {
      const halfSize = size / 2;
      const angle = (inverse ? 2 : -2) * Math.PI / size;

      const wReal = Math.cos(angle);
      const wImag = Math.sin(angle);

      for (let i = 0; i < n; i += size) {
        let curReal = 1;
        let curImag = 0;

        for (let k = 0; k < halfSize; k++) {
          const evenIdx = i + k;
          const oddIdx = i + k + halfSize;

          const tReal = curReal * real[oddIdx] - curImag * imag[oddIdx];
          const tImag = curReal * imag[oddIdx] + curImag * real[oddIdx];

          real[oddIdx] = real[evenIdx] - tReal;
          imag[oddIdx] = imag[evenIdx] - tImag;

          real[evenIdx] += tReal;
          imag[evenIdx] += tImag;

          const newCurReal = curReal * wReal - curImag * wImag;
          const newCurImag = curReal * wImag + curImag * wReal;
          curReal = newCurReal;
          curImag = newCurImag;
        }
      }
    }

    if (inverse) {
      for (let i = 0; i < n; i++) {
        real[i] /= n;
        imag[i] /= n;
      }
    }
  },

  /**
   * Next power of 2
   */
  nextPow2(n) {
    let p = 1;
    while (p < n) p *= 2;
    return p;
  },

  /**
   * Normalize a reconstructed image to [0, 1]
   */
  normalize(image) {
    let min = Infinity, max = -Infinity;
    for (let i = 0; i < image.length; i++) {
      if (image[i] < min) min = image[i];
      if (image[i] > max) max = image[i];
    }
    const range = max - min || 1;
    const result = new Float32Array(image.length);
    for (let i = 0; i < image.length; i++) {
      result[i] = (image[i] - min) / range;
    }
    return result;
  },

  /**
   * Render a reconstructed image onto a canvas
   */
  renderToCanvas(canvas, image, size, colormap = 'grayscale') {
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const imageData = ctx.createImageData(size, size);
    const normalized = Reconstruction.normalize(image);

    for (let i = 0; i < size * size; i++) {
      const v = normalized[i];
      const idx = i * 4;

      if (colormap === 'heatmap') {
        const [r, g, b] = UI.heatmapColor(v);
        imageData.data[idx] = r;
        imageData.data[idx + 1] = g;
        imageData.data[idx + 2] = b;
      } else {
        const c = Math.round(v * 255);
        imageData.data[idx] = c;
        imageData.data[idx + 1] = c;
        imageData.data[idx + 2] = c;
      }
      imageData.data[idx + 3] = 255;
    }

    ctx.putImageData(imageData, 0, 0);
  }
};

if (typeof window !== 'undefined') {
  window.Reconstruction = Reconstruction;
}
