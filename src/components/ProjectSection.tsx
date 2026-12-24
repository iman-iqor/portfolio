import { Title } from "./Title";
import type { Project } from "../data/projects";

interface Props {
  project: Project;
  episode: number;
  step: number; // the step playing now, or -1 when another section is on screen
  playing: boolean;
  onStep: (step: number) => void;
  onPlay: () => void;
}

export function ProjectSection({ project: p, episode, step, playing, onStep, onPlay }: Props) {
  return (
    <section id={`at-${p.id}`} data-shape={p.id} aria-labelledby={p.id}>
      <p className="episode">Episode {episode}</p>
      <Title id={p.id} text={p.name} />
      <p className="soft">{p.meta}</p>
      <p className="lead">{p.text}</p>
      <ol className="steps">
        {p.steps.map((text, i) => (
          <li key={text}>
            <button type="button" aria-current={i === step ? "step" : undefined} onClick={() => onStep(i)}>{text}</button>
          </li>
        ))}
      </ol>
      <p className="stack">{p.stack}</p>
      <div className="actions">
        <button type="button" onClick={onPlay}>{playing ? "Pause animation" : "Play animation"}</button>
        {p.code && <a className="button" href={p.code} target="_blank" rel="noopener">See the {p.name} code</a>}
      </div>
    </section>
  );
}
