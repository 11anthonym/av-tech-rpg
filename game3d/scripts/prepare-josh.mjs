import {Matrix} from '@babylonjs/core/Maths/math.vector.js';
import {prepareNpc} from './prepare-npc.mjs';

// Same pinned MIT source and conversion as the other people; native Idle only.
await prepareNpc({revision:'2fd9ec82fbe1613d40ae38aadcca3f410725f740',source:'ethan_casual.glb',
  sourceHash:'88b282a080bc1d35d17f9b428afdd14404abda84e0f651424db4fa7e1dbb6ce5',
  identity:'coworker-josh-ethan',file:'josh.glb',reportDirectory:'josh',
  outfit:['Body','Hair','Top_shirt','Trousers','Shoes','Skin_shirt'],modify(doc){
    const root=doc.getRoot(),hair=root.listNodes().find(n=>n.getName()==='Hair').getMesh().listPrimitives()[0].getAttribute('POSITION');
    const values=hair.getArray();
    // Extend the back/nape of this separate source haircut, retaining its skin.
    for(let i=0;i<values.length;i+=3){
      const lower=Math.max(0,Math.min(1,(1.72-values[i+1])/.126));
      if(values[i+2]<.015)values[i+1]-=.06*lower;
      else if(Math.abs(values[i])>.065)values[i+1]-=.035*Math.max(0,Math.min(1,(1.76-values[i+1])/.10));
    }
    hair.setArray(values);
    for(const [name,color] of [['Top_shirt',[.22,.28,.21,1]],['Trousers',[.10,.13,.15,1]],['Shoes',[.045,.04,.035,1]]])
      root.listMaterials().find(m=>m.getName()===name).setBaseColorFactor(color);
    const positions=[],normals=[],uvs=[],indices=[];
    function tube(points,radius){
      const offset=positions.length/3,segments=points.length,facets=6;
      for(let i=0;i<segments;i++){
        const p=points[i],prev=points[(i+segments-1)%segments],next=points[(i+1)%segments];
        const dx=next[0]-prev[0],dy=next[1]-prev[1],length=Math.hypot(dx,dy)||1;
        for(let j=0;j<facets;j++){
          const a=j/facets*Math.PI*2,n=[dy/length*Math.cos(a),-dx/length*Math.cos(a),Math.sin(a)];
          positions.push(...p.map((v,k)=>v+n[k]*radius));normals.push(...n);uvs.push(i/segments,j/facets);
          const x=offset+i*facets+j,y=offset+((i+1)%segments)*facets+j,z=offset+((i+1)%segments)*facets+(j+1)%facets,w=offset+i*facets+(j+1)%facets;
          indices.push(x,z,y,x,w,z);
        }
      }
    }
    for(const cx of [-.035,.035])tube(Array.from({length:24},(_,i)=>{const a=i/24*Math.PI*2;return[cx+.031*Math.cos(a),1.699+.020*Math.sin(a),.142];}),.0024);
    // Bridge and temples use narrow closed loops; all frames share one material.
    tube([[-.006,1.703,.15],[.006,1.703,.15],[.006,1.706,.15],[-.006,1.706,.15]],.0015);
    for(const sign of [-1,1])tube([[sign*.067,1.703,.142],[sign*.089,1.703,-.045],[sign*.089,1.698,-.065],[sign*.067,1.698,.142]],.0018);
    const buffer=root.listBuffers()[0],accessor=(name,type,array)=>doc.createAccessor(name,buffer).setType(type).setArray(array);
    const frames=doc.createMaterial('Josh_glasses_frames').setBaseColorFactor([.022,.026,.029,1]).setMetallicFactor(.15).setRoughnessFactor(.5).setDoubleSided(true);
    const primitive=doc.createPrimitive().setAttribute('POSITION',accessor('glasses-position','VEC3',new Float32Array(positions)))
      .setAttribute('NORMAL',accessor('glasses-normal','VEC3',new Float32Array(normals)))
      .setAttribute('TEXCOORD_0',accessor('glasses-uv','VEC2',new Float32Array(uvs)))
      .setIndices(accessor('glasses-index','SCALAR',new Uint16Array(indices))).setMaterial(frames);
    const head=root.listNodes().find(n=>n.getName()==='mixamorig:Head');
    const glasses=doc.createNode('Josh_glasses').setMesh(doc.createMesh('Josh_glasses').addPrimitive(primitive));
    // Rest-space frames inherit the actual animated head joint, never float.
    glasses.setMatrix(Array.from(Matrix.FromArray(head.getWorldMatrix()).invert().asArray()));head.addChild(glasses);
  }});
