import { useState, useEffect } from 'react';
import { Check, Search, Sparkles, X } from 'lucide-react';
import { BaseModal } from './BaseModal';
import { getCharacterFaceUrl } from '../../utils/characterForms';
import type { CharacterFromDB, ServantSlotKey } from '../../types/fgo';
import { getServantEventBonus, type EventServer } from '../../data/eventBonus';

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

function normalizeClassName(cls: string): string {
  return cls.toLowerCase().replace(/[\s_-]+/g, '');
}

export function AddServantModal({
  isOpen,
  onClose,
  characters,
  isLoading,
  usedCharacterIds,
  targetSlotKey,
  onSelectCharacter,
  isEventBonusActive,
  onToggleEventBonus,
  eventServer,
  onChangeEventServer,
}: {
  isOpen: boolean;
  onClose: () => void;
  characters: CharacterFromDB[];
  isLoading: boolean;
  usedCharacterIds: string[];
  targetSlotKey: ServantSlotKey | null;
  onSelectCharacter: (character: CharacterFromDB) => void;
  isEventBonusActive: boolean;
  onToggleEventBonus: () => void;
  eventServer: EventServer;
  onChangeEventServer: (server: EventServer) => void;
}) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
    }
  }, [isOpen]);

  const toggleClass = (cls: string) => {
    setSelectedClasses((prev) =>
      prev.includes(cls) ? prev.filter((item) => item !== cls) : [...prev, cls]
    );
  };

  const normalizedQuery = searchQuery
    .trimStart()
    .toLowerCase()
    .replace(/[()]/g, '');

  const normalizedSelectedClasses = selectedClasses.map(normalizeClassName);

  const filteredCharacters = characters
    .filter((c) => {
      const lowerName = c.name.toLowerCase();
      const cleanFullName = lowerName.replace(/[()]/g, '').replace(/\s+/g, ' ');
      const matchesName =
        normalizedQuery === '' ||
        cleanFullName.startsWith(normalizedQuery) ||
        lowerName
          .split(/[\s\-()]+/)
          .filter(Boolean)
          .some((word) => word.startsWith(normalizedQuery));

      const matchesClass =
        normalizedSelectedClasses.length === 0 ||
        normalizedSelectedClasses.includes(normalizeClassName(c.class));

      const matchesEventBonus =
        !isEventBonusActive ||
        getServantEventBonus(c.id, eventServer) !== null;

      return matchesName && matchesClass && matchesEventBonus;
    })
    .sort((a, b) => {
      const dexRawA = String((a as { dex?: string | number }).dex ?? '');
      const dexRawB = String((b as { dex?: string | number }).dex ?? '');
      const dexA = Number(dexRawA.replace(/\D/g, ''));
      const dexB = Number(dexRawB.replace(/\D/g, ''));

      if (!Number.isNaN(dexA) && !Number.isNaN(dexB) && dexA !== dexB) {
        return dexA - dexB;
      }

      return dexRawA.localeCompare(dexRawB, undefined, { numeric: true });
    });

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Add Servant ${targetSlotKey ? `(${targetSlotKey})` : ''}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Barra de pesquisa por prefixo do nome */}
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Servant by name..."
            className="w-full pl-9 pr-9 py-2 rounded-xl border-2 border-gray-800 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpar busca"
              className="p-1 rounded-full text-gray-400 hover:text-gray-700 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filtro Event Bonus (JP / NA) */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleEventBonus}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full border-2 border-blue-600 font-medium text-sm transition-colors cursor-pointer ${
              isEventBonusActive
                ? 'bg-blue-600 text-white'
                : 'bg-white text-blue-700 hover:bg-blue-50'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Event Bonus
          </button>

          {isEventBonusActive && (
            <div className="flex items-center gap-1.5">
              {(['JP', 'NA'] as const).map((server) => {
                const isSelected = eventServer === server;
                return (
                  <button
                    key={server}
                    type="button"
                    onClick={() => onChangeEventServer(server)}
                    className={`px-3.5 py-1 rounded-full border-2 border-blue-600 text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-blue-700 hover:bg-blue-50'
                    }`}
                  >
                    {server}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Filtros de Classe */}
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
                const eventBonus = isEventBonusActive
                  ? getServantEventBonus(char.id, eventServer)
                  : null;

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

                    {(isAlreadyInTeam || eventBonus !== null) && (
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        {isAlreadyInTeam && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-200 text-gray-600">
                            <Check className="w-3 h-3" />
                            No time
                          </span>
                        )}
                        {eventBonus !== null && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold">
                            +{eventBonus}%
                          </span>
                        )}
                      </div>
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