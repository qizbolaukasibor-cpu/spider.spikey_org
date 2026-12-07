import { CityCollider } from '../types/spider3d';

export interface RoadCorridorSpec {
  id: string;
  name: string;
  axis: 'x' | 'z';
  center: number; // X coordinate if axis === 'z', Z coordinate if axis === 'x'
  width: number;
  minSpan: number; // min Z if axis === 'z', min X if axis === 'x'
  maxSpan: number; // max Z if axis === 'z', max X if axis === 'x'
}

export interface TrafficLaneSpec {
  laneId: string;
  corridorId: string;
  axis: 'x' | 'z';
  dir: 1 | -1;
  laneCoord: number; // Fixed X (when axis==='z') or fixed Z (when axis==='x')
  minPos: number;
  maxPos: number;
}

export interface TrafficVehicleState {
  id: string;
  laneId: string;
  axis: 'x' | 'z';
  dir: 1 | -1;
  laneCoord: number;
  pos: number; // Z if axis==='z', X if axis==='x'
  minPos: number;
  maxPos: number;
  baseSpeed: number;
  speed: number;
}

/**
 * Exact Manhattan paved road geometry matching worldBuilder.ts roads.
 * Every street stops cleanly clear of One World Trade Center (x=0, z=-98),
 * Boss Arena (x=0, z=108), Central Park (x=38..94, z=-90..12), and Hudson Harbor (x<-41).
 */
export const NYC_ROAD_CORRIDORS: RoadCorridorSpec[] = [
  {
    id: 'fifth_ave',
    name: '5th Avenue',
    axis: 'z',
    center: 0,
    width: 14,
    minSpan: -82,
    maxSpan: 72,
  },
  {
    id: 'west_st',
    name: 'West Street (11th Ave)',
    axis: 'z',
    center: -37,
    width: 10,
    minSpan: -140,
    maxSpan: 112,
  },
  {
    id: 'park_ave',
    name: 'Park Avenue',
    axis: 'z',
    center: 35,
    width: 10,
    minSpan: -140,
    maxSpan: 112,
  },
  {
    id: 'street_42nd',
    name: '42nd Street (Times Square)',
    axis: 'x',
    center: 0,
    width: 14,
    minSpan: -37,
    maxSpan: 35,
  },
  {
    id: 'street_34th',
    name: '34th Street (Herald Sq)',
    axis: 'x',
    center: -24,
    width: 10,
    minSpan: -37,
    maxSpan: 35,
  },
  {
    id: 'street_57th',
    name: '57th Street',
    axis: 'x',
    center: -56,
    width: 10,
    minSpan: -37,
    maxSpan: 35,
  },
  {
    id: 'canal_st',
    name: 'Canal Street',
    axis: 'x',
    center: 40,
    width: 12,
    minSpan: -37,
    maxSpan: 104,
  },
];

// Right-hand traffic lanes positioned strictly inside paved asphalt bands (±2.6m..±3.2m from centerline)
export const NYC_TRAFFIC_LANES: TrafficLaneSpec[] = [
  // 5th Avenue (Northbound -Z on East lane +3.2, Southbound +Z on West lane -3.2)
  { laneId: '5th_nb', corridorId: 'fifth_ave', axis: 'z', dir: -1, laneCoord: 3.2, minPos: -76, maxPos: 64 },
  { laneId: '5th_sb', corridorId: 'fifth_ave', axis: 'z', dir: 1, laneCoord: -3.2, minPos: -76, maxPos: 64 },

  // West Street (Hudson waterfront boulevard)
  { laneId: 'west_nb', corridorId: 'west_st', axis: 'z', dir: -1, laneCoord: -37 + 2.5, minPos: -130, maxPos: 104 },
  { laneId: 'west_sb', corridorId: 'west_st', axis: 'z', dir: 1, laneCoord: -37 - 2.5, minPos: -130, maxPos: 104 },

  // Park Avenue (Alongside Central Park)
  { laneId: 'park_nb', corridorId: 'park_ave', axis: 'z', dir: -1, laneCoord: 35 + 2.5, minPos: -130, maxPos: 104 },
  { laneId: 'park_sb', corridorId: 'park_ave', axis: 'z', dir: 1, laneCoord: 35 - 2.5, minPos: -130, maxPos: 104 },

  // 42nd Street East-West (Times Square)
  { laneId: '42nd_eb', corridorId: 'street_42nd', axis: 'x', dir: 1, laneCoord: 3.2, minPos: -32, maxPos: 30 },
  { laneId: '42nd_wb', corridorId: 'street_42nd', axis: 'x', dir: -1, laneCoord: -3.2, minPos: -32, maxPos: 30 },

  // 34th Street East-West
  { laneId: '34th_eb', corridorId: 'street_34th', axis: 'x', dir: 1, laneCoord: -24 + 2.4, minPos: -32, maxPos: 30 },
  { laneId: '34th_wb', corridorId: 'street_34th', axis: 'x', dir: -1, laneCoord: -24 - 2.4, minPos: -32, maxPos: 30 },

  // 57th Street East-West
  { laneId: '57th_eb', corridorId: 'street_57th', axis: 'x', dir: 1, laneCoord: -56 + 2.4, minPos: -32, maxPos: 30 },
  { laneId: '57th_wb', corridorId: 'street_57th', axis: 'x', dir: -1, laneCoord: -56 - 2.4, minPos: -32, maxPos: 30 },

  // Canal Street East-West
  { laneId: 'canal_eb', corridorId: 'canal_st', axis: 'x', dir: 1, laneCoord: 40 + 2.8, minPos: -32, maxPos: 96 },
  { laneId: 'canal_wb', corridorId: 'canal_st', axis: 'x', dir: -1, laneCoord: 40 - 2.8, minPos: -32, maxPos: 96 },
];

