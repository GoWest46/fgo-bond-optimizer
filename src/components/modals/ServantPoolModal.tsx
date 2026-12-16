import { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { BaseModal } from './BaseModal';
import { getCharacterFaceUrl } from '../../utils/characterForms';
import type { CharacterFromDB } from '../../types/fgo';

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

export function ServantPoolModal({
  isOpen,
  onClose,
  characters,
  isLoading,
  bannedCharacterIds,
  onToggleCharacterBan,
}: {
  isOpen: boolean;
  onClose: () => void;
  characters: CharacterFromDB[];
  isLoading: boolean;
  bannedCharacterIds: string[];
  onToggleCharacterBan: (characterId: string) => void;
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

  const filteredCharacters = characters.filter((c) => {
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
      selectedClasses.length === 0 || selectedClasses.includes(c.class);
    return matchesName && matchesClass;
  });

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Servant Pool"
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

        {/* Scroll com os personagens do Supabase + Switch */}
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
                const isEnabled = !bannedCharacterIds.includes(char.id);

                return (
                  <div
                    key={char.id}
                    onClick={() => onToggleCharacterBan(char.id)}
                    className={`flex items-center justify-between gap-2.5 p-2.5 rounded-xl border-2 transition-all cursor-pointer select-none ${
                      isEnabled
                        ? 'border-gray-800 bg-white hover:border-blue-600'
                        : 'border-gray-300 bg-gray-100/80 opacity-75 hover:border-gray-500'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={getCharacterFaceUrl(char.id, '0')}
                        alt={char.name}
                        loading="lazy"
                        className={`w-11 h-11 rounded-lg object-cover border border-gray-300 bg-gray-100 shrink-0 ${
                          isEnabled ? '' : 'grayscale'
                        }`}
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

                    {/* Switch ligado por padrão */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isEnabled}
                      aria-label={`Habilitar ou desabilitar ${char.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleCharacterBan(char.id);
                      }}
                      className={`w-11 h-6 rounded-full border-2 p-0.5 flex items-center transition-colors shrink-0 cursor-pointer ${
                        isEnabled
                          ? 'bg-blue-600 border-blue-600'
                          : 'bg-gray-300 border-gray-400'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                          isEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </BaseModal>
  );
}