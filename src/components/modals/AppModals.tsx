import { useState, useEffect, type ReactNode } from 'react';
import { X, Lock, Check } from 'lucide-react';
import { getCharacterFaceUrl } from '../../utils/characterForms';
import type {
  CharacterFromDB,
  CraftEssenceFromDB,
  ServantSlotKey,
  CESlotKey,
} from '../../types/fgo';

const SERVANT_CLASSES = [
  'Saber',
  'Archer',
  'Lancer',
  'Rider',
  'Caster',
  'Assassin',
  'Berserker',
  'Ruler',
  'Avenger',
  'Moon Cancer',
  'Alter Ego',
  'Foreigner',
  'Pretender',
  'Beast',
  'Shielder',
] as const;

interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidthClass?: string;
}

function BaseModal({
  isOpen,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-lg',
}: BaseModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-white border-2 border-gray-800 rounded-2xl w-full ${maxWidthClass} p-6 shadow-xl relative`}
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-gray-300">
          <h3 className="text-xl font-semibold text-gray-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>{children}</div>
      </div>
    </div>
  );
}

// 1. Modal Master Config
export function MasterConfigModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title="Master Config" maxWidthClass="max-w-md">
      <div className="py-4">
        <p className="text-base font-medium text-gray-800">Total Cost:</p>
      </div>
    </BaseModal>
  );
}

// 2. Modal Add Servant
export function AddServantModal({
  isOpen,
  onClose,
  characters,
  isLoading,
  usedCharacterIds,
  targetSlotKey,
  onSelectCharacter,
}: {
  isOpen: boolean;
  onClose: () => void;
  characters: CharacterFromDB[];
  isLoading: boolean;
  usedCharacterIds: string[];
  targetSlotKey: ServantSlotKey | null;
  onSelectCharacter: (character: CharacterFromDB) => void;
}) {
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);

  const toggleClass = (cls: string) => {
    setSelectedClasses((prev) =>
      prev.includes(cls) ? prev.filter((item) => item !== cls) : [...prev, cls]
    );
  };

  const filteredCharacters =
    selectedClasses.length === 0
      ? characters
      : characters.filter((c) => selectedClasses.includes(c.class));

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Add Servant ${targetSlotKey ? `(${targetSlotKey})` : ''}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div>
          <span className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
            Class filters (multi-select)
          </span>
          <div className="flex flex-wrap gap-2">
            {SERVANT_CLASSES.map((cls) => {
              const isSelected = selectedClasses.includes(cls);
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => toggleClass(cls)}
                  className={`px-3 py-1 rounded-full border text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                      : 'bg-white border-gray-400 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {cls}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scroll com os personagens do Supabase */}
        <div className="h-72 overflow-y-auto rounded-xl border-2 border-gray-300 bg-gray-50 p-3">
          {isLoading ? (
            <div className="h-full flex items-center justify-center text-sm text-gray-500">
              Carregando personagens do Supabase...
            </div>
          ) : filteredCharacters.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-gray-500">
              Nenhum personagem encontrado.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredCharacters.map((char) => {
                const isAlreadyInTeam = usedCharacterIds.includes(char.id);

                return (
                  <button
                    key={char.id}
                    type="button"
                    disabled={isAlreadyInTeam}
                    onClick={() => {
                      onSelectCharacter(char);
                      onClose();
                    }}
                    className={`flex items-center justify-between gap-2.5 p-2.5 rounded-xl border-2 text-left transition-all ${
                      isAlreadyInTeam
                        ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                        : 'border-gray-800 bg-white hover:bg-blue-50 hover:border-blue-600 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={getCharacterFaceUrl(char.id, '0')}
                        alt={char.name}
                        loading="lazy"
                        className="w-11 h-11 rounded-lg object-cover border border-gray-300 bg-gray-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-gray-900 truncate">
                          {char.name}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {char.class} • Cost {char.cost}
                        </div>
                      </div>
                    </div>

                    {isAlreadyInTeam && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-200 text-gray-600 shrink-0">
                        <Check className="w-3 h-3" />
                        No time
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </BaseModal>
  );
}

// 3. Modal Fix a Craft Essence (Add CE)
export function FixCEModal({
  isOpen,
  onClose,
  craftEssences,
  isLoading,
  usedCEIds,
  targetCESlotKey,
  isSlotLocked,
  onSelectCE,
  onLockSlot,
}: {
  isOpen: boolean;
  onClose: () => void;
  craftEssences: CraftEssenceFromDB[];
  isLoading: boolean;
  usedCEIds: string[];
  targetCESlotKey: CESlotKey | null;
  isSlotLocked: boolean;
  onSelectCE: (ce: CraftEssenceFromDB) => void;
  onLockSlot: () => void;
}) {
  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Add CE ${targetCESlotKey ? `(${targetCESlotKey})` : ''}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Botão lock this slot */}
        <div>
          <button
            type="button"
            onClick={() => {
              onLockSlot();
              onClose();
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border-2 text-xs font-semibold transition-colors cursor-pointer ${
              isSlotLocked
                ? 'bg-gray-800 border-gray-800 text-white'
                : 'border-gray-600 text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            lock this slot
          </button>
        </div>

        {/* Scroll com as Craft Essences do Supabase */}
        <div className="h-72 overflow-y-auto rounded-xl border-2 border-gray-300 bg-gray-50 p-3">
          {isLoading ? (
            <div className="h-full flex items-center justify-center text-sm text-gray-500">
              Carregando Craft Essences do Supabase...
            </div>
          ) : craftEssences.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-gray-500">
              Nenhuma Craft Essence encontrada.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {craftEssences.map((ce) => {
                const ceIdStr = String(ce.id);
                const isAlreadyInTeam = usedCEIds.includes(ceIdStr);

                return (
                  <button
                    key={ceIdStr}
                    type="button"
                    disabled={isAlreadyInTeam}
                    onClick={() => {
                      onSelectCE(ce);
                      onClose();
                    }}
                    className={`flex items-center justify-between gap-2.5 p-2.5 rounded-xl border-2 text-left transition-all ${
                      isAlreadyInTeam
                        ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                        : 'border-gray-800 bg-white hover:bg-blue-50 hover:border-blue-600 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={`https://static.atlasacademy.io/JP/EquipFaces/f_${ceIdStr}0.png`}
                        alt={ce.name}
                        loading="lazy"
                        className="w-20 h-10 rounded-lg object-cover border border-gray-300 bg-gray-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-gray-900 truncate">
                          {ce.name}
                        </div>
                        {typeof ce.cost === 'number' && (
                          <div className="text-xs text-gray-500 mt-0.5">
                            Cost {ce.cost}
                          </div>
                        )}
                      </div>
                    </div>

                    {isAlreadyInTeam && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-200 text-gray-600 shrink-0">
                        <Check className="w-3 h-3" />
                        No time
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </BaseModal>
  );
}

// 4. Modal Servant Pool
export function ServantPoolModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title="Servant Pool" maxWidthClass="max-w-xl">
      <div className="py-8 text-center">
        <p className="text-lg font-medium text-gray-800">Servant Pool</p>
      </div>
    </BaseModal>
  );
}

// 5. Modal CE Pool
export function CEPoolModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title="CE Pool" maxWidthClass="max-w-xl">
      <div className="py-8 text-center">
        <p className="text-lg font-medium text-gray-800">CE Pool</p>
      </div>
    </BaseModal>
  );
}

// 6. Modal Change Order
export function ChangeOrderModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title="Change Order" maxWidthClass="max-w-xl">
      <div className="py-8 text-center">
        <p className="text-lg font-medium text-gray-800">Change Order</p>
      </div>
    </BaseModal>
  );
}