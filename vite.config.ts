// Match server/index.ts: load the same root .env before resolving site identity.
import "dotenv/config";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import path from "path";
import { PRODUCT_PROFILE_BOOT_DATA, THEME_BOOT_DATA } from "./client/src/lib/design-system";
import { FONT_BOOT_DATA, FONT_OPTIONS, FONT_SYSTEM_STACKS } from "./client/src/lib/font-options";

const workspaceRoot = path.resolve(import.meta.dirname);
const canonicalSiteUrl = process.env.PUBLIC_SITE_URL?.replace(/\/$/, "");

/**
 * Vite's manifest describes the chunk graph but not which source modules were
 * rolled into an entry. Emit a small deterministic companion file so the
 * bundle gate can prove that admin/AI/export/chart modules are absent from the
 * anonymous entry without shipping source maps.
 */
function bundleModuleManifest(): Plugin {
  return {
    name: "bundle-module-manifest",
    generateBundle(_options, bundle) {
      const chunks: Record<
        string,
        { isEntry: boolean; isDynamicEntry: boolean; modules: string[] }
      > = {};
      for (const [fileName, output] of Object.entries(bundle)) {
        if (output.type !== "chunk") continue;
        chunks[fileName] = {
          isEntry: output.isEntry,
          isDynamicEntry: output.isDynamicEntry,
          modules: Object.keys(output.modules)
            .map((moduleId) => {
              const relative = path.relative(workspaceRoot, moduleId);
              return relative.startsWith("..")
                ? moduleId.replaceAll("\\", "/")
                : relative.replaceAll("\\", "/");
            })
            .sort(),
        };
      }
      this.emitFile({
        type: "asset",
        fileName: "bundle-modules.json",
        source: `${JSON.stringify({ schemaVersion: 1, chunks }, null, 2)}\n`,
      });
    },
  };
}

/**
 * Paint the server-rendered document before hydrating it.
 *
 * Vite emits the entry as `<script type="module" src>` in <head>. A module
 * script is deferred, so on a fast connection the whole document arrives in
 * one chunk, the parser reaches the end without a rendering opportunity, and
 * the entry bundle evaluates (~80ms of CPU plus the route chunk fetch) BEFORE
 * the first frame of the already-complete SSR/prerendered markup is
 * presented. The built HTML therefore keeps the entry as a `modulepreload`
 * (same request, same priority, same start time) and starts its evaluation
 * from a body-end module script once the first frame has been handed to the
 * compositor and the next frame has begun (double requestAnimationFrame — a
 * single rAF callback runs BEFORE its frame is painted), with a 1s fallback
 * for a page that never gets a frame (hidden tabs start at once). Nothing
 * else changes: the request order, the chunk graph, the manifest (the entry
 * is still `index.html`), and the `<script type="module"` anchor that
 * server/ssr.ts uses to inject `window.__HOME_SSR__` (now at body end, still
 * ahead of the loader). Dev serves client/index.html untouched.
 */
function paintBeforeHydrate(): Plugin {
  const entryTag =
    /<script type="module" crossorigin src="(\/assets\/index-[^"]+\.js)"><\/script>/g;
  return {
    name: "paint-before-hydrate",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const matches = [...html.matchAll(entryTag)];
        if (matches.length !== 1) {
          throw new Error(
            `paint-before-hydrate expected exactly one built entry <script type="module">, found ${matches.length}`,
          );
        }
        const [tag, src] = matches[0];
        const preload = `<link rel="modulepreload" crossorigin href="${src}">`;
        // The entry stylesheet blocks the first paint but Vite links it last in
        // <head>, behind the scripts and fonts, so it used to finish last.
        // Preloading it keeps its place in the cascade and moves the request
        // to the front.
        const stylesheet = /<link rel="stylesheet" crossorigin href="(\/assets\/index-[^"]+\.css)">/.exec(html)?.[1];
        const headAnchor = '<meta charset="UTF-8" />';
        if (!stylesheet || !html.includes(headAnchor)) {
          throw new Error("paint-before-hydrate could not find the entry stylesheet or <meta charset> in the built HTML");
        }
        const loader =
          `<script type="module">(function(){var started=false;var start=function(){if(started)return;started=true;` +
          `var s=document.createElement("script");s.type="module";s.crossOrigin="anonymous";s.src=${JSON.stringify(src)};document.head.appendChild(s);};` +
          `if(document.visibilityState==="hidden"||typeof requestAnimationFrame!=="function"){start();return;}` +
          `requestAnimationFrame(function(){requestAnimationFrame(function(){setTimeout(start,0);});});setTimeout(start,1000);})();</script>`;
        if (!html.includes("</body>")) {
          throw new Error("paint-before-hydrate could not find </body> in the built HTML");
        }
        return html
          .replace(tag, preload)
          .replace(headAnchor, `${headAnchor}\n    <link rel="preload" as="style" crossorigin href="${stylesheet}">`)
          .replace("</body>", `  ${loader}\n</body>`);
      },
    },
  };
}

function themeBootRegistry(): Plugin {
  const marker = "__AWESOME_VIDEO_THEME_BOOT__";
  const scriptMarker = "__AWESOME_VIDEO_DESIGN_SYSTEM_JS__";
  const registry = readFileSync(
    path.join(workspaceRoot, "client/public/ds/design-system.js"),
    "utf8",
  ).replace(/<\/script/gi, "<\\/script");
  const bootData = JSON.stringify(THEME_BOOT_DATA);

  return {
    name: "theme-boot-registry",
    transformIndexHtml(html) {
      for (const token of [marker, scriptMarker]) {
        if (!html.includes(token)) {
          throw new Error(`theme-boot-registry marker ${token} is missing from client/index.html`);
        }
      }
      return html.replaceAll(marker, bootData).replace(scriptMarker, () => registry);
    },
  };
}

