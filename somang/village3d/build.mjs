// Bundles src/ and the parts of three.js it uses into ../village3d.js,
// a plain script that sets globalThis.Village3D.
import {build} from 'esbuild';
await build({
  entryPoints: [new URL('./src/main.js', import.meta.url).pathname],
  bundle: true, minify: true, format: 'iife', target: ['es2020', 'safari15'],
  outfile: new URL('../village3d.js', import.meta.url).pathname,
  banner: {js: '/* 드림이의 소망의 마을 · 3D village. Built from somang/village3d/src with three.js (MIT, Copyright 2010-2026 three.js authors). */'},
  legalComments: 'none'
});
console.log('built somang/village3d.js');
