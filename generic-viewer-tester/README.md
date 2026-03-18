# Generic Viewer Tester

A browser-based 3D model viewer for STL and PLY files, built with Angular 19 and [Online 3D Viewer (O3DV)](https://github.com/nicbarker/online-3d-viewer).

## Getting Started

```bash
npm install
ng serve
```

Open `http://localhost:4499/` in your browser.

## Usage

The toolbar at the top of the page provides three ways to load a model.

### 1. Sample Files

Click **Sample STL** or **Sample PLY** to instantly render one of the bundled sample models. These files are served from `public/assets/`.

### 2. Load from URL

Type or paste a direct URL to an `.stl`, `.ply`, or `.zip` file into the **Model URL** input and click **Load URL** (or press Enter).

- **STL / PLY URLs** are fetched and rendered directly.
- **ZIP URLs** are downloaded and extracted in the browser. If the archive contains both STL and PLY files, a selection bar appears so you can choose which format to view. If only one format is present it loads automatically.

To quickly test the ZIP flow, click **Sample ZIP URL** — this populates the URL input with the bundled sample ZIP (`OrthoCAD_Export_1000072658.zip`). Then click **Load URL**.

### 3. Upload a File

Click **Choose .stl / .ply** to pick a file from your local machine. The model renders as soon as the file is read.

### Drag and Drop

You can also drag and drop an STL or PLY file directly onto the viewer area.

## Project Structure

```
src/app/
  app.routes.ts                          – Routes (root loads the viewer)
  zip-loader.service.ts                  – Fetches and extracts ZIP archives
  viewer-container/
    viewer-container.component.ts        – Orchestrates loading and viewer communication
    viewer-container.component.html      – Toolbar, format selector, iframe
    viewer-container.component.scss      – Dark-themed styles
public/
  viewer/index.html                      – Standalone 3D viewer (O3DV, runs in iframe)
  assets/                                – Sample STL, PLY, and ZIP files
```

## Building

```bash
ng build
```

Build artifacts are written to `dist/`.
