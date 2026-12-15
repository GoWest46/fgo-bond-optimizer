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

export type CharacterForm = '1' | '2' | '3' | 'costume';

export interface PartyCharacterData {
  name: string;
  id: string;
  class: string;
  form: CharacterForm;
  traits: CharacterTrait[];
}

export type ServantSlotKey = 'sSlot1' | 'sSlot2' | 'sSlot3' | 'sSlot4' | 'sSlot5' | 'sSlot6';
export type CESlotKey = 'ceSlot1' | 'ceSlot2' | 'ceSlot3' | 'ceSlot4' | 'ceSlot5' | 'ceSlotG';

// Documento / Ficha individual de cada usuário
export interface UserTeamDocument {
  sSlot1: { char: PartyCharacterData | null };
  sSlot2: { char: PartyCharacterData | null };
  sSlot3: { char: 'Support' };
  sSlot4: { char: PartyCharacterData | null };
  sSlot5: { char: PartyCharacterData | null };
  sSlot6: { char: PartyCharacterData | null };
  ceSlot1: ['locked'] | [number] | [];
  ceSlot2: ['locked'] | [number] | [];
  ceSlot3: ['locked'] | [number] | [];
  ceSlot4: ['locked'] | [number] | [];
  ceSlot5: ['locked'] | [number] | [];
  ceSlotG: ['locked'] | [number] | [];
}