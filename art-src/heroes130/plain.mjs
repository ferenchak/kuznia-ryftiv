import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dequantize } from '@gltf-transform/functions'; import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready; const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const d=await io.read(process.argv[2]); await d.transform(dequantize()); for(const e of d.getRoot().listExtensionsUsed()) if(/meshopt|quant/.test(e.extensionName)) e.dispose();
const r=d.getRoot(); console.log(r.listMeshes().map(m=>m.listPrimitives().map(p=>p.getIndices().getCount()/3+' tris '+p.listSemantics())), r.listTextures().map(t=>t.getMimeType()+t.getSize()), r.listMaterials().map(m=>[m.getMetallicFactor(),m.getRoughnessFactor()]), r.listSkins().length);
await io.write(process.argv[3],d);
