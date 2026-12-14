export type Rep = {
  id: string;
  brand: string;
  model: string;
  reference: string;
  movement: string;
  movementType: 'clone' | 'asian' | 'miyota' | 'quartz' | 'other';
  factory: string;
  rank: number;
  tier: 'nwbig' | 'super' | 'standard';
  note: string | null;
};
