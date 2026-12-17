import { getCharacterFormGroups, getCharacterFaceUrl } from './characterForms';
import type {
  CharacterFromDB,
  CraftEssenceFromDB,
  CESlotKey,
  UserTeamDocument,
} from '../types/fgo';
import type { CEConditionRule, RecommendedCE } from './ceOptimizer';

export interface ComboMatchingServant {
  character: CharacterFromDB;
  formValue: string;
  formLabel: string;
  faceUrl: string;
  isSpecificForm: boolean; // true se apenas parte das formas do Servant ativar o combo
}

export interface ServantComboResult {
  id: string;
  ces: CraftEssenceFromDB[];
  totalBonus: number;
  servants: ComboMatchingServant[];
  subCombos?: ServantComboResult[]; // Combos menores contidos dentro deste combo maior
}

const MAIN_CE_SLOTS: CESlotKey[] = [
  'ceSlot1',
  'ceSlot2',
  'ceSlot3',
  'ceSlot4',
  'ceSlot5',
];

function extractCEConditions(ce: CraftEssenceFromDB): CEConditionRule[] {
  const raw = ce as Record<string, unknown>;
  const cond = raw.conditions;

  if (!cond) return [];
  if (Array.isArray(cond)) return cond as CEConditionRule[];

  if (typeof cond === 'string' && cond.trim() !== '') {
    try {
      const parsed = JSON.parse(cond);
      return Array.isArray(parsed) ? (parsed as CEConditionRule[]) : [];
    } catch {
      return [];
    }
  }

  return [];
}

function extractCEBonus(ce: CraftEssenceFromDB): number {
  const raw = ce as Record<string, unknown>;
  const value = raw.value ?? raw.bonus ?? 0;
  return typeof value === 'number' ? value : Number(value) || 0;
}

function extractTraitId(trait: unknown): string {
  if (typeof trait === 'string') return trait.trim();
  if (trait && typeof trait === 'object') {
    const obj = trait as Record<string, unknown>;
    const val = obj.trait_id ?? obj.id ?? obj.name ?? obj.trait ?? obj.label ?? obj.value ?? '';
    return String(val).trim();
  }
  return '';
}

function formMatchesRule(
  character: CharacterFromDB,
  formTraits: string[],
  rule: CEConditionRule
): boolean {
  if (rule.character_id !== undefined && String(character.id) === String(rule.character_id)) {
    return true;
  }

  if (rule.class && character.class.toLowerCase() === rule.class.toLowerCase()) {
    return true;
  }

  if (Array.isArray(rule.traits) && rule.traits.length > 0) {
    const traitSet = new Set(formTraits.map((t) => t.toLowerCase()));
    return rule.traits.every((req) => traitSet.has(String(req).trim().toLowerCase()));
  }

  return false;
}

function formMatchesCE(
  character: CharacterFromDB,
  formTraits: string[],
  ceConditions: CEConditionRule[]
): boolean {
  if (ceConditions.length === 0) return true;
  return ceConditions.some((rule) => formMatchesRule(character, formTraits, rule));
}

/**
 * Gera combinações de tamanho `size` sem repetir elementos.
 */
function generateCombinations<T>(items: T[], size: number): T[][] {
  const results: T[][] = [];

  function backtrack(start: number, current: T[]) {
    if (current.length === size) {
      results.push([...current]);
      return;
    }

    for (let i = start; i < items.length; i++) {
      current.push(items[i]);
      backtrack(i + 1, current);
      current.pop();
    }
  }

  backtrack(0, []);
  return results;
}

/**
 * Verifica se um combo tem classes exclusivas conflitantes (ex: Saber + Rider).
 */
function hasConflictingClassOnlyCEs(cesWithCond: { conditions: CEConditionRule[] }[]): boolean {
  const requiredClasses = new Set<string>();

  for (const item of cesWithCond) {
    const hasOnlyClassRules =
      item.conditions.length > 0 &&
      item.conditions.every((r) => Boolean(r.class) && !r.traits && !r.character_id);

    if (hasOnlyClassRules && item.conditions.length === 1 && item.conditions[0].class) {
      requiredClasses.add(item.conditions[0].class.toLowerCase());
      if (requiredClasses.size > 1) return true;
    }
  }

  return false;
}

/**
 * Calcula combos de CEs condicionais (fixadas + recomendadas) e busca Servants compatíveis.
 */
