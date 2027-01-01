import { prerenderToNodeStream } from "react-dom/static";
import { Router } from "wouter";
import App from "./App";

// Страницы, для которых при сборке готовится HTML с текстом.
// Без него роботы, не выполняющие JavaScript, видят пустую страницу.
export const PRERENDER_PATHS = [
  "/uslugi/poshiv",
  "/uslugi/vyshivka",
  "/uslugi/pechat",
  "/uslugi/dtf-pechat",
  "/uslugi/shelkografiya",
  "/uslugi/uf-pechat",
  "/uslugi/gravirovka",
  "/uslugi/brendirovanie",
  "/uslugi/horeca",
  "/uslugi/stroitelstvo",
  "/uslugi/proizvodstvo",
  "/uslugi/it-ofis",
  "/uslugi/shkoly",
];

export async function render(path: string): Promise<string> {
  const { prelude } = await prerenderToNodeStream(
    <Router ssrPath={path} ssrSearch="">
      <App />
    </Router>,
    {
      // Иначе React выносит большие блоки в скрытый <div> и вставляет их скриптом.
      progressiveChunkSize: Number.MAX_SAFE_INTEGER,
      onError(error) {
        throw error;
      },
    },
  );
  let html = "";
  for await (const chunk of prelude) html += chunk.toString();
  return html;
}