export const NYC_LANE_BY_ID: Record<string, TrafficLaneSpec> = Object.fromEntries(
  NYC_TRAFFIC_LANES.map((l) => [l.laneId, l])
);

export function isPointOnNycRoad(x: number, z: number, margin = 0.5): boolean {
  for (const r of NYC_ROAD_CORRIDORS) {
    const halfW = r.width * 0.5 - margin;
    if (r.axis === 'z') {
      if (Math.abs(x - r.center) <= halfW && z >= r.minSpan + margin && z <= r.maxSpan - margin) {
        return true;
      }
    } else {
      if (Math.abs(z - r.center) <= halfW && x >= r.minSpan + margin && x <= r.maxSpan - margin) {
        return true;
      }
    }
  }
  return false;
}

export function getTrafficVehicleWorldXY(v: TrafficVehicleState): { x: number; z: number } {
  return v.axis === 'z' ? { x: v.laneCoord, z: v.pos } : { x: v.pos, z: v.laneCoord };
}

export function doesTrafficVehicleHitBuilding(
  x: number,
  z: number,
  colliders: CityCollider[],
  padding = 1.1
): boolean {
  for (const c of colliders) {
    if (c.disabled || c.h <= 0.6) continue;
    // Allow bridges over water (vehicles driving underneath/on street shouldn't clip deck overhead)
    if (c.kind === 'bridge' || c.kind === 'platform') continue;
    const hw = c.w * 0.5 + padding;
    const hd = c.d * 0.5 + padding;
    if (Math.abs(x - c.x) < hw && Math.abs(z - c.z) < hd) {
      return true;
    }
  }
  return false;
}

/**
 * Advances all vehicles strictly along their straight paved lane without sideways drift
 * and maintains safe following spacing so vehicles never overlap one another.
 */
export function stepNycTrafficVehicles(
  vehicles: TrafficVehicleState[],
  dt: number,
  minHeadway = 10.5
): void {
  const clampedDt = Math.min(0.1, Math.max(0, dt));
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    const span = Math.max(10, v.maxPos - v.minPos);
    let targetSpeed = v.baseSpeed;

    // Check closest ahead vehicle in the exact same lane
    for (let j = 0; j < vehicles.length; j++) {
      if (i === j) continue;
      const other = vehicles[j];
      if (other.laneId !== v.laneId) continue;
      let distAhead = (other.pos - v.pos) * v.dir;
      if (distAhead < 0) distAhead += span;
      if (distAhead > 0.1 && distAhead < minHeadway) {
        targetSpeed = Math.min(targetSpeed, other.speed * Math.max(0.15, (distAhead - 4.2) / minHeadway));
      }
    }

    v.speed += (targetSpeed - v.speed) * Math.min(1, clampedDt * 5);
    v.pos += v.dir * v.speed * clampedDt;

    if (v.dir === 1 && v.pos > v.maxPos) {
      v.pos = v.minPos + (v.pos - v.maxPos);
    } else if (v.dir === -1 && v.pos < v.minPos) {
      v.pos = v.maxPos - (v.minPos - v.pos);
    }
  }
}
