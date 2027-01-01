import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const root = document.getElementById("root")!;

// Страницы услуг приходят с сервера с готовым HTML (client/src/entry-server.tsx):
// React подключается к нему. Остальные страницы рисуются в браузере, как раньше.
if (root.hasAttribute("data-prerendered")) {
  hydrateRoot(root, <App />);
} else {
  createRoot(root).render(<App />);
}
