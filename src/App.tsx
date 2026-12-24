import { useCallback, useEffect, useRef, useState } from "react";
import { Ask } from "./components/Ask";
import { CameraPanel } from "./components/CameraPanel";
import { Dial } from "./components/Dial";
import { EyesPanel } from "./components/EyesPanel";
import { Invite } from "./components/Invite";
import { Opening } from "./components/Opening";
import { Title } from "./components/Title";
import { Watched } from "./components/Watched";
import { ProjectSection } from "./components/ProjectSection";
import { PROJECTS } from "./data/projects";
import { createStage, type Stage } from "./engine/dots";
import { Mirror } from "./engine/mirror";
import { Sound } from "./engine/sound";

const CV = "/Iman_Iqor_CV.pdf";
const CAMERA_NOTE = "The picture stays on your device and is never saved.";
const HAND_ON = "The mirror is on. Open your fist for the next page, flick your hand down to go back.";
const EYES_ON = "Eye tracking is on. Whatever you look at moves a little.";
const LABELS: Record<string, string> = {
  coding: "Iman coding in the 1337 cluster, drawn in dots",
  portrait: "Portrait of Iman in dots",
  hand: "A 3D hand pressing on the glass",
};

export function App() {
  const dots = useRef<HTMLCanvasElement>(null), back = useRef<HTMLCanvasElement>(null), real = useRef<HTMLCanvasElement>(null), glass = useRef<HTMLCanvasElement>(null), stage = useRef<Stage | null>(null);
  const [section, setSection] = useState("coding");
  const [step, setStep] = useState(0);
  const [calm] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [playing, setPlaying] = useState(!calm);
  const [sound, setSound] = useState(Sound.on);
  const [camera, setCamera] = useState<"off" | "asking" | "on">("off");
  const [follow, setFollow] = useState<"hand" | "eyes">("hand"); // what the camera is used for
  const [you, setYou] = useState(false);
  const [opening, setOpening] = useState(!calm);
  const [note, setNote] = useState(CAMERA_NOTE);

  useEffect(() => {
    const s = (stage.current = createStage(dots.current!, back.current!, real.current!, glass.current!, setStep));
    return () => { s.destroy(); Mirror.stop(); };
  }, []);

  // A new picture for each section
  useEffect(() => {
    const phone = matchMedia("(max-width: 820px)").matches;
    const watcher = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setSection((e.target as HTMLElement).dataset.shape!);
    }, { rootMargin: phone ? "-70% 0px -29% 0px" : "-50% 0px -49% 0px" });
    document.querySelectorAll("[data-shape]").forEach((s) => watcher.observe(s));
    return () => watcher.disconnect();
  }, []);

  useEffect(() => stage.current?.show(section), [section]);
  useEffect(() => stage.current?.play(playing), [playing]);
  useEffect(() => stage.current?.showYou(you), [you]);
  useEffect(() => stage.current?.room(camera === "on" ? 250 : 90), [camera]);

  // Every click makes a sound. A click on the glass cracks it.
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const control = (e.target as Element).closest("a, button, input, label");
      if (!control) {
        Sound.crack();
        stage.current?.hit(e.clientX, e.clientY);
      } else if (!control.hasAttribute("data-quiet")) {
        Sound.tick();
      }
    };
    addEventListener("click", click);
    return () => removeEventListener("click", click);
  }, []);

  const cameraOff = useCallback(() => {
    Mirror.stop();
    setCamera("off");
    setYou(false);
    setNote(CAMERA_NOTE);
  }, []);

  async function cameraOn(what: "hand" | "eyes") {
    setFollow(what);
    setYou(false);
    if (camera === "on") { setNote(what === "eyes" ? EYES_ON : HAND_ON); return; }
    setCamera("asking");
    setNote("Your browser is asking to use your camera.");
    try {
      await Mirror.start(cameraOff);
      Sound.glitch(0.2);
      setCamera("on");
      setNote(what === "eyes" ? EYES_ON : HAND_ON);
    } catch (err) {
      const name = (err as Error).name;
      setCamera("off");
      setNote(
        name === "NotAllowedError" ? "The camera is blocked. Allow it in your browser's address bar, then try again."
        : name === "NotFoundError" ? "No camera found. You can still move the dots with your mouse or finger."
        : "The camera didn't start. Close other apps that use it, then try again.",
      );
    }
  }

  /** Turning on one while the other is on switches between them. */
  const toggle = (what: "hand" | "eyes") => (camera === "on" && follow === what ? cameraOff() : void cameraOn(what));

  // A link is a cut, like in a film: the screen goes dark for a moment and you are there
  useEffect(() => {
    let timer = 0;
    const go = (e: MouseEvent) => {
      const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]:not(.skip)');
      const to = link && document.getElementById(link.hash.slice(1));
      if (!to || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const root = document.documentElement;
      root.dataset.cut = "";
      clearTimeout(timer);
      timer = setTimeout(() => {
        to.scrollIntoView({ behavior: "instant" });
        timer = setTimeout(() => delete root.dataset.cut, 120);
      }, calm ? 0 : 240);
    };
    addEventListener("click", go);
    return () => { removeEventListener("click", go); clearTimeout(timer); delete document.documentElement.dataset.cut; };
  }, [calm]);

  // The page notices when you leave
  useEffect(() => {
    const name = document.title, leave = () => { document.title = document.hidden ? "We can still see you" : name; };
    document.addEventListener("visibilitychange", leave);
    return () => { document.removeEventListener("visibilitychange", leave); document.title = name; };
  }, []);

  const project = PROJECTS.find((p) => p.id === section);
  const label = you ? "Your own reflection in dots" : project ? `Animation of how ${project.name} works. Step ${step + 1}: ${project.steps[step]}` : LABELS[section];

  return (
    <>
      {opening && <Opening onReveal={() => stage.current?.scatter()} onDone={() => { setOpening(false); setSound(Sound.on); }} />}
      <div inert={opening}>
      <a className="skip" href="#work">Skip to projects</a>
      <div className="stage" role="img" aria-label={label}><canvas ref={back} aria-hidden="true" /><canvas ref={real} className="real" aria-hidden="true" /><canvas ref={dots} aria-hidden="true" /></div>
      <canvas ref={glass} className="glass" aria-hidden="true" />

      <header>
        <a className="mark" href="#top" aria-label="Iman Iqor, back to top">
          <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
            <path d="M3 3h26v26H3zM23 3l-6 11 4 4-9 11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
          </svg>
        </a>
        <nav aria-label="Main">
          <a href="#work">Work</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
        <button type="button" className="sound mirror" data-quiet disabled={camera === "asking"} onClick={() => (camera === "on" ? cameraOff() : toggle("hand"))}>{camera === "on" ? "Turn off camera" : "Turn on mirror"}</button>
        <button type="button" className="sound" data-quiet onClick={() => { Sound.set(!sound); setSound(!sound); }}>{sound ? "Sound on" : "Sound off"}</button>
      </header>
      {camera !== "on" && note !== CAMERA_NOTE && section !== "coding" && <p className="notice">{note}</p>}

      <main>
        <section id="top" data-shape="coding">
          <h1>Iman<br />Iqor</h1>
          <p className="lead">Software engineering student at 1337. I build backends, and I'm moving into AI.</p>
          <p className="soft">Looking for a 4 to 6 month internship from January 2027.</p>
          <Invite on={camera === "on" ? follow : null} asking={camera === "asking"} note={note} onToggle={toggle} />
          <a className="button" href={CV} download>Download CV</a>
        </section>

        <div id="work">
          {PROJECTS.map((p, i) => (
            <ProjectSection key={p.id} project={p} episode={i + 1} step={p.id === section ? step : -1} playing={playing}
              onStep={(n) => { setYou(false); stage.current?.goTo(n); }} onPlay={() => setPlaying(!playing)} />
          ))}
        </div>

        <section id="about" data-shape="portrait">
          <Title text="From C to AI" />
          <p>I'm from Tangier. I study at 1337 in Benguerir, part of UM6P and the 42 Network, where you learn by building projects and reviewing each other's code. I've finished the Common Core.</p>
          <p>Writing a shell and a web server taught me what happens underneath. Backend work taught me to build on top of it. Now I'm adding AI.</p>
          <dl>
            <div><dt>Backend</dt><dd>TypeScript, Node.js, Fastify, REST APIs, PostgreSQL, Prisma, SQL</dd></div>
            <div><dt>Systems</dt><dd>C, C++, Docker, Linux, Nginx, Bash, GitHub Actions</dd></div>
            <div><dt>AI, learning now</dt><dd>Python, FastAPI, RAG, embeddings, LangChain</dd></div>
            <div><dt>Languages</dt><dd>Arabic (native), English</dd></div>
          </dl>
        </section>

        <section id="contact" data-shape="hand">
          <Title text="Ask, or say hello" />
          <Watched section={section} />
          <Ask />
          <p><a className="mail" href="mailto:iqorimane85@gmail.com">iqorimane85@gmail.com</a></p>
          <div className="actions">
            <a className="button" href="https://www.linkedin.com/in/imane-iqor-b5075b323" target="_blank" rel="noopener">LinkedIn</a>
            <a className="button" href="https://github.com/iman-iqor" target="_blank" rel="noopener">GitHub</a>
            <a className="button" href={CV} download>Download CV</a>
          </div>
        </section>
      </main>

      {camera !== "on" && <Dial section={section} still={calm} />}
      {camera === "on" && follow === "eyes" && <EyesPanel onOff={cameraOff} />}
      {camera === "on" && follow === "hand" && <CameraPanel you={you} onYou={() => setYou(!you)} onOff={cameraOff} />}
      </div>
    </>
  );
}
