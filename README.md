# Iman Iqor, portfolio

A black mirror made of about 20,000 dots, with an entrance inspired by the series. The dots draw me at work. Scrolling walks through a 3D corridor of screens, with one 3D film per project.

- **React + TypeScript**: the page (`src/`)
- **WebGL shaders**: the dots (`src/engine/dots.ts`, `painter.ts`) and the corridor (`corridor.ts`)
- **Three.js**: seven real 3D films, one per project (`src/films/`). cub3D runs a real raycaster
- **Typing hands**: two 3D hands with real joints, drawn over the photo on every frame (`typing.ts`)
- **Memory dial**: the 3D ring that moves between sections (`src/components/Dial.tsx`)
- **Web Audio**: every sound is generated in the browser (`sound.ts`). The one recording is my voice, `src/voice/welcome.m4a`, with a dark hall built around it (`voice.ts`); without it, the browser speaks
- **Camera**: MediaPipe finds the visitor's hands in the browser. Open a fist for the next page, flick a hand down to go back (`flick.ts`). Pictures never leave the device (`hands.ts`, `mirror.ts`)
- **Python + FastAPI**: answers questions about me with BM25 search (`api/`)
- **Python + Pillow**: turns photos into dots (`tools/coding.py`, `tools/portrait.py`)

## Run it

First time:

```bash
npm install
python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
```

Then, in two terminals:

```bash
npm run api
npm run dev
```

Open http://localhost:5178

## Change things

- Project text and step times: `src/data/projects.ts`
- Answers about me: `api/knowledge.json`
- The entrance: `src/engine/opening.ts`, and its sounds in `sound.ts`
- Colours: top of `src/style.css` and `src/engine/pen.ts`
