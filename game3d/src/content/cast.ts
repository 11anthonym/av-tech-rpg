// Role identities are stable across areas/saves. Counts are asset-specific,
// never a requirement that every person clone the technician's topology.
export interface CharacterSpec {identity:string;asset:string;meshes:number;joints:number;height:number}
export const characterCast={
  technician:{identity:'technician-andre-tee',asset:'technician.glb',meshes:5,joints:80,height:1.78},
  supervisor:{identity:'supervisor-marcus-formal',asset:'supervisor.glb',meshes:4,joints:80,height:1.84},
  josh:{identity:'coworker-josh-ethan',asset:'josh.glb',meshes:7,joints:80,height:1.91},
} as const;
export const joshPosition=[3.8,0,-5.4] as const;
