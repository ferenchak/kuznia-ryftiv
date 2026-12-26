// node weapon.mjs name : a Meshy weapon -> the game's grip frame (grip at the origin, +Z forward, +Y up, one unit = one arm length)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, meshopt, textureCompress, transformMesh, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp'; import fs from 'node:fs'; import { glow, emerald } from './glow.mjs';
// columns of the rotation (where the file's x, y, z go), the grip in the file's units, the scale
const X = [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], NX = [[0, 0, -1], [0, 1, 0], [1, 0, 0]], Y = [[1, 0, 0], [0, 0, 1], [0, -1, 0]], ID = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const W = { 'bor-hammer': [X, [-0.45, 0, 0], 1.3], 'kael-hammer': [X, [-0.45, 0, 0], 0.95], 'eos-staff': [Y, [0, -0.2, 0], 1.8], 'vixen-harpoon': [NX, [0.45, -0.1, 0], 1.05], 'wren-crossbow': [X, [-0.27, -0.1, 0], 1.0], 'lira-hammer': [NX, [0.3, 0, 0], 1.3], 'tor-hammer': [X, [-0.5, 0, 0], 0.9], 'olena-rod': [X, [-0.12, 0, 0], 0.8], 'pylyp-hook': [X, [-0.3, 0, 0], 0.95], 'nyx-staff': [Y, [0, -0.2, 0], 1.8], 'kael-gate': [ID, [0, 0, 0], 1] };
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const name = process.argv[2], [R, g, s] = W[name], doc = await io.read(`../w/${name}.glb`), root = doc.getRoot();
const rg = [0, 1, 2].map(i => R[0][i] * g[0] + R[1][i] * g[1] + R[2][i] * g[2]);
for (const m of root.listMeshes()) transformMesh(m, [...R[0].map(v => v * s), 0, ...R[1].map(v => v * s), 0, ...R[2].map(v => v * s), 0, ...rg.map(v => -v * s), 1]);
if (name === 'olena-rod') await emerald(doc);
const gl = await glow(doc, 512, name === 'olena-rod' ? 1 : 1);
await doc.transform(dedup(), weld(), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82, slots: /baseColor/ }), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 80, slots: /^(?!baseColor)/ }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(`../out/${name}.glb`, doc); console.log(name, fs.statSync(`../out/${name}.glb`).size >> 10, 'KB', gl);
