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
    length: 20.5,
    stack: "Python, PyTorch, BM25 search, Streamlit",
    code: "https://github.com/iman-iqor/shegpt",
  },
  {
    id: "m3allem",
    name: "M3allem.ma",
    meta: "Team of five, August to November 2026. Tech lead and backend.",
    text: "It helps people in Morocco book a home cleaner they can trust. I led the technical side, and built accounts and login.",
    steps: [
      "You search by city, price and rating, and read real reviews.",
      "You ask for a date. The cleaner accepts, and both screens change at once.",
      "After the job you leave a review, which helps the next person choose.",
      "My part is the door: the database, and safe login by password or Google.",
    ],
    starts: [0, 4.8, 9.6, 13.8],
    length: 19.4,
    stack: "TypeScript, Node.js, Fastify, PostgreSQL, Prisma, Google OAuth, Docker",
  },
  {
    id: "insightai",
    name: "InsightAI",
    meta: "Personal project, design stage. Not built yet.",
    text: "It will answer questions about your own documents, and show where each answer comes from.",
    steps: [
      "You give it your documents, and it cuts them into short passages.",
      "It arranges the passages by meaning, so similar ideas sit close together.",
      "You ask a question, and it finds the passages closest to it.",
      "The answer uses only those passages, and links to each one.",
    ],
    starts: [0, 4, 8.4, 12.4],
    length: 18,
    stack: "Planned with Python, FastAPI, React, pgvector, LangChain",
  },
  {
    id: "webserv",
    name: "Webserv",
    meta: "Team of two at 1337, April to July 2026",
    text: "It's a web server built from scratch, where one slow visitor never holds up the others.",
    steps: [
      "Many browsers ask for a page at the same moment.",
      "One loop asks the system who is ready, and serves only them.",
      "Requests arrive in pieces, so it keeps each piece until the request is whole.",
      "Every browser gets its answer: a page, a file, or the result of a script.",
    ],
    starts: [0, 4, 8.6, 12.8],
    length: 17.4,
    stack: "C++98, epoll, non-blocking sockets, HTTP/1.1, CGI",
    code: "https://github.com/iman-iqor/webserv",
  },
  {
    id: "inception",
    name: "Inception",
    meta: "1337 project, June to July 2026",
    text: "It runs a complete website in three separate containers, and keeps its content safe when one restarts.",
    steps: [
      "Nginx is the only way in, and it accepts only encrypted visits.",
      "WordPress builds the page, hidden from the outside.",
      "MariaDB hands it the content over a private network.",
      "The data lives outside the containers, so a restart loses nothing.",
    ],
    starts: [0, 4.4, 8, 11.6],
    length: 18.4,
    stack: "Docker, Nginx, MariaDB, Linux",
    code: "https://github.com/iman-iqor/inception",
  },
  {
    id: "minishell",
    name: "Minishell",
    meta: "Team of two at 1337, April to June 2025",
    text: "It's a small Bash: you type a command, and it finds the programs, connects them and runs them.",
    steps: [
      "You type a line. This one counts files and saves the number.",
      "The shell reads it as Bash would, and tells commands from signs.",
      "Each command runs in its own process, and a pipe carries the output across.",
      "The result goes where you asked: into a file named n.",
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
    text: "It turns a flat map into a 3D maze you can walk through, the way the first 3D games did.",
    steps: [
      "The level is only a flat grid of walls and empty squares.",
      "For each column of the screen, the player sends out a ray to find a wall.",
      "Near walls are drawn tall and far walls short, and that creates the depth.",
      "It redraws everything for each frame, so you can walk around.",
    ],
    starts: [0, 3.8, 8, 11.6],
    length: 21,
    stack: "C, raycasting",
    code: "https://github.com/iman-iqor/Cub3D",
  },
];
