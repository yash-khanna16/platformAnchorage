// Puts the website together in dist: one file for the server, one for the browser, letters and photos.
import esbuild from "esbuild";
import fs from "node:fs";

fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync("dist/public/_site", { recursive: true });
fs.cpSync("public", "dist/public", { recursive: true });

const shared = { bundle: true, minify: true, metafile: true, logLevel: "warning", publicPath: "/_site", assetNames: "[name]-[hash]" };

// The rupee sign is so small that it travels with the page.
const inline = { name: "inline", setup: (build) => build.onLoad({ filter: /rupee\.woff2$/ }, ({ path }) => ({ contents: fs.readFileSync(path), loader: "dataurl" })) };
const styles = await esbuild.build({
  ...shared,
  entryPoints: ["src/styles/all.css"],
  outdir: "dist/public/_site",
  loader: { ".woff2": "file" },
  target: ["chrome87", "safari14.1", "firefox78"],
  plugins: [inline],
  write: false,
});
for (const { path, contents } of styles.outputFiles) if (!path.endsWith(".css")) fs.writeFileSync(path, contents);
const css = styles.outputFiles.find(({ path }) => path.endsWith(".css")).text.trim();
const stylesAsText = { name: "styles", setup: (build) => build.onLoad({ filter: /all\.css$/ }, () => ({ contents: css, loader: "text" })) };

const code = { ...shared, jsx: "automatic", jsxImportSource: "preact", loader: { ".svg": "text" }, plugins: [stylesAsText], define: { "process.env.NODE_ENV": '"production"' } };
const client = await esbuild.build({
  ...code,
  entryPoints: { client: "src/client.tsx" },
  outdir: "dist/public/_site",
  entryNames: "[name]-[hash]",
  format: "esm",
  target: ["chrome87", "safari14.1", "firefox78"],
});
await esbuild.build({ ...code, entryPoints: ["src/server.tsx"], outfile: "dist/server.js", platform: "node", format: "esm", target: "node20" });
fs.writeFileSync("dist/package.json", '{ "type": "module" }\n');

const [file] = Object.keys(client.metafile.outputs);
console.log(`${file}: ${Math.round(fs.statSync(file).size / 1024)} KB, styles: ${Math.round(css.length / 1024)} KB`);
