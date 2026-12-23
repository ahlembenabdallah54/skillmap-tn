import { createRoot } from "react-dom/client";
import "@fontsource-variable/manrope";
import "./styles/base.css";
import "./styles/world.css";
import "./styles/pages.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(<App />);
