import { nodeResolve } from "@rollup/plugin-node-resolve";
import typescript from "@rollup/plugin-typescript";

export default {
  input: "src/echeances-panel.ts",
  output: {
    file: "dist/echeances-panel.js",
    format: "esm",
    sourcemap: false,
  },
  plugins: [
    nodeResolve(),
    typescript({
      tsconfig: "./tsconfig.json",
    }),
  ],
};
