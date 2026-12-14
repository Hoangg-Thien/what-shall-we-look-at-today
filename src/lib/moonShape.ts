/**
 * SVG path of the lit part of a disc of radius r centred on 0,0, lit on the
 * right (waxing). `illumination` is the lit fraction 0–1.
 */
export function litPath(illumination: number, r: number): string {
  const k = Math.max(0, Math.min(1, illumination))
  const rx = Math.abs(1 - 2 * k) * r
  const sweep = k < 0.5 ? 0 : 1
  return `M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} A ${rx} ${r} 0 0 ${sweep} 0 ${-r} Z`
}
