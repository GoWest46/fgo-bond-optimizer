import { Lock, Check } from 'lucide-react';
import { BaseModal } from './BaseModal';
import {
  LOCK_CE_OPTIONS,
  type CraftEssenceFromDB,
  type CESlotKey,
  type LockedCEValue,
} from '../../types/fgo';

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
  onLockSlot: (lockValue: LockedCEValue) => void;
}) {
  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Add CE ${targetCESlotKey ? `(${targetCESlotKey})` : ''}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {LOCK_CE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onLockSlot(opt.value);
                onClose();
              }}
              className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border-2 text-xs font-bold transition-colors cursor-pointer ${
                isSlotLocked
                  ? 'bg-gray-800 border-gray-800 text-white hover:bg-gray-700'
                  : 'border-gray-800 bg-gray-100 hover:bg-gray-200 text-gray-800'
              }`}
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{opt.label}</span>
            </button>
          ))}
        </div>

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