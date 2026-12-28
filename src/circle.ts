export type Point = { x: number; y: number };

export type CircleCheck = {
  ok: boolean;
  cx: number;
  cy: number;
  wound: number;
  radiusCv: number;
  closed: boolean;
};

export function inspectCircle(points: Point[]): CircleCheck {
  const empty: CircleCheck = { ok: false, cx: 0, cy: 0, wound: 0, radiusCv: 1, closed: false };
  if (points.length < 18) return empty;

  let cx = 0;
  let cy = 0;
  for (const point of points) {
    cx += point.x;
    cy += point.y;
  }
  cx /= points.length;
  cy /= points.length;

  const radii = points.map((point) => Math.hypot(point.x - cx, point.y - cy));
  const meanRadius = radii.reduce((sum, radius) => sum + radius, 0) / radii.length;
  if (meanRadius < 28) return { ...empty, cx, cy };

  const variance = radii.reduce((sum, radius) => sum + (radius - meanRadius) ** 2, 0) / radii.length;
  const radiusCv = Math.sqrt(variance) / meanRadius;

  let wound = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a0 = Math.atan2(points[i - 1].y - cy, points[i - 1].x - cx);
    const a1 = Math.atan2(points[i].y - cy, points[i].x - cx);
    let delta = a1 - a0;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    wound += delta;
  }

  const first = points[0];
  const last = points[points.length - 1];
  const closed = Math.hypot(first.x - last.x, first.y - last.y) < meanRadius * 1.15;
  const ok = Math.abs(wound) > 5.76 && radiusCv < 0.35 && closed;
  return { ok, cx, cy, wound, radiusCv, closed };
}

export function isClosedCircle(points: Point[]): boolean {
  return inspectCircle(points).ok;
}