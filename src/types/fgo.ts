export interface CharacterTrait {
  id: string;
  name: string;
  context: string;
}

export interface CharacterFromDB {
  id: string;
  name: string;
  cost: number;
  class: string;
  traits: CharacterTrait[];
}

export interface CraftEssenceFromDB {
  id: string | number;
  name: string;
  cost?: number;
  [key: string]: unknown;
}

// '0' = Ascension 1 (default), '1' = Ascension 2, '2' = Ascension 3, ou 'costume:...'
export type CharacterForm = '0' | '1' | '2' | (string & {});

export interface FormOptionGroup {
  /** Valor de menor prioridade do grupo que será salvo em `form` na ficha (ex: '0' ou 'costume:3013300') */
  formValue: CharacterForm;
  /** Rótulo fundido exibido ao lado do switch (ex: "Ascension 1 e 2, Costume") */
  label: string;
  /** Traits ativas especificamente nesta forma (common + traits deste contexto) */
  activeTraits: CharacterTrait[];
}

export interface PartyCharacterData {
  name: string;
  id: string;
  class: string;
  form: CharacterForm;
  traits: CharacterTrait[];
}

export type ServantSlotKey = 'sSlot1' | 'sSlot2' | 'sSlot3' | 'sSlot4' | 'sSlot5' | 'sSlot6';
export type CESlotKey = 'ceSlot1' | 'ceSlot2' | 'ceSlot3' | 'ceSlot4' | 'ceSlot5' | 'ceSlotG';
export type LockedCEValue =
  | 'locked'
  | 'locked:12'
  | 'locked:9'
  | 'locked:5'
  | 'locked:3';

export type CESlotValue = [LockedCEValue] | [string | number] | [];

export const LOCK_CE_OPTIONS: {
  value: LockedCEValue;
  label: string;
  shortLabel: string;
  cost: number;
}[] = [
  { value: 'locked:12', label: 'Lock this Slot (5★)', shortLabel: '5★ (12)', cost: 12 },
  { value: 'locked:9', label: 'Lock this Slot (4★)', shortLabel: '4★ (9)', cost: 9 },
  { value: 'locked:5', label: 'Lock this Slot (3★)', shortLabel: '3★ (5)', cost: 5 },
  { value: 'locked:3', label: 'Lock this Slot (FP 75)', shortLabel: 'FP 75 (3)', cost: 3 },
];

export function isLockedCESlot(val: unknown): val is LockedCEValue {
  return typeof val === 'string' && val.startsWith('locked');
}

export function getLockedCECost(val: unknown): number {
  if (typeof val !== 'string') return 0;
  const found = LOCK_CE_OPTIONS.find((opt) => opt.value === val);
  return found ? found.cost : 0;
}

export function getLockedCELabel(val: unknown): string {
  if (typeof val !== 'string') return 'Locked';
  const found = LOCK_CE_OPTIONS.find((opt) => opt.value === val);
  return found ? found.shortLabel : 'Locked';
}

// Documento / Ficha individual de cada usuário
export interface UserTeamDocument {
  sSlot1: { char: PartyCharacterData | null };
  sSlot2: { char: PartyCharacterData | null };
  sSlot3: { char: 'Support' };
  sSlot4: { char: PartyCharacterData | null };
  sSlot5: { char: PartyCharacterData | null };
  sSlot6: { char: PartyCharacterData | null };
  ceSlot1: CESlotValue;
  ceSlot2: CESlotValue;
  ceSlot3: CESlotValue;
  ceSlot4: CESlotValue;
  ceSlot5: CESlotValue;
  ceSlotG: CESlotValue;

  currentCost: number;
}