function productProfileBootRegistry(): Plugin {
  const marker = "__AWESOME_VIDEO_PRODUCT_PROFILE_BOOT__";
  const bootData = JSON.stringify(PRODUCT_PROFILE_BOOT_DATA);

  return {
    name: "product-profile-boot-registry",
    transformIndexHtml(html) {
      if (!html.includes(marker)) {
        throw new Error(`product-profile-boot-registry marker ${marker} is missing from client/index.html`);
      }
      return html.replaceAll(marker, bootData);
    },
  };
}

function fontBootRegistry(): Plugin {
  const marker = "__AWESOME_VIDEO_FONT_BOOT__";
  const systemMarker = "__AWESOME_VIDEO_FONT_SYSTEM_STACKS__";
  const cssMarker = "__AWESOME_VIDEO_FONT_SYSTEM_CSS__";
  const registryFontData = {
    stacks: Object.fromEntries(FONT_OPTIONS.map(({ id, stack }) => [id, stack])),
    fallback: FONT_OPTIONS[0]?.id,
  };
  if (JSON.stringify(FONT_BOOT_DATA) !== JSON.stringify(registryFontData)) {
    throw new Error("FONT_BOOT_DATA is stale relative to FONT_OPTIONS");
  }
  const bootData = JSON.stringify(FONT_BOOT_DATA);
  const systemData = JSON.stringify(FONT_SYSTEM_STACKS);
  const systemCss = Object.entries(FONT_SYSTEM_STACKS)
    .map(([id, vars]) => {
      const selector = id === THEME_BOOT_DATA.defaultSystem ? ":root" : `:root[data-system="${id}"]`;
      return `${selector}{${Object.entries(vars).map(([key, value]) => `${key}:${value};`).join("")}}`;
    })
    .join("\n");

  return {
    name: "font-boot-registry",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        for (const token of [marker, systemMarker, cssMarker]) {
          if (!html.includes(token)) {
            throw new Error(`font-boot-registry marker ${token} is missing from client/index.html`);
          }
        }
        return html
          .replaceAll(marker, bootData)
          .replaceAll(systemMarker, systemData)
          .replaceAll(cssMarker, systemCss);
      },
    },
  };
}

export default defineConfig({
  // Canonical metadata uses the same configuration as server/og-middleware.ts.
  // Ignore the retired VITE_SITE_URL override, including in legacy .env files.
  define: {
    "import.meta.env.VITE_SITE_URL": JSON.stringify(
      canonicalSiteUrl?.length ? canonicalSiteUrl : "https://awesome.video",
    ),
  },
  plugins: [
    react(),
    themeBootRegistry(),
    productProfileBootRegistry(),
    fontBootRegistry(),
    bundleModuleManifest(),
    paintBeforeHydrate(),
    ...(process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-runtime-error-modal").then((m) =>
            m.default(),
          ),
        ]
      : []),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  // The repo-root .env (local runs) sits beside package.json, not in client/.
  // Deployments supply the same VITE_* values as real environment variables,
  // which Vite reads regardless; only VITE_-prefixed values reach the client.
  envDir: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
    // Logical source keys make bundle budgets stable across hashed filenames.
    manifest: true,
    // The category glyph faces (styles/category-glyph-faces.css) reference one
    // of three ~4 KB fonts from ~47 @font-face rules; inlining would paste the
    // base64 into the entry CSS once per rule. Keep fonts as hashed files.
    assetsInlineLimit: (filePath) => (/\.(otf|ttf|woff2?)$/i.test(filePath) ? false : undefined),
    rollupOptions: {
      output: {
        // Rollup otherwise absorbs each manual chunk's transitive imports into
        // that chunk. For route-only features this can create entry imports
        // back to chart/PDF vendors, undoing the isolation policy.
        onlyExplicitManualChunks: true,
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("framer-motion")) return "vendor-animation";
          if (id.includes("recharts")) return "vendor-charts";
          if (id.includes("blurhash")) return "vendor-blurhash";
          if (id.includes("jspdf") || id.includes("html2canvas")) return "vendor-pdf";
          if (id.includes("/remark") || id.includes("unist-util-visit")) return "vendor-markdown";
        },
      },
    },
  },
  server: {
    watch: {
      // Replit writes to ~/workspace/.local, ~/workspace/.cache, etc. every
      // ~1s (workflow logs, agent state, toolchain cache). Vite's default
      // watcher picks those up and fires `[vite] page reload` in an infinite
      // loop, preventing the React app from ever finishing hydration.
      // Use absolute paths because the Vite root is `client/`, so relative
      // **/.local/** globs do not match these workspace-root directories.
      ignored: [
        path.resolve(import.meta.dirname, ".local") + "/**",
        path.resolve(import.meta.dirname, ".cache") + "/**",
        path.resolve(import.meta.dirname, ".config") + "/**",
        path.resolve(import.meta.dirname, ".git") + "/**",
        path.resolve(import.meta.dirname, "node_modules") + "/**",
        path.resolve(import.meta.dirname, "dist") + "/**",
        path.resolve(import.meta.dirname, "_planning") + "/**",
        path.resolve(import.meta.dirname, "attached_assets") + "/**",
        path.resolve(import.meta.dirname, "logs") + "/**",
        "**/*.log",
      ],
    },
  },
});
