export function citySlot(index: number, id: string): { x: number; z: number } {
  const golden = Math.PI * (3 - Math.sqrt(5));
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 33 + id.charCodeAt(i)) >>> 0;
  const jitter = ((hash % 1000) / 1000 - 0.5) * 1.6;
  const ring = Math.floor(index / 8);
  const radius = 16.5 + ring * 5.6 + (index % 8) * 0.35;
  const angle = index * golden + jitter * 0.08;
  return {
    x: Math.cos(angle) * radius + jitter,
    z: Math.sin(angle) * radius - jitter * 0.4,
  };
}