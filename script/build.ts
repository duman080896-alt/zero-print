import { build as esbuild } from "esbuild";
import { build as viteBuild } from "vite";
import { rm, readFile, writeFile } from "fs/promises";
import path from "path";
import { pathToFileURL } from "url";

// server deps to bundle to reduce openat(2) syscalls
// which helps cold start times
const allowlist = [
  "@google/generative-ai",
  "axios",
  "connect-pg-simple",
  "cors",
  "date-fns",
  "drizzle-orm",
  "drizzle-zod",
  "express",
  "express-rate-limit",
  "express-session",
  "jsonwebtoken",
  "memorystore",
  "multer",
  "nanoid",
  "nodemailer",
  "openai",
  "passport",
  "passport-local",
  "pg",
  "stripe",
  "uuid",
  "ws",
  "xlsx",
  "zod",
  "zod-validation-error",
];

// Готовый HTML страниц услуг → dist/prerender.json, его подставляет server/static.ts.
// При ошибке сборка падает: на сайте остаётся прежняя рабочая версия.
async function prerender() {
  await viteBuild({
    logLevel: "warn",
    build: {
      ssr: "src/entry-server.tsx",
      outDir: path.resolve("dist/ssr"),
      emptyOutDir: true,
      copyPublicDir: false,
    },
    ssr: { noExternal: true },
  });
  const entry = await import(pathToFileURL(path.resolve("dist/ssr/entry-server.js")).href);
  const pages: Record<string, string> = {};
  for (const url of entry.PRERENDER_PATHS as string[]) {
    const html: string = await entry.render(url);
    if (!html.includes("<h1") || html.includes('hidden id="S:')) throw new Error(`prerender: ${url} — страница собралась без текста`);
    pages[url] = html;
  }
  await writeFile("dist/prerender.json", JSON.stringify(pages));
  await rm("dist/ssr", { recursive: true, force: true });
  console.log(`prerendered ${Object.keys(pages).length} pages`);
}

async function buildAll() {
  await rm("dist", { recursive: true, force: true });

  console.log("building client...");
  await viteBuild();

  console.log("prerendering...");
  await prerender();

  console.log("building server...");
  const pkg = JSON.parse(await readFile("package.json", "utf-8"));
  const allDeps = [
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ];
  const externals = allDeps.filter((dep) => !allowlist.includes(dep));

  await esbuild({
    entryPoints: ["server/index.ts"],
    platform: "node",
    bundle: true,
    format: "cjs",
    outfile: "dist/index.cjs",
    define: {
      "process.env.NODE_ENV": '"production"',
    },
    minify: true,
    external: externals,
    logLevel: "info",
  });

}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
