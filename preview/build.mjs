// The website as a page to try out without a server: npm run preview. The result is in dist-preview.
// COMPANIES=<folder> shows the companies of that folder (companies.json and their logos) instead of made-up ones.
import esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";

const OUT = "dist-preview";
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(`${OUT}/photos`, { recursive: true });
for (const file of fs.readdirSync("public/photos")) if (/\.(webp|jpg)$/.test(file)) fs.copyFileSync(`public/photos/${file}`, `${OUT}/photos/${file}`);

const { COMPANIES: folder = "preview/companies" } = process.env;
fs.mkdirSync(`${OUT}/logos`);
const list = JSON.parse(fs.readFileSync(`${folder}/companies.json`, "utf8"));
const companies = (list.companies ?? list).map(({ name, logo }) => {
  if (!logo) return { name, logo };
  const file = path.basename(logo.file);
  fs.copyFileSync(`${folder}/${logo.file}`, `${OUT}/logos/${file}`);
  return { name, logo: { file, width: logo.width, height: logo.height } };
});

const target = ["chrome87", "safari14.1", "firefox78"];
const stylesOf = async (...files) => {
  const contents = files.map((file) => `@import "./${file}";`).join("");
  const { outputFiles } = await esbuild.build({ stdin: { contents, loader: "css", resolveDir: "." }, bundle: true, minify: true, write: false, loader: { ".woff2": "dataurl" }, target });
  return outputFiles[0].text;
};
const software = await stylesOf("src/styles/software.css");
const stylesAsText = { name: "styles", setup: (build) => build.onLoad({ filter: /software\.css$/ }, () => ({ contents: software, loader: "text" })) };

// The address and the server are other ones here.
const stand = path.resolve("preview");
const swap = {
  name: "swap",
  setup: (build) => build.onResolve({ filter: /\/(address|api)\.ts$/ }, ({ path: file, importer }) => (importer.startsWith(stand) ? undefined : { path: path.join(stand, path.basename(file)) })),
};
await esbuild.build({
  entryPoints: { client: "preview/client.tsx" },
  outdir: OUT, bundle: true, minify: true, format: "esm", jsx: "automatic", jsxImportSource: "preact",
  loader: { ".svg": "text" }, define: { PREVIEW: "true", COMPANIES: JSON.stringify(companies) }, plugins: [swap, stylesAsText], target, logLevel: "warning",
});

const about = "A guest house website to try out: choose dates, see free rooms with photos and prices, book with made-up data, open and cancel the booking, and read the page about the software behind it. A strip at the top can make the next booking go wrong. White pages, navy and brass, large photos.";
fs.writeFileSync(`${OUT}/index.html`, `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<title>Guest house website, to try out</title>
<meta name="claude:search" content="${about}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>${await stylesOf("src/styles/all.css", "preview/strip.css")}</style>
</head>
<body>
<div id="strip"></div>
<div id="app"></div>
<script type="module" src="client.js"></script>
</body>
</html>
`);
console.log(`${OUT}: ${fs.readdirSync(`${OUT}/photos`).length} photos, ${companies.length} companies, page ${Math.round(fs.statSync(`${OUT}/index.html`).size / 1024)} KB, script ${Math.round(fs.statSync(`${OUT}/client.js`).size / 1024)} KB`);
