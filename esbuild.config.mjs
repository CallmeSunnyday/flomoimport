import esbuild from "esbuild";
import process from "process";
import builtins from "builtin-modules";

const banner =
  "/* eslint-disable */" +
  "\nthis.global = this;";

const prod = process.argv[2] === "production";

const context = await esbuild.context({
  banner: {
    js: banner,
  },
  bundle: true,
  entryPoints: ["main.ts"],
  external: [
    "obsidian",
    "electron",
    "@codemirror/autocomplete",
    "@codemirror/collab",
    "@codemirror/commands",
    "@codemirror/language",
    "@codemirror/lint",
    "@codemirror/search",
    "@codemirror/state",
    "@codemirror/view",
    "@lezer/common",
    "@lezer/highlight",
    "@lezer/lr",
    ...builtins,
  ],
  format: "cjs",
  logLevel: "info",
  outfile: "main.js",
  platform: "node",
  sourcemap: prod ? false : "inline",
  target: "es2018",
});

if (prod) {
  await context.rebuild();
  await context.dispose();
} else {
  await context.watch();
}
