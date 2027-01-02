import "./setup";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../src/index.css";
import { Stage } from "./Stage";

createRoot(document.getElementById("root")!).render(<MemoryRouter><Stage /></MemoryRouter>);
