export type EventServer = 'JP' | 'NA';

export interface EventBonusGroup {
  bonus: number; // ex: 50, 30, 20
  label?: string; // opcional, ex: "50% Bonus"
  servantIds: string[]; // IDs dos Servants no Supabase
}

export const EVENT_BONUS_BY_SERVER: Record<EventServer, EventBonusGroup[]> = {
  JP: [
    {
      bonus: 50,
      servantIds: [
        // Exemplo: '2801200',
      ],
    },
    {
      bonus: 20,
      servantIds: [
        '204000','204600', '603200', '104800', '203900', '302600', '402200', '405300', '505000', '900700', '2800800', '103100', '203200', '202200', '703000', '900200', '900100', '2501600', '2800900'
        // Exemplo: '900100',
      ],
    },
  ],
  NA: [
    {
      bonus: 50,
      servantIds: [
        // Exemplo: '900100',
      ],
    },
    {
      bonus: 20,
      servantIds: [
        // Exemplo: '100100',
      ],
    },
  ],
};

/**
 * Retorna o valor de bônus (ex: 50, 20) de um Servant no servidor selecionado,
 * ou null se ele não tiver bônus no evento atual.
 */
export function getServantEventBonus(
  characterId: string | number,
  server: EventServer
): number | null {
  const idStr = String(characterId);
  const groups = EVENT_BONUS_BY_SERVER[server] ?? [];

  for (const group of groups) {
    if (group.servantIds.map(String).includes(idStr)) {
      return group.bonus;
    }
  }

  return null;
}