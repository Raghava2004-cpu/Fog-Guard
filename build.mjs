import { build } from "esbuild";
import fs from "node:fs";
const read = (p) => fs.readFileSync(p, "utf8");
const wasm = fs
  .readFileSync("node_modules/@cedar-policy/cedar-wasm/web/cedar_wasm_bg.wasm")
  .toString("base64");
const app = await build({
  entryPoints: ["app.tsx"],
  bundle: true,
  write: false,
  minify: true,
  format: "iife",
  define: { "import.meta.url": '"file:///cedar.js"' },
});
fs.writeFileSync(
  "FogGuard.html",
  `<!doctype html><html lang=en><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>FogGuard • Connection planner</title><style>${read("style.css")}</style><div id="root">Starting FogGuard and AWS Cedar…</div><script>window.engine="${wasm}";${app.outputFiles[0].text.replaceAll("</script", "<\\/script")}</script><!--${read("NOTICE.txt").replaceAll("--", "- -")}--></html>`,
);
