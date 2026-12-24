import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./style.css";

// Always begin at the beginning, not where the last visit stopped
history.scrollRestoration = "manual";
if (location.hash) history.replaceState(null, "", location.pathname);
scrollTo(0, 0);

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
