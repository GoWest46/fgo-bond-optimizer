export const GRAND_DUEL_CLASSES = [
  'Saber',
  'Archer',
  'Lancer',
  'Rider',
  'Caster',
  'Assassin',
  'Berserker',
  'Extra I',
  'Extra II',
  'Extra I & II',
] as const;

export type GrandDuelClass = (typeof GRAND_DUEL_CLASSES)[number];

export function normalizeClassName(cls: string): string {
  return cls.toLowerCase().replace(/[\s_-]+/g, '');
}

const EXTRA_I_CLASSES = ['Ruler', 'Avenger', 'Shielder', 'Moon Cancer'];
const EXTRA_II_CLASSES = ['Alter Ego', 'Pretender', 'Foreigner', 'Beast'];

export function getAllowedClassesForGrandDuel(selected: GrandDuelClass): string[] {
  if (selected === 'Extra I') return EXTRA_I_CLASSES;
  if (selected === 'Extra II') return EXTRA_II_CLASSES;
  if (selected === 'Extra I & II') return [...EXTRA_I_CLASSES, ...EXTRA_II_CLASSES];
  return [selected];
}

export function isClassAllowedInGrandDuel(
  servantClass: string,
  selected: GrandDuelClass
): boolean {
  const allowed = getAllowedClassesForGrandDuel(selected).map(normalizeClassName);
  return allowed.includes(normalizeClassName(servantClass));
}