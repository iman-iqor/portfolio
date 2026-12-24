import { useEffect, useRef, useState, type FormEvent } from "react";

interface Message { role: "user" | "assistant"; text: string }

const EMAIL = "iqorimane85@gmail.com";
const HELLO = "Hi! Ask me what you'd ask Iman in a first interview.";
const START = ["Are you ready to work right now?", "What's your best project?", "Why should we hire you?"];

/** An email address in an answer can be clicked. */
const withLink = (text: string) => text.split(EMAIL).flatMap((part, i) => (i ? [<a key={i} href={`mailto:${EMAIL}`}>{EMAIL}</a>, part] : [part]));

/** The chatbot that answers recruiters in my place. The answers come from the Python API in api/. */
export function Ask() {
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", text: HELLO }]);
  const [question, setQuestion] = useState("");
  const [next, setNext] = useState(START);
  const [busy, setBusy] = useState(false);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => { log.current!.scrollTop = log.current!.scrollHeight; }, [messages, busy]);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const before = messages.slice(1).slice(-10);
    setMessages((m) => [...m, { role: "user", text: q }]);
    setQuestion("");
    setBusy(true);
    let answer = `I can't answer right now. Write to me at ${EMAIL} instead.`;
    try {
      const res = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q, before }) });
      if (!res.ok) throw new Error(String(res.status));
      const reply = await res.json();
      answer = reply.answer;
      setNext(reply.next ?? START);
    } catch { /* the message above says it */ }
    setMessages((m) => [...m, { role: "assistant", text: answer }]);
    setBusy(false);
  }

  return (
    <div className="ask">
      <p>I built this chatbot so you can learn about me quickly, without needing an interview first.</p>
      <div className="chat">
        <div className="log" ref={log} role="log" aria-label="Chat with Iman's chatbot" tabIndex={0}>
          {messages.map((m, i) => <p key={i} data-from={m.role}><span className="who">{m.role === "user" ? "You: " : "Chatbot: "}</span>{withLink(m.text)}</p>)}
          {busy && <p data-from="assistant" className="typing" aria-label="Writing an answer"><i /><i /><i /></p>}
        </div>
        <div className="examples">{next.map((q) => <button type="button" key={q} disabled={busy} onClick={() => ask(q)}>{q}</button>)}</div>
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); ask(question); }}>
          <input aria-label="Your question" placeholder="Type your question" maxLength={300} value={question} onChange={(e) => setQuestion(e.target.value)} autoComplete="off" />
          <button type="submit" className="primary" disabled={busy}>Send</button>
        </form>
      </div>
      <p className="note">These answers are automatic and can be wrong. Please don't share private details here.</p>
    </div>
  );
}
