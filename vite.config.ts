import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

function lister(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(chemin).isDirectory() ? lister(chemin) : [chemin];
  });
}

// Service worker écrit après la construction : liste exacte des fichiers à garder hors ligne,
// version tirée de leur contenu (un changement de fichier = une nouvelle version).
function serviceWorker(): Plugin {
  let sortie = "dist";
  return {
    name: "horizon-service-worker",
    apply: "build",
    configResolved(config) {
      sortie = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const fichiers = lister(sortie)
        .map((f) => relative(sortie, f).replaceAll("\\", "/"))
        .filter((f) => f !== "sw.js" && !f.endsWith(".map"))
        .sort();
      const empreinte = createHash("sha256");
      for (const f of fichiers) empreinte.update(f).update(readFileSync(join(sortie, f)));
      const modele = readFileSync(resolve("src/sw.js"), "utf8");
      const code = modele
        .replace('"__VERSION__"', JSON.stringify(empreinte.digest("hex").slice(0, 12)))
        .replace("__FICHIERS__", JSON.stringify(["./", ...fichiers.filter((f) => f !== "index.html")]));
      writeFileSync(join(sortie, "sw.js"), code);
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [serviceWorker()],
  build: { target: "es2022", assetsInlineLimit: 0 },
  test: { include: ["src/**/*.test.ts"] },
});
