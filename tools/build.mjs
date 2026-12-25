// Baut dist/hearth.js und legt die Schrift mit ihrer Lizenz daneben. Die Hinweise von Lit stehen am Ende der Datei. Aufruf: npm run build
import { build } from "esbuild";
import { cpSync, mkdirSync, statSync, readFileSync } from "node:fs";
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
mkdirSync("dist", { recursive: true });
await build({ entryPoints: ["src/index.ts"], outfile: "dist/hearth.js", bundle: true, format: "esm", target: "safari17", minify: true,
  define: { __VERSION__: JSON.stringify(version) }, legalComments: "eof" });
cpSync("node_modules/@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2", "dist/rubik.woff2");
cpSync("node_modules/@fontsource-variable/rubik/LICENSE", "dist/rubik-license.txt");
console.log(`hearth ${version}: ${Math.round(statSync("dist/hearth.js").size / 1024)} KB`);
