export type TitlePresetSource = 'default' | 'user' | 'auto';

export interface TitlePreset {
  id: string;
  name: string;
  defaultLabelId?: string;
  position: number;
  source: TitlePresetSource;
  createdAt: string;
  updatedAt: string;
}

export interface TitleUsage {
  id: string;
  original: string;
  useCount: number;
  lastUsedAt: string;
  suppressed?: boolean;
}
