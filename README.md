# Iman Iqor's portfolio

An interactive portfolio inspired by Black Mirror. About 20,000 dots draw me at work, each project is a short 3D film, and you can turn the pages with your hand in front of the camera.

**[Open the live site](https://iman-iqor-portfolio.vercel.app)**

![The VeriClaim project page, with a 3D film of a car crash](docs/screenshot.jpg)

I'm a software engineering student at 1337 (UM6P), looking for a 4 to 6 month internship in backend and AI from January 2027.

## What to try

- **Turn on the mirror**, then open your fist for the next page or flick your open hand down to go back.
- **Watch the project films.** Each one shows how the project works, step by step.
- **Ask a question about me.** The answers come from a small Python API.

## How it works

| Part | Built with | Where |
|---|---|---|
| Page | React, TypeScript, Vite | `src/` |
| Dots and corridor | WebGL shaders | `src/engine/dots.ts`, `corridor.ts` |
| Project films | Three.js | `src/films/` |
| Hand scrolling | MediaPipe Hands | `src/engine/hands.ts`, `flick.ts` |
| Sound | Web Audio, plus one recording of my voice | `src/engine/sound.ts`, `voice.ts` |
| Questions | Python, FastAPI | `api/` |
| Hosting | Vercel | `vercel.json` |

## Choices worth explaining

- **The camera stays private.** Hands are found in the visitor's browser. No picture is saved or sent.
- **The answers can't be invented.** The API uses BM25 search over a short list of true statements, not a language model. If nothing matches, it says so.
- **Returning your hand doesn't turn the page.** `flick.ts` tells a deliberate flick from the hand coming back, and copes when the camera loses a fast hand for a moment.
- **It has to stay smooth.** The films load separately from the page, and the hand tracker follows one hand only, because looking for a second one nearly doubled its work.

## Run it

You need Node.js and Python 3.

```bash
npm install
python3 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
```

Then start these in two terminals and open http://localhost:5178:

```bash
npm run api
```

```bash
npm run dev
```

## Change it

- Project text and film steps: `src/data/projects.ts`
- Answers about me: `api/knowledge.json`
- Colours: the top of `src/style.css`, and `src/engine/pen.ts`
- Portrait: `tools/coding.py` and `tools/portrait.py` turn a photo into dots
