
import { createRoot } from "react-dom/client";
import App from "./app/App.tsx";
// @ts-ignore: Cannot find module or type declarations for side-effect import of './styles/index.css'.
import "./styles/index.css";

  createRoot(document.getElementById("root")!).render(<App />);
  