import { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { BaseModal } from './BaseModal';
import type { CraftEssenceFromDB } from '../../types/fgo';

export function CEPoolModal({
  isOpen,
  onClose,
  craftEssences,
  isLoading,
  bannedCEIds,
  onToggleCEBan,
}: {
  isOpen: boolean;
  onClose: () => void;
  craftEssences: CraftEssenceFromDB[];
  isLoading: boolean;
  bannedCEIds: string[];
  onToggleCEBan: (ceId: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
    }
  }, [isOpen]);

  const normalizedQuery = searchQuery
    .trimStart()
    .toLowerCase()
    .replace(/[()]/g, '');

  const filteredCEs = craftEssences.filter((ce) => {
    const lowerName = ce.name.toLowerCase();
    const cleanFullName = lowerName.replace(/[()]/g, '').replace(/\s+/g, ' ');
    return (
      normalizedQuery === '' ||
      cleanFullName.startsWith(normalizedQuery) ||
      lowerName
        .split(/[\s\-()]+/)
        .filter(Boolean)
        .some((word) => word.startsWith(normalizedQuery))
    );
  });

  const enabledCount = craftEssences.length - bannedCEIds.length;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit CE Pool"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <p className="text-xs text-gray-600">
          Desmarque as Craft Essences que você não possui ou não quer que apareçam nas recomendações.{' '}
          <span className="font-semibold text-gray-800">
            ({enabledCount}/{craftEssences.length} ativas)
          </span>
        </p>

        {/* Barra de pesquisa por prefixo do nome */}
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search CE by name..."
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

        {/* Scroll com as Craft Essences */}
        <div className="h-80 overflow-y-auto rounded-xl border-2 border-gray-300 bg-gray-50 p-3">
          {isLoading ? (
            <div className="h-full flex items-center justify-center text-sm text-gray-500">
              Carregando Craft Essences do Supabase...
            </div>
          ) : filteredCEs.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-gray-500">
              Nenhuma Craft Essence encontrada.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredCEs.map((ce) => {
                const ceIdStr = String(ce.id);
                const isBanned = bannedCEIds.includes(ceIdStr);
                const ceCost = typeof ce.cost === 'number' ? ce.cost : Number(ce.cost) || 0;
                const ceValue = typeof ce.value === 'number' ? ce.value : Number(ce.value) || 0;

                return (
                  <button
                    key={ceIdStr}
                    type="button"
                    onClick={() => onToggleCEBan(ceIdStr)}
                    className={`flex items-center justify-between gap-2.5 p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                      isBanned
                        ? 'border-gray-200 bg-gray-100 text-gray-400 opacity-70 hover:opacity-100'
                        : 'border-gray-800 bg-white hover:bg-blue-50 hover:border-blue-600'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={`https://static.atlasacademy.io/JP/EquipFaces/f_${ceIdStr}0.png`}
                        alt={ce.name}
                        loading="lazy"
                        className={`w-16 aspect-[128/60] rounded-lg object-cover border border-gray-300 bg-gray-100 shrink-0 ${
                          isBanned ? 'grayscale' : ''
                        }`}
                      />
                      <div className="min-w-0">
                        <div
                          className={`font-semibold text-sm truncate ${
                            isBanned ? 'text-gray-500 line-through' : 'text-gray-900'
                          }`}
                        >
                          {ce.name}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          Cost {ceCost} • +{ceValue}%
                        </div>
                      </div>
                    </div>

                    <div
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                        isBanned
                          ? 'border-gray-300 bg-white text-transparent'
                          : 'border-blue-600 bg-blue-600 text-white'
                      }`}
                    >
                      {/* Switch Liga/Desliga */}
                    <div
                      className={`w-10 h-5 rounded-full p-0.5 flex items-center shrink-0 transition-colors ${
                        isBanned ? 'bg-gray-300' : 'bg-blue-600'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                          isBanned ? 'translate-x-0' : 'translate-x-5'
                        }`}
                      />
                    </div>
                    </div>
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