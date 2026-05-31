# Matterhorn Meteor Shower

A real-time interactive 3D graphics project built with WebGL and REGL. The project demonstrates scene rendering, procedural texture generation, camera interaction, and custom rendering techniques within a browser-based environment.

## Features

- Real-time WebGL rendering
- Interactive camera controls
  - Rotation
  - Translation
  - Zoom
- Scene management system
- Procedural texture generation
- Custom rendering pipeline
- Keyboard shortcuts and UI controls
- Dynamic scene updates and animations

## Technologies

- JavaScript (ES6 Modules)
- WebGL
- REGL
- HTML5 Canvas

## Controls

| Action | Input |
|----------|--------|
| Rotate Camera | Left Mouse Drag |
| Move Camera | Middle Mouse Drag |
| Zoom | Mouse Wheel |
| Pause Simulation | P |
| Toggle Overlay | H |

## Project Structure

```text
src/
├── render/
│   ├── scene_renderer.js
│   └── procedural_texture_generator.js
│
├── scene_resources/
│   └── resource_manager.js
│
├── scenes/
│   ├── tutorial_scene.js
│   └── final_scene.js
│
├── cg_libraries/
│   └── cg_web.js
│
└── main.js
```

## Running the Project

Install dependencies and start a local web server:

```bash
npm install
npm start
```

or

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## Learning Objectives

- Real-time computer graphics
- WebGL rendering pipelines
- Scene graph management
- Camera transformations
- Procedural content generation
- Interactive graphics programming
