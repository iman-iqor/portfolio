import { useState, type FormEvent } from "react";

interface Answer { found: boolean; answer: string; source: string | null }

const EXAMPLES = ["When is Iman available?", "Has she used Docker?", "What is VeriClaim?"];

/** Sends a question to the Python API, which finds the matching passage about me. */
export function Ask() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [state, setState] = useState<"ready" | "busy" | "failed">("ready");

  async function ask(q: string) {
    if (!q.trim()) return;
    setQuestion(q);
    setState("busy");
    try {
      const res = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q }) });
      if (!res.ok) throw new Error(String(res.status));
      setAnswer(await res.json());
      setState("ready");
    } catch {
      setAnswer(null);
      setState("failed");
    }
  }

  return (
    <div className="ask">
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); ask(question); }}>
        <label htmlFor="question">Ask a question about me</label>
        <div>
          <input id="question" maxLength={200} value={question} onChange={(e) => setQuestion(e.target.value)} autoComplete="off" />
          <button type="submit" className="primary" disabled={state === "busy"}>{state === "busy" ? "Looking" : "Ask"}</button>
        </div>
      </form>
      <div className="examples">{EXAMPLES.map((q) => <button type="button" key={q} onClick={() => ask(q)}>{q}</button>)}</div>
      <div role="status">
        {state === "failed" && <p>The answers aren't available right now. Email me instead, I'd be happy to reply.</p>}
        {state !== "failed" && answer && <p>{answer.answer}{answer.source && <span className="stack"> Source: {answer.source}</span>}</p>}
      </div>
    </div>
  );
}
