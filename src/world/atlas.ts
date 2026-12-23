import { ROOMS, type RoomId } from './rooms';

export interface Placement {
  /** Canto da sala no mapa, em blocos. */
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Ligação por porta, desenhada como uma linha entre as salas. */
export interface Link {
  rooms: [RoomId, RoomId];
  from: { x: number; y: number };
  to: { x: number; y: number };
}

const START: RoomId = 'orla';
const DOOR_GAP = 4;

const sizeOf = (id: RoomId) => ({ width: ROOMS[id].map[0].length, height: ROOMS[id].map.length });

/**
 * Encaixa as salas umas nas outras a partir das saídas. O Avesso dobra a geografia:
 * uma saída que chega pelo mesmo lado de onde saiu não diz onde a sala fica, e é ignorada.
 */
function placeRooms(): Map<RoomId, Placement> {
  const placed = new Map<RoomId, Placement>([[START, { x: 0, y: 0, ...sizeOf(START) }]]);
  const doors: RoomId[] = [];
  const queue: RoomId[] = [START];
  for (let id = queue.shift() ?? doors.shift(); id; id = queue.shift() ?? doors.shift()) {
    const here = placed.get(id)!;
    for (const { side, rows, to, arrive } of ROOMS[id].exits) {
      const size = sizeOf(to);
      const folded = side === 'left' ? arrive.col < 4 : arrive.col > size.width - 5;
      if (placed.has(to) || folded) continue;
      placed.set(to, { x: side === 'left' ? here.x - size.width : here.x + here.width, y: here.y + rows[1] - arrive.row, ...size });
      queue.push(to);
    }
    // As salas atrás de portas ficam para depois, acima da porta.
    const { door } = ROOMS[id];
    if (door && !placed.has(door.to) && ROOMS[door.to].exits.length === 0) {
      const size = sizeOf(door.to);
      placed.set(door.to, { x: here.x + doorColumn(id) - Math.floor(size.width / 2), y: here.y - size.height - DOOR_GAP, ...size });
      doors.push(door.to);
    }
  }
  return placed;
}

function doorColumn(id: RoomId): number {
  return Math.max(0, ...ROOMS[id].map.map((line) => line.search(/[BKu]/)));
}

export const PLACEMENTS: ReadonlyMap<RoomId, Placement> = placeRooms();

export const LINKS: Link[] = [...PLACEMENTS].flatMap(([id, { x, y }]): Link[] => {
  const { door } = ROOMS[id];
  const target = door && ROOMS[door.to].exits.length === 0 ? PLACEMENTS.get(door.to) : undefined;
  if (!door || !target) return [];
  const column = x + doorColumn(id);
  return [{ rooms: [id, door.to], from: { x: column, y: y + 1 }, to: { x: column, y: target.y + target.height } }];
});
