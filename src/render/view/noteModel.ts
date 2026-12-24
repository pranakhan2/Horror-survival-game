/**
 * Readable scraps have no model in the library, so the view draws its own: a page
 * pinned to a leaning stake outdoors, or lying on a low stool indoors.
 */
import * as THREE from 'three';
import { PALETTE } from '../palette';

function paintedBox(width: number, height: number, depth: number, hex: number): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color: hex, flatShading: true }),
  );
}

export function createNoteModel(isIndoors: boolean): THREE.Object3D {
  const note = new THREE.Group();
  const page = paintedBox(0.26, 0.012, 0.34, PALETTE.birchBark);
  if (isIndoors) {
    const seat = paintedBox(0.46, 0.06, 0.46, PALETTE.woodPale);
    seat.position.y = 0.42;
    note.add(seat);
    for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]] as const) {
      const leg = paintedBox(0.06, 0.4, 0.06, PALETTE.woodDark);
      leg.position.set(x, 0.2, z);
      note.add(leg);
    }
    page.position.y = 0.457;
    page.rotation.y = 0.35;
  } else {
    const stake = paintedBox(0.09, 0.95, 0.09, PALETTE.woodWeathered);
    stake.position.y = 0.45;
    stake.rotation.z = 0.07;
    const board = paintedBox(0.4, 0.44, 0.05, PALETTE.woodDark);
    board.position.set(-0.05, 0.8, 0.05);
    note.add(stake, board);
    page.rotation.x = Math.PI / 2;
    page.rotation.y = 0.06;
    page.position.set(-0.05, 0.8, 0.085);
  }
  note.add(page);
  return note;
}
