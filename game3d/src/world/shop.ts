import { contentIds } from "../content/ids.ts";
import type { ActionId, AreaId } from "../content/ids.ts";

export type Vec3 = readonly [number, number, number];
export interface PropDefinition {
  id: string;
  position: Vec3;
  size: Vec3;
  material: "concrete" | "wall" | "steel" | "wood" | "carton";
  solid: boolean;
}
export interface InteractionDefinition {
  id: string;
  actionId: ActionId;
  anchor: Vec3;
  meshId: string;
  radius: number;
  priority: number;
  minApproachZ?: number;
}
export interface AreaDefinition {
  id: AreaId;
  label: string;
  spawn: Vec3;
  props: PropDefinition[];
  interactions: InteractionDefinition[];
}

export const shop: AreaDefinition = {
  id: contentIds.area,
  label: "Trunkslammer Shop",
  spawn: [0, 0.92, -4],
  props: [
    { id: "floor", position: [0, -0.1, 1], size: [18, 0.2, 16], material: "concrete", solid: true },
    { id: "wall-back", position: [0, 1.6, 9], size: [18, 3.2, 0.25], material: "wall", solid: true },
    { id: "wall-front", position: [0, 1.6, -7], size: [18, 3.2, 0.25], material: "wall", solid: true },
    { id: "wall-left", position: [-9, 1.6, 1], size: [0.25, 3.2, 16], material: "wall", solid: true },
    { id: "wall-right", position: [9, 1.6, 1], size: [0.25, 3.2, 16], material: "wall", solid: true },
    { id: "workbench", position: [0, 0.5, 0], size: [3, 1, 1], material: "wood", solid: true },
    { id: "staging", position: [-5.5, 1, 5], size: [3, 2, 0.8], material: "steel", solid: true },
    { id: "staging-cartons", position: [-5.5, 2.25, 5], size: [2.5, 0.5, 0.6], material: "carton", solid: false },
    { id: "supply-counter", position: [-5.5, 0.6, -2], size: [2.5, 1.2, 1], material: "wood", solid: true },
    { id: "supervisor", position: [-5, .9, -1], size: [.6, 1.8, .6], material: "steel", solid: true },
    { id: 'josh', position: [3.8,.955,-5.4],size:[.6,1.91,.6],material:'steel',solid:true },
    { id: "equipment-racks", position: [-0.85, 1, 7.9], size: [1.5, 2, 0.9], material: "steel", solid: true },
    { id: "display-cart", position: [-4.2, 0.95, 1.6], size: [1.25, 1.9, 0.7], material: "steel", solid: true },
    { id: contentIds.vehicle, position: [5.8, 1.1, 4], size: [2.2, 2.2, 4.8], material: "steel", solid: true },
    { id: 'driver-door', position:[7.3,1,4],size:[.1,.1,.1],material:'steel',solid:false },
  ],
  interactions: [{ id: "shop.workbench", actionId: "shop.inspect-workbench", anchor: [0, 1.05, -0.55],
    meshId: "workbench", radius: 2.1, priority: 1 },
    { id: "shop.supervisor", actionId: "shop.brief-supervisor", anchor: [-5.5, 1.15, -2.55], meshId: "supply-counter", radius: 1.8, priority: 2 },
    { id: "shop.staging", actionId: "shop.pickup-equipment", anchor: [-5.5, 1, 4.54], meshId: "staging", radius: 2.1, priority: 2 },
    { id: "shop.van3", actionId: "shop.load-van", anchor: [5.8, 1.1, 6.6], meshId: "van3", radius: 2.1, priority: 2, minApproachZ: 6.7 },
    { id:'shop.departure',actionId:'shop.choose-route',anchor:[7.3,1.1,4],meshId:'driver-door',radius:1.5,priority:2 },
    { id:'shop.josh',actionId:'shop.talk-josh',anchor:[3.8,1,-4.85],meshId:'josh',radius:1.6,priority:2 }],
};

export function isSafePosition(position: Vec3, area:AreaDefinition=shop): boolean {
  const floor = area.props.find(prop => prop.id === "floor")!;
  return position.every(Number.isFinite)
    && Math.abs(position[0] - floor.position[0]) <= floor.size[0] / 2
    && Math.abs(position[2] - floor.position[2]) <= floor.size[2] / 2
    && position[1] >= 0.85 && position[1] <= 2
    && !area.props.some(prop => prop.solid && prop.id !== "floor" &&
      // Babylon swept collision can settle ~2cm inside its nominal 0.3m
      // radius at walking speed. Accept those real resting points on reload.
      Math.abs(position[0] - prop.position[0]) < prop.size[0] / 2 + 0.27 &&
      Math.abs(position[2] - prop.position[2]) < prop.size[2] / 2 + 0.27);
}
