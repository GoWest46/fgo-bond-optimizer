import type { CharacterForm, CharacterFromDB, CharacterTrait, FormOptionGroup } from '../types/fgo';

function formatContextDisplayName(ctx: string): string {
  if (ctx === '0') return 'Ascension 1';
  if (ctx === '1') return 'Ascension 2';
  if (ctx === '2') return 'Ascension 3';
  if (ctx.startsWith('costume')) return 'Costume';
  return ctx;
}

function formatMergedLabel(contexts: string[]): string {
  const ascNumbers: string[] = [];
  const otherLabels: string[] = [];

  for (const ctx of contexts) {
    if (ctx === '0') ascNumbers.push('1');
    else if (ctx === '1') ascNumbers.push('2');
    else if (ctx === '2') ascNumbers.push('3');
    else otherLabels.push(formatContextDisplayName(ctx));
  }

  const uniqueOthers = Array.from(new Set(otherLabels));
  const items: string[] = [];

  if (ascNumbers.length > 0) {
    items.push(`Ascension ${ascNumbers.join(', ')}`);
  }

  items.push(...uniqueOthers);

  if (items.length === 0) return 'Any Form';
  if (items.length === 1) return items[0];

  const last = items[items.length - 1];
  const rest = items.slice(0, -1).join(', ');
  return `${rest} and ${last}`;
}

export function getCharacterFormGroups(character: CharacterFromDB): FormOptionGroup[] {
  const traits = character.traits || [];
  const commonTraits = traits.filter((t) => t.context === 'common');
  const specificTraits = traits.filter((t) => t.context !== 'common');

  // Quando só existem traits 'common', retorna 1 opção única travada como ativa ("Any Form", form: '0')
  if (specificTraits.length === 0) {
    return [
      {
        formValue: '0',
        label: 'Any Form',
        activeTraits: commonTraits,
      },
    ];
  }

  const specificContexts = Array.from(new Set(specificTraits.map((t) => t.context)));
  const costumeContexts = specificContexts.filter((c) => c.startsWith('costume')).sort();

  const candidateContexts = ['0', '1', '2', ...costumeContexts];

  const groupsMap = new Map<
    string,
    { contexts: string[]; activeTraits: CharacterTrait[] }
  >();

  for (const ctx of candidateContexts) {
    const ctxTraits = specificTraits.filter((t) => t.context === ctx);
    const activeTraits = [...commonTraits, ...ctxTraits];

    const signature = activeTraits
      .map((t) => t.id)
      .sort()
      .join('|');

    if (!groupsMap.has(signature)) {
      groupsMap.set(signature, {
        contexts: [ctx],
        activeTraits,
      });
    } else {
      groupsMap.get(signature)!.contexts.push(ctx);
    }
  }

  return Array.from(groupsMap.values()).map((group) => ({
    formValue: group.contexts[0],
    label: formatMergedLabel(group.contexts),
    activeTraits: group.activeTraits,
  }));
}

export function getCharacterFaceUrl(characterId: string, form: CharacterForm = '0'): string {
  const baseUrl = 'https://static.atlasacademy.io/JP/Faces/f_';

  if (form.startsWith('costume:')) {
    const costumeId = form.slice('costume:'.length);
    return `${baseUrl}${costumeId}.png`;
  }

  return `${baseUrl}${characterId}${form}.png`;
}