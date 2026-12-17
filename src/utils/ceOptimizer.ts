import type {
  CraftEssenceFromDB,
  ServantSlotKey,
  UserTeamDocument,
} from '../types/fgo';

export interface CEConditionRule {
  traits?: string[];
  class?: string;
  character_id?: number | string;
}

export interface TeamServantInfo {
  id: string;
  name: string;
  class: string;
  traits: string[];
}

export interface RecommendedCE {
  ce: CraftEssenceFromDB;
  bonusPerServant: number;
  score: number;              // Pontuação total (ex: bonus * 5 ou bonus * qtdCompatíveis)
  isUniversal: boolean;       // true se conditions for null/vazio
  requiredTraits: string[];   // Rótulos resumidos das condições para exibir na UI
  affectedServants: string[]; // Nomes dos Servants que receberam o bônus
}

const PLAYER_SERVANT_SLOTS: Exclude<ServantSlotKey, 'sSlot3'>[] = [
  'sSlot1',
  'sSlot2',
  'sSlot4',
  'sSlot5',
  'sSlot6',
];

/**
 * Converte um CharacterTrait (string ou objeto) para o ID/nome da trait em string.
 */
function extractTraitValue(trait: unknown): string {
  if (typeof trait === 'string') return trait.trim();
  if (trait && typeof trait === 'object') {
    const obj = trait as Record<string, unknown>;
    const val = obj.trait_id ?? obj.id ?? obj.name ?? obj.trait ?? obj.label ?? obj.value ?? '';
    return String(val).trim();
  }
  return '';
}

/**
 * Extrai o valor de bônus da CE (coluna `value` no Supabase).
 */
function extractCEBonus(ce: CraftEssenceFromDB): number {
  const raw = ce as Record<string, unknown>;
  const value = raw.value ?? raw.bonus ?? 0;
  return typeof value === 'number' ? value : Number(value) || 0;
}

/**
 * Extrai o array de condições da coluna `conditions` (jsonb).
 * Se retornar [], a CE é Universal.
 */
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

/**
 * Verifica se um Servant atende a uma regra individual de `conditions`.
 */
function servantMatchesRule(servant: TeamServantInfo, rule: CEConditionRule): boolean {
  // 1. Regra por character_id
  if (rule.character_id !== undefined && String(servant.id) === String(rule.character_id)) {
    return true;
  }

  // 2. Regra por classe
  if (rule.class && servant.class.toLowerCase() === rule.class.toLowerCase()) {
    return true;
  }

  // 3. Regra por traits (o Servant deve ter todas as traits listadas dentro do mesmo objeto)
  if (Array.isArray(rule.traits) && rule.traits.length > 0) {
    const servantTraitSet = new Set(servant.traits.map((t) => t.toLowerCase()));
    return rule.traits.every((reqTrait) =>
      servantTraitSet.has(String(reqTrait).trim().toLowerCase())
    );
  }

  return false;
}

/**
 * Gera um texto legível para cada regra da CE (ex: "Saber", "Trait 0300 & 0303", "ID 2801200").
 */
function formatConditionLabels(conditions: CEConditionRule[]): string[] {
  return conditions.map((rule) => {
    if (rule.class) return rule.class;
    if (rule.character_id !== undefined) return `Servant #${rule.character_id}`;
    if (Array.isArray(rule.traits) && rule.traits.length > 0) {
      return rule.traits.join(' & ');
    }
    return '';
  }).filter(Boolean);
}

/**
 * Extrai os Servants atualmente preenchidos na ficha do usuário (ignorando Support e slots vazios).
 */
export function getActiveTeamServants(teamDoc: UserTeamDocument): TeamServantInfo[] {
  const result: TeamServantInfo[] = [];

  for (const slotKey of PLAYER_SERVANT_SLOTS) {
    const char = teamDoc[slotKey].char;
    if (char) {
      result.push({
        id: String(char.id),
        name: char.name,
        class: char.class,
        traits: Array.isArray(char.traits)
          ? char.traits.map(extractTraitValue).filter(Boolean)
          : [],
      });
    }
  }

  return result;
}

/**
 * Algoritmo de recomendação de CEs baseado no time atual.
 */
export function recommendCEsForTeam({
  craftEssences,
  teamDoc,
  usedCEIds,
  bannedCEIds = [],
}: {
  craftEssences: CraftEssenceFromDB[];
  teamDoc: UserTeamDocument;
  usedCEIds: string[];
  bannedCEIds?: string[];
}): RecommendedCE[] {
  const teamServants = getActiveTeamServants(teamDoc);

  if (teamServants.length === 0) return [];

  const eligibleCEs = craftEssences.filter((ce) => {
    const ceId = String(ce.id);
    if (usedCEIds.includes(ceId)) return false;
    if (bannedCEIds.includes(ceId)) return false;
    return true;
  });

  const rankedCEs: RecommendedCE[] = eligibleCEs
    .map((ce) => {
      const bonusPerServant = extractCEBonus(ce);
      const conditions = extractCEConditions(ce);

      // 1. CE Universal (conditions NULL ou []): bônus * 5
      if (conditions.length === 0) {
        return {
          ce,
          bonusPerServant,
          score: bonusPerServant * 5,
          isUniversal: true,
          requiredTraits: [],
          affectedServants: teamServants.map((s) => s.name),
        };
      }

      // 2. CE Condicional: faz o "cara crachá" em cada Servant do time
      const affectedServants: string[] = [];

      for (const servant of teamServants) {
        const meetsAnyRule = conditions.some((rule) =>
          servantMatchesRule(servant, rule)
        );
        if (meetsAnyRule) {
          affectedServants.push(servant.name);
        }
      }

      return {
        ce,
        bonusPerServant,
        score: affectedServants.length * bonusPerServant,
        isUniversal: false,
        requiredTraits: formatConditionLabels(conditions),
        affectedServants,
      };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return rankedCEs;
}