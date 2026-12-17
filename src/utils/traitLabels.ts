const TRAIT_ID_MAP: Record<string, string> = {
  // Alinhamentos (ex.: 0300 = Lawful, 0303 = Good, etc.)
  '0002': 'Female',
  '0203': 'Star',
  '0300': 'Lawful',
  '0301': 'Chaotic',
  '0302': 'Neutral',
  '0303': 'Good',
  '0304': 'Evil',
  '0305': 'Balanced',
  '0306': 'Madness',
  '0307': 'Summer',
  '2654': 'Living Human',
  '2780': 'Has Costume',
  '2821': 'Has Animal Characteristics',
  '2858': 'Standard Class',
  '2883': 'Fate/Stay Night',
};

export function formatTraitLabel(rawTrait: string): string {
  const trimmed = rawTrait.trim();
  if (TRAIT_ID_MAP[trimmed]) return TRAIT_ID_MAP[trimmed];

  // Fallback automático: remove sufixos técnicos como "Alignment" e separa CamelCase
  return trimmed
    .replace(/Alignment$/i, '')
    .replace(/Attribute$/i, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();
}

export function formatConditionLabel(
  requiredTraits: string[],
  isUniversal: boolean
): string {
  if (isUniversal) return 'Universal';
  return requiredTraits
    .map((part) => {
      // Suporta strings que já venham com "&" (ex.: "0300 & 0303")
      if (part.includes('&')) {
        return part
          .split('&')
          .map((t) => formatTraitLabel(t))
          .join(' & ');
      }
      return formatTraitLabel(part);
    })
    .join(' or ');
}