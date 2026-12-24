import { useEffect, useRef, useState } from "react";
import { PROJECTS } from "../data/projects";

/** The page tells the visitor what it noticed about them. It stays in this tab and is sent nowhere. */
export function Watched({ section }: { section: string }) {
  const spent = useRef<Record<string, number>>({}), [report, setReport] = useState({ time: 0, name: "", most: 0 });
  useEffect(() => {
    const tick = setInterval(() => {
      if (document.hidden) return;
      spent.current[section] = (spent.current[section] ?? 0) + 1;
      if (section !== "hand") return;
      const best = PROJECTS.map((p) => ({ name: p.name, most: spent.current[p.id] ?? 0 })).sort((a, b) => b.most - a.most)[0];
      setReport({ time: Object.values(spent.current).reduce((a, b) => a + b, 0), ...best });
    }, 1000);
    return () => clearInterval(tick);
  }, [section]);
  const said = (s: number) => (s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min ${s % 60} s`);
  return (
    <p className="watched">
      We watched you for {said(report.time)}.{report.most > 2 && ` You looked at ${report.name} the longest.`} <span>This stays in your browser.</span>
    </p>
  );
}
