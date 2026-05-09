# CT Scan Visualizer

An interactive, educational web app that simulates how Computed Tomography (CT) works. Entirely frontend — no backend required. Deploy anywhere that serves static files.

## ✨ Features

- **Object Editor** — Draw custom phantoms or load presets (Shepp-Logan, circles)
- **Forward Projection** — Watch parallel-beam X-rays scan your object in real-time
- **Sinogram Visualization** — Explore the Radon transform with grayscale/heatmap colormaps
- **Image Reconstruction** — Compare Backprojection vs Filtered Backprojection (FBP) with Ram-Lak filter
- **Noise Simulation** — Add Gaussian noise to see its effect on reconstruction
- **Limited-Angle Artifacts** — Restrict scanning range to demonstrate angular aliasing
- **Animated Buildup** — Watch reconstruction emerge angle-by-angle

## 🚀 Run Locally

No build step required. Just serve the files:

```bash
# Python
python3 -m http.server 8080

# Node.js
npx serve .
```

Then open [http://localhost:8080](http://localhost:8080).

## 📦 Deploy to GitHub Pages

1. Push this folder to a GitHub repository
2. Go to **Settings → Pages**
3. Set source to **Deploy from a branch**
4. Select `main` branch, `/ (root)` folder
5. Click **Save**

Your app will be live at `https://<username>.github.io/<repo>/`.

## 🗂️ File Structure

```
├── index.html              # Object editor + scanner page
├── sinogram.html           # Sinogram visualization page
├── reconstruction.html     # Reconstruction comparison page
├── css/
│   └── style.css           # Complete design system
├── js/
│   ├── storage.js          # localStorage persistence
│   ├── ui.js               # Shared UI components
│   ├── projection.js       # Radon transform (forward projection)
│   └── reconstruction.js   # Backprojection & FBP with FFT
└── README.md
```

## 🔧 Technical Details

- **Radon Transform**: Discrete parallel-beam with bilinear interpolation
- **FFT**: Cooley-Tukey in-place implementation (pure JS, no dependencies)
- **Ram-Lak Filter**: Ramp filter applied in frequency domain for FBP
- **Noise**: Box-Muller transform for Gaussian noise generation
- **Data Sharing**: Pages communicate via `localStorage` key `ct_scan_data`

## 📄 License

MIT
