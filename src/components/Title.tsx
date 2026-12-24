import { useEffect, useRef, useState } from "react";

/** A title that arrives as simple shapes, which then become its letters. */
export function Title({ text, id }: { text: string; id?: string }) {
  const h = useRef<HTMLHeadingElement>(null), [seen, setSeen] = useState(false);
  useEffect(() => {
    const watcher = new IntersectionObserver(([e]) => { if (e.isIntersecting) setSeen(true); else if (e.boundingClientRect.top > 0) setSeen(false); }, { rootMargin: "0px 0px -22% 0px" });
    watcher.observe(h.current!);
    return () => watcher.disconnect();
  }, []);
  let n = 0;
  return (
    <h2 id={id} ref={h} className="title" data-seen={seen} aria-label={text}>
      {text.split(" ").map((word, w) => (
        <span className="word" key={w} aria-hidden="true">
          {[...word].map((letter, i) => { const at = n++; return <span key={i} data-shape-of={(at * 5 + text.length) % 6} style={{ "--n": at } as React.CSSProperties}>{letter}</span>; })}
        </span>
      ))}
    </h2>
  );
}
