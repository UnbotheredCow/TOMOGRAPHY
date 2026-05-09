/* ========================================
   CT Scan Visualizer — Storage Module
   Persists scan data via localStorage
   ======================================== */

const STORAGE_KEY = 'ct_scan_data';

const Storage = {
  /**
   * Save the full CT data object
   */
  save(data) {
    try {
      const json = JSON.stringify(data);
      localStorage.setItem(STORAGE_KEY, json);
      return true;
    } catch (e) {
      console.warn('Storage save failed:', e);
      return false;
    }
  },

  /**
   * Load CT data from storage
   */
  load() {
    try {
      const json = localStorage.getItem(STORAGE_KEY);
      if (!json) return null;
      return JSON.parse(json);
    } catch (e) {
      console.warn('Storage load failed:', e);
      return null;
    }
  },

  /**
   * Save just the object image (as base64 data URL)
   */
  saveObjectImage(canvas) {
    const data = this.load() || this.getDefault();
    data.objectImage = canvas.toDataURL('image/png');
    // Also store raw pixel data for projection
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    // Convert to grayscale density array
    const size = canvas.width;
    const density = new Float32Array(size * size);
    for (let i = 0; i < size * size; i++) {
      // Use luminance formula weighted by alpha
      const r = imageData.data[i * 4];
      const g = imageData.data[i * 4 + 1];
      const b = imageData.data[i * 4 + 2];
      const a = imageData.data[i * 4 + 3] / 255;
      density[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255 * a;
    }
    data.objectSize = size;
    data.objectDensity = Array.from(density);
    this.save(data);
  },

  /**
   * Save sinogram data
   */
  saveSinogram(sinogramData, angles, settings) {
    const data = this.load() || this.getDefault();
    // Convert Float32Arrays to regular arrays for JSON
    data.projections = sinogramData.map(row => Array.from(row));
    data.angles = Array.from(angles);
    data.settings = { ...data.settings, ...settings };
    this.save(data);
  },

  /**
   * Clear all stored data
   */
  clear() {
    localStorage.removeItem(STORAGE_KEY);
  },

  /**
   * Get default data structure
   */
  getDefault() {
    return {
      objectImage: null,
      objectSize: 256,
      objectDensity: null,
      angles: [],
      projections: [],
      settings: {
        noise: false,
        limitedAngle: 180,
        detectorCount: 128,
        numAngles: 180
      }
    };
  }
};

// Make available globally and as module
if (typeof window !== 'undefined') {
  window.Storage = Storage;
}
