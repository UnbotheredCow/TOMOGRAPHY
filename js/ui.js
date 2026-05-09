/* ========================================
   CT Scan Visualizer — UI Utilities
   Shared UI components and helpers
   ======================================== */

const UI = {
  /**
   * Initialize the navigation bar for the current page
   */
  initNavbar(activePage) {
    const pages = [
      { id: 'editor', label: 'Editor', href: 'index.html', icon: '✏️' },
      { id: 'sinogram', label: 'Sinogram', href: 'sinogram.html', icon: '📊' },
      { id: 'reconstruction', label: 'Reconstruction', href: 'reconstruction.html', icon: '🔁' }
    ];

    const navbar = document.getElementById('navbar');
    if (!navbar) return;

    navbar.innerHTML = `
      <div class="navbar-inner">
        <a href="index.html" class="navbar-brand">
          <div class="brand-icon">🔬</div>
          <span>CT Scan Visualizer</span>
        </a>
        <nav class="navbar-links" role="navigation">
          ${pages.map(p => `
            <a href="${p.href}" class="${p.id === activePage ? 'active' : ''}"
               aria-current="${p.id === activePage ? 'page' : 'false'}">
              ${p.label}
            </a>
          `).join('')}
        </nav>
      </div>
    `;
  },

  /**
   * Bind a range slider to update its display value
   */
  bindSlider(sliderId, displayId, formatFn) {
    const slider = document.getElementById(sliderId);
    const display = document.getElementById(displayId);
    if (!slider || !display) return;

    const update = () => {
      const val = parseFloat(slider.value);
      display.textContent = formatFn ? formatFn(val) : val;
    };
    slider.addEventListener('input', update);
    update();
    return slider;
  },

  /**
   * Show/hide a loading overlay
   */
  setLoading(overlayId, visible, text) {
    const overlay = document.getElementById(overlayId);
    if (!overlay) return;
    if (visible) {
      overlay.classList.add('visible');
      const textEl = overlay.querySelector('.loading-text');
      if (textEl && text) textEl.textContent = text;
    } else {
      overlay.classList.remove('visible');
    }
  },

  /**
   * Update a progress bar
   */
  setProgress(barId, fraction) {
    const fill = document.querySelector(`#${barId} .fill`);
    if (fill) {
      fill.style.width = `${Math.min(100, Math.max(0, fraction * 100))}%`;
    }
  },

  /**
   * Update a status badge
   */
  setStatus(badgeId, state, text) {
    const badge = document.getElementById(badgeId);
    if (!badge) return;
    badge.className = `status-badge ${state}`;
    badge.innerHTML = `<span class="dot"></span> ${text || state}`;
  },

  /**
   * Debounce a function
   */
  debounce(fn, delay = 150) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  },

  /**
   * Animate page entrance
   */
  animatePageEnter() {
    document.querySelector('.main-content')?.classList.add('page-enter');
  },

  /**
   * Draw an image from data URL onto a canvas
   */
  drawImageFromUrl(canvas, url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        resolve();
      };
      img.onerror = reject;
      img.src = url;
    });
  },

  /**
   * Render a sinogram to a canvas
   * @param {HTMLCanvasElement} canvas
   * @param {Array} projections - 2D array [angleIndex][detectorIndex]
   * @param {string} colormap - 'grayscale' | 'heatmap'
   * @param {number} contrast
   * @param {number} brightness
   */
  renderSinogram(canvas, projections, colormap = 'grayscale', contrast = 1, brightness = 0) {
    if (!projections || projections.length === 0) return;

    const numAngles = projections.length;
    const numDetectors = projections[0].length;

    canvas.width = numDetectors;
    canvas.height = numAngles;

    const ctx = canvas.getContext('2d');
    const imageData = ctx.createImageData(numDetectors, numAngles);

    // Find min/max for normalization
    let min = Infinity, max = -Infinity;
    for (let a = 0; a < numAngles; a++) {
      for (let d = 0; d < numDetectors; d++) {
        const v = projections[a][d];
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }

    const range = max - min || 1;

    for (let a = 0; a < numAngles; a++) {
      for (let d = 0; d < numDetectors; d++) {
        let v = (projections[a][d] - min) / range;
        v = Math.max(0, Math.min(1, (v - 0.5) * contrast + 0.5 + brightness));

        const idx = (a * numDetectors + d) * 4;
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
    }

    ctx.putImageData(imageData, 0, 0);
  },

  /**
   * Heatmap colormap (Inferno-like)
   */
  heatmapColor(t) {
    t = Math.max(0, Math.min(1, t));
    let r, g, b;
    if (t < 0.25) {
      const s = t / 0.25;
      r = Math.round(10 + s * 90);
      g = Math.round(2 + s * 10);
      b = Math.round(30 + s * 120);
    } else if (t < 0.5) {
      const s = (t - 0.25) / 0.25;
      r = Math.round(100 + s * 130);
      g = Math.round(12 + s * 30);
      b = Math.round(150 - s * 60);
    } else if (t < 0.75) {
      const s = (t - 0.5) / 0.25;
      r = Math.round(230 + s * 25);
      g = Math.round(42 + s * 120);
      b = Math.round(90 - s * 70);
    } else {
      const s = (t - 0.75) / 0.25;
      r = 255;
      g = Math.round(162 + s * 80);
      b = Math.round(20 + s * 60);
    }
    return [r, g, b];
  }
};

if (typeof window !== 'undefined') {
  window.UI = UI;
}
