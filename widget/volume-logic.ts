export function parseLevel(output: string): number {
  const match = output.match(/Volume:\s*([\d.]+)/)
  if (!match) return 0
  const value = parseFloat(match[1])
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}

export function isMuted(output: string): boolean {
  return output.includes("[MUTED]")
}

export function isRounded(level: number, threshold: number): boolean {
  return level > threshold
}

export function fillHeightFor(level: number, height: number): number {
  return Math.round(level * height)
}

export function ease(current: number, target: number, speed: number): number {
  return current + (target - current) * speed
}

export function settled(current: number, target: number, tolerance: number): boolean {
  return Math.abs(target - current) < tolerance
}
