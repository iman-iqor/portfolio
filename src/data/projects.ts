export interface Project {
  id: string; // also the name of its film in films/
  name: string;
  meta: string;
  text: string;
  steps: string[];
  starts: number[]; // the second when each step begins in the film
  length: number;
  stack: string;
  code?: string;
}

export const PROJECTS: Project[] = [
  {
    id: "vericlaim",
    name: "VeriClaim",
    meta: "Team project, HackShield hackathon 2026",
    text: "It helps an insurer decide on a car claim, and shows the proof behind every decision.",
    steps: [
      "A claim arrives: form, policy, repair estimate and photos.",
      "Three agents read them. A trained model looks at the photos.",
      "The evidence is stored and matched to the contract clauses.",
      "The decision cites its proof. Unclear cases go to a human.",
    ],
    starts: [0, 4.4, 8.6, 12.8],
    length: 18,
    stack: "Python, PyTorch, BM25 search, Streamlit",
    code: "https://github.com/iman-iqor/shegpt",
  },
  {
    id: "m3allem",
    name: "M3allem.ma",
    meta: "Team project, August to November 2026",
    text: "A full-stack marketplace. I worked on the backend, its integration and its deployment.",
    steps: [
      "Someone signs in, with a password or with Google.",
      "The API gives them a token, and renews it when it expires.",
      "The app asks the API, and the API reads PostgreSQL.",
      "GitHub checks and tests each change. Docker runs the result.",
    ],
    starts: [0, 4.2, 8.4, 13],
    length: 18.4,
    stack: "TypeScript, Node.js, Fastify, PostgreSQL, Prisma, Docker",
  },
  {
    id: "insightai",
    name: "InsightAI",
    meta: "Personal project, design stage. Not built yet.",
    text: "The plan: ask your documents a question, and get an answer you can check.",
    steps: [
      "Documents are cut into short passages.",
      "Each passage becomes a point. Similar meanings sit close together.",
      "A question lands on the map and finds its nearest passages.",
      "The answer is written from those passages, with links to them.",
    ],
    starts: [0, 4, 8.4, 12.4],
    length: 18,
    stack: "Planned with Python, FastAPI, React, pgvector, LangChain",
  },
  {
    id: "webserv",
    name: "Webserv",
    meta: "1337 project, April to July 2026",
    text: "An HTTP server written from scratch in C++98.",
    steps: [
      "Many browsers connect at the same time.",
      "One loop watches every connection and never waits for a slow one.",
      "It reads each request as the pieces arrive.",
      "It sends every browser its page.",
    ],
    starts: [0, 4, 8.6, 12.8],
    length: 17.4,
    stack: "C++98, non-blocking sockets, HTTP",
    code: "https://github.com/iman-iqor/webserv",
  },
  {
    id: "inception",
    name: "Inception",
    meta: "1337 project, June to July 2026",
    text: "A website split into three containers that work together.",
    steps: [
      "Nginx is the only door, and it only accepts encrypted visits.",
      "WordPress builds the page.",
      "MariaDB gives it the content.",
      "Data lives on a volume, so it survives when a container restarts.",
    ],
    starts: [0, 4.4, 8, 11.6],
    length: 18.4,
    stack: "Docker, Nginx, MariaDB, Linux",
    code: "https://github.com/iman-iqor/inception",
  },
  {
    id: "minishell",
    name: "Minishell",
    meta: "1337 project, April to June 2025",
    text: "A working Unix shell, written in C.",
    steps: [
      "You type a command.",
      "The shell splits it into parts and signs.",
      "Each part runs in its own process, joined by a pipe.",
      "The result goes where you asked, here into a file.",
    ],
    starts: [0, 3.6, 7, 11.6],
    length: 17,
    stack: "C, Unix processes, signals",
    code: "https://github.com/iman-iqor/mini-shell",
  },
  {
    id: "cub3d",
    name: "cub3D",
    meta: "1337 project, August 2025 to October 2026",
    text: "A 3D view made from a flat map, written in C.",
    steps: [
      "The level is only a flat map.",
      "The player sends out one ray for each column of the screen.",
      "Near walls are drawn tall and far walls short.",
      "Do it again for every frame, and you can walk around.",
    ],
    starts: [0, 3.8, 8, 11.6],
    length: 21,
    stack: "C, raycasting",
    code: "https://github.com/iman-iqor/Cub3D",
  },
];