export function findServantCombos({
  craftEssences,
  recommendedCEs,
  availableCharacters,
  usedCharacterIds,
  teamDoc,
}: {
  craftEssences: CraftEssenceFromDB[];
  recommendedCEs: RecommendedCE[];
  availableCharacters: CharacterFromDB[];
  usedCharacterIds: string[];
  teamDoc: UserTeamDocument;
}): ServantComboResult[] {
  // 1. Limite máximo de cartas por combo (5 slots principais menos os travados como 'locked')
  const lockedCount = MAIN_CE_SLOTS.filter((slot) => teamDoc[slot][0] === 'locked').length;
  const maxComboSize = MAIN_CE_SLOTS.length - lockedCount;

  if (maxComboSize < 2) return [];

  // 2. Coleta CEs condicionais: as fixadas no time + as recomendadas (ignora Universais)
  const fixedCEIds = MAIN_CE_SLOTS.map((slot) => teamDoc[slot][0])
    .filter((v): v is string | number => v !== undefined && v !== 'locked')
    .map(String);

  const ceMap = new Map<string, CraftEssenceFromDB>();

  for (const ceId of fixedCEIds) {
    const found = craftEssences.find((c) => String(c.id) === ceId);
    if (found && extractCEConditions(found).length > 0) {
      ceMap.set(String(found.id), found);
    }
  }

  for (const rec of recommendedCEs) {
    if (!rec.isUniversal) {
      ceMap.set(String(rec.ce.id), rec.ce);
    }
  }

  const conditionalCEs = Array.from(ceMap.values()).map((ce) => ({
    ce,
    conditions: extractCEConditions(ce),
    bonus: extractCEBonus(ce),
  }));

  if (conditionalCEs.length < 2) return [];

  // 3. Filtra Servants elegíveis (fora da ban-list e que ainda não estão no time)
  const candidateCharacters = availableCharacters.filter(
    (char) => !usedCharacterIds.includes(String(char.id))
  );

  // Pré-calcula os grupos de forma de cada candidato para ficar instantâneo
  const candidatesWithForms = candidateCharacters.map((character) => {
    const groups = getCharacterFormGroups(character);
    return {
      character,
      forms: groups.map((g) => ({
        formValue: g.formValue,
        formLabel: g.label,
        traits: Array.isArray(g.activeTraits)
          ? g.activeTraits.map(extractTraitId).filter(Boolean)
          : [],
      })),
    };
  });

  // 4. Gera combinações de tamanho maxComboSize até 2
  const validCombos: ServantComboResult[] = [];
  const upperLimit = Math.min(maxComboSize, conditionalCEs.length);

  for (let size = upperLimit; size >= 2; size--) {
    const combos = generateCombinations(conditionalCEs, size);

    for (const combo of combos) {
      if (hasConflictingClassOnlyCEs(combo)) continue;

      const matchingServants: ComboMatchingServant[] = [];

      for (const candidate of candidatesWithForms) {
        const matchedForms = candidate.forms.filter((form) =>
          combo.every((item) =>
            formMatchesCE(candidate.character, form.traits, item.conditions)
          )
        );

        if (matchedForms.length > 0) {
          const bestForm = matchedForms[0];
          const isSpecificForm = matchedForms.length < candidate.forms.length;

          matchingServants.push({
            character: candidate.character,
            formValue: bestForm.formValue,
            formLabel: bestForm.formLabel,
            faceUrl: getCharacterFaceUrl(candidate.character.id, bestForm.formValue),
            isSpecificForm,
          });
        }
      }

      // Descarta combos com 0 Servants compatíveis
      if (matchingServants.length > 0) {
        const totalBonus = combo.reduce((sum, item) => sum + item.bonus, 0);
        validCombos.push({
          id: combo.map((c) => String(c.ce.id)).sort().join('_'),
          ces: combo.map((c) => c.ce),
          totalBonus,
          servants: matchingServants,
        });
      }
    }
  }

  // 5. Ordena: 1º mais CEs no combo, 2º mais Servants compatíveis
  validCombos.sort((a, b) => {
    if (b.ces.length !== a.ces.length) {
      return b.ces.length - a.ces.length;
    }
    return b.servants.length - a.servants.length;
  });

  // 6. Agrupa sub-combos (que são apenas partes de um combo maior) dentro do combo "pai"
  const groupedCombos: ServantComboResult[] = [];

  for (const combo of validCombos) {
    const comboCEIds = new Set(combo.ces.map((c) => String(c.id)));

    // Procura o primeiro combo maior que contenha TODAS as CEs deste combo
    const parent = groupedCombos.find(
      (g) =>
        g.ces.length > combo.ces.length &&
        Array.from(comboCEIds).every((id) =>
          g.ces.some((pc) => String(pc.id) === id)
        )
    );

    if (parent) {
      if (!parent.subCombos) parent.subCombos = [];
      parent.subCombos.push(combo);
    } else {
      groupedCombos.push({ ...combo, subCombos: [] });
    }
  }

  return groupedCombos;
}