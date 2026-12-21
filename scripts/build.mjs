import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
export const DIST = path.join(ROOT, 'dist');

/**
 * Resolves `import shader from './foo.glsl?raw'` as inline UTF-8 text strings.
 */
export const glslRawPlugin = {
  name: 'glsl-raw',
  setup(build) {
    build.onResolve({ filter: /\.glsl\?raw$/ }, (args) => {
      const clean = args.path.replace(/\?raw$/, '');
      return {
        path: path.resolve(args.resolveDir, clean),
        namespace: 'glsl-raw'
      };
    });
    build.onLoad({ filter: /.*/, namespace: 'glsl-raw' }, async (args) => {
      const contents = await fs.readFile(args.path, 'utf8');
      return { contents, loader: 'text' };
    });
  }
};

export async function copyStaticAssets() {
  await fs.mkdir(DIST, { recursive: true });

  // Copy public/ (textures + real BSC5 star catalog) directly into dist/
  const pubDir = path.join(ROOT, 'public');
  await fs.cp(pubDir, DIST, { recursive: true });

  // Copy styles/
  await fs.cp(path.join(ROOT, 'styles'), path.join(DIST, 'styles'), { recursive: true });

  // Write index.html pointing at bundled ./assets/app.js
  const rawHtml = await fs.readFile(path.join(ROOT, 'index.html'), 'utf8');
  const distHtml = rawHtml.replace(
    /src="\/src\/main\.js"/,
    'src="./assets/app.js"'
  );
  await fs.writeFile(path.join(DIST, 'index.html'), distHtml, 'utf8');
}

export function getEsbuildOptions({ minify = true } = {}) {
  return {
    entryPoints: [path.join(ROOT, 'src', 'main.js')],
    outfile: path.join(DIST, 'assets', 'app.js'),
    bundle: true,
    format: 'esm',
    target: ['es2022'],
    minify,
    sourcemap: !minify,
    plugins: [glslRawPlugin]
  };
}

export async function buildProduction() {
  const t0 = performance.now();
  await fs.rm(DIST, { recursive: true, force: true });
  await copyStaticAssets();
  const res = await esbuild.build(getEsbuildOptions({ minify: true }));
  const stat = await fs.stat(path.join(DIST, 'assets', 'app.js'));
  const ms = (performance.now() - t0).toFixed(0);
  console.log(
    `[build] dist/assets/app.js (${(stat.size / 1024).toFixed(1)} KB) built in ${ms}ms`
  );
  return res;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildProduction();
}
