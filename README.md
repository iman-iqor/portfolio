# Iman Iqor's portfolio

An interactive portfolio inspired by Black Mirror. About 20,000 dots draw me at work, each project is a short 3D film, and you can turn the pages with your hand in front of the camera.

**[Open the live site](https://iman-iqor-portfolio.vercel.app)**

![The VeriClaim project page, with a 3D film of a car crash](docs/screenshot.jpg)

I'm a software engineering student at 1337 (UM6P), looking for a 4 to 6 month internship in backend and AI from January 2027.

## What to try

- **Turn on the mirror**, then open your fist for the next page or flick your open hand down to go back.
- **Watch the project films.** Each one shows how the project works, step by step.
- **Track my eyes** (on a computer). Follow a dot for 12 seconds, then whatever you look at moves.
- **Ask the chatbot** what you'd ask me in a first interview.

## How it works

| Part | Built with | Where |
|---|---|---|
| Page | React, TypeScript, Vite | `src/` |
| Dots and corridor | WebGL shaders | `src/engine/dots.ts`, `corridor.ts` |
| Project films | Three.js | `src/films/` |
| Hand scrolling | MediaPipe Hands | `src/engine/hands.ts`, `flick.ts` |
| Eye tracking | MediaPipe Face Mesh | `src/engine/eyes.ts`, `gaze.ts` |
| Sound | Web Audio, plus one recording of my voice | `src/engine/sound.ts`, `voice.ts` |
| Chatbot | Python, FastAPI, Claude | `api/` |
| Hosting | Vercel | `vercel.json` |

## Choices worth explaining

- **The camera stays private.** Hands and eyes are found in the visitor's browser. No picture is saved or sent.
- **The chatbot sticks to facts I wrote.** They are in `api/answers.json`. With an `ANTHROPIC_API_KEY`, Claude Haiku writes the reply from those facts and is told to say so when the answer isn't there. Without a key, or if Claude fails, the API picks the closest prepared answer, so the chat always works.
- **Eye tracking learns each visitor.** A webcam can't measure a gaze directly. The visitor follows a dot, and ridge regression learns which eye position goes with which place. It then tests itself, and says so if it isn't precise enough.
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
- Answers about me: `api/answers.json`
- Claude's rules, and the limit per visitor: `api/index.py`
- Colours: the top of `src/style.css`, and `src/engine/pen.ts`
- Portrait: `tools/coding.py` and `tools/portrait.py` turn a photo into dots
