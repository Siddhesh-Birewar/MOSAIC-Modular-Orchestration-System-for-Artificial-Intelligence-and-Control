export type WorkspaceAppearance = {
  ambient: boolean
  blur: 'subtle' | 'soft' | 'diffuse'
  glass: 'clear' | 'balanced' | 'dense'
  accent: 'lavender' | 'rose' | 'silver'
}

export const APPEARANCE_KEY = 'mosaic-obsidian-appearance'

export const DEFAULT_APPEARANCE: WorkspaceAppearance = {
  ambient: true,
  blur: 'soft',
  glass: 'balanced',
  accent: 'lavender',
}

export function readWorkspaceAppearance(raw: string | null): WorkspaceAppearance {
  if (!raw) return DEFAULT_APPEARANCE
  try {
    const value: unknown = JSON.parse(raw)
    if (!value || typeof value !== 'object') return DEFAULT_APPEARANCE
    const { ambient, blur, glass, accent } = value as Partial<WorkspaceAppearance>
    return {
      ambient: typeof ambient === 'boolean' ? ambient : DEFAULT_APPEARANCE.ambient,
      blur: blur === 'subtle' || blur === 'diffuse' ? blur : DEFAULT_APPEARANCE.blur,
      glass: glass === 'clear' || glass === 'dense' ? glass : DEFAULT_APPEARANCE.glass,
      accent: accent === 'rose' || accent === 'silver' ? accent : DEFAULT_APPEARANCE.accent,
    }
  } catch {
    return DEFAULT_APPEARANCE
  }
}
