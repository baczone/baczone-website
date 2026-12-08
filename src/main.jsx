import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { loadRemote } from "./lib/backend.js";

// Pull teachers/courses from the backend (if configured) before the first render.
Promise.race([loadRemote(), new Promise((r) => setTimeout(r, 4000))]).then(() => {
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>
  );
});
