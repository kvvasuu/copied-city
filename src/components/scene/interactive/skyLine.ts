import { CylinderGeometry } from "three";
import { MeshBasicNodeMaterial } from "three/webgpu";

/** Of a line to the sky, so that the player finds what is under it. In meters. */
const RADIUS = 0.04;
const HEIGHT = 60;

export const lineGeometry = new CylinderGeometry(RADIUS, RADIUS, HEIGHT, 8, 1, true).translate(0, HEIGHT / 2, 0);
export const lineMaterial = new MeshBasicNodeMaterial({ color: "#ffb52e", fog: false });
