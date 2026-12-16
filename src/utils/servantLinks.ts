/**
 * Grupos de IDs de Servants que compartilham obrigatoriamente o mesmo estado na Servant Pool
 * (ex: personagens "2 em 1" como François e Francesca).
 * Basta adicionar um array com os IDs vinculados: ['id_francois', 'id_francesca']
 */
export const LINKED_SERVANT_GROUPS: string[][] = [
  // Exemplo futuro: ['2801500', '2801600'],
];

/**
 * Retorna o próprio ID + todos os IDs vinculados a ele em LINKED_SERVANT_GROUPS.
 */
export function getLinkedServantIds(servantId: string): string[] {
  const group = LINKED_SERVANT_GROUPS.find((ids) => ids.includes(servantId));
  return group ? group : [servantId];
}