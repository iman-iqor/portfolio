"""Answers questions about Iman by finding the best matching passage.

It uses BM25, a classic search formula, on a short list of true statements in
knowledge.json. No language model writes the answers, so it can't make things up.
"""
import json
import math
import re
from collections import Counter
from pathlib import Path
from typing import List

from fastapi import FastAPI
from pydantic import BaseModel, Field

PASSAGES = json.loads((Path(__file__).parent / "knowledge.json").read_text(encoding="utf-8"))
IGNORED = set(
    "a about an and any are as at be been by can could did do does for from had has have her hers him his how i "
    "iman imane iqor in is it know me my of on or she he they their tell that the there this to use used uses "
    "was what when which who why will with work worked works you your".split()
)
K1, B = 1.4, 0.6
NOT_FOUND = "I don't have an answer to that here. Write to me and I'll answer you myself."


def words(text: str) -> List[str]:
    found = re.findall(r"c\+\+|[a-z0-9]+", text.lower())
    return [w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith("ss") else w for w in found if w not in IGNORED]


DOCS = [Counter(words(f"{p['source']} {p['source']} {p['keywords']} {p['text']}")) for p in PASSAGES]
LENGTHS = [sum(d.values()) for d in DOCS]
AVERAGE = sum(LENGTHS) / len(LENGTHS)
SEEN_IN = Counter(w for d in DOCS for w in d)


def score(query: List[str], i: int) -> float:
    total = 0.0
    for w in query:
        n = DOCS[i][w]
        if n:
            rare = math.log(1 + (len(DOCS) - SEEN_IN[w] + 0.5) / (SEEN_IN[w] + 0.5))
            total += rare * n * (K1 + 1) / (n + K1 * (1 - B + B * LENGTHS[i] / AVERAGE))
    return total


class Question(BaseModel):
    question: str = Field(min_length=1, max_length=200)


app = FastAPI()


@app.post("/api/ask")
def ask(body: Question):
    query = words(body.question)
    best = max(range(len(DOCS)), key=lambda i: score(query, i))
    if score(query, best) < 1.2:
        return {"found": False, "answer": NOT_FOUND, "source": None}
    return {"found": True, "answer": PASSAGES[best]["text"], "source": PASSAGES[best]["source"]}
