import { Lock, ArrowLeft, ArrowRight } from 'lucide-react';
import { BaseModal } from './BaseModal';
import { getCharacterFaceUrl, getCharacterFormGroups } from '../../utils/characterForms';
import type {
  CharacterFromDB,
  CraftEssenceFromDB,
  ServantSlotKey,
  CESlotKey,
  UserTeamDocument,
} from '../../types/fgo';

const SERVANT_TO_CE_MAP: Record<Exclude<ServantSlotKey, 'sSlot3'>, CESlotKey> = {
  sSlot1: 'ceSlot1',
  sSlot2: 'ceSlot2',
  sSlot4: 'ceSlot3',
  sSlot5: 'ceSlot4',
  sSlot6: 'ceSlot5',
};

export function ChangeOrderModal({
  isOpen,
  onClose,
  teamDoc,
  slotOrder,
  characters,
  craftEssences,
  onSwapAdjacentSlots,
}: {
  isOpen: boolean;
  onClose: () => void;
  teamDoc: UserTeamDocument;
  slotOrder: ServantSlotKey[];
  characters: CharacterFromDB[];
  craftEssences: CraftEssenceFromDB[];
  onSwapAdjacentSlots: (indexA: number, indexB: number) => void;
}) {
  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Change Order"
      maxWidthClass="max-w-5xl"
    >
      <div className="border-2 border-gray-800 rounded-2xl p-4 bg-white">
        {/* Linha 0: Setas direcionais clicáveis */}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-2">
          {slotOrder.map((slotKey, idx) => {
            const hasLeftArrow = idx > 0;
            const hasRightArrow = idx < slotOrder.length - 1;
            const isFrontlineEnd = idx === 2;

            return (
              <div
                key={`arrows-${slotKey}`}
                className={`flex items-center px-1 ${
                  isFrontlineEnd ? 'md:pr-3' : ''
                } ${
                  hasLeftArrow && hasRightArrow
                    ? 'justify-between'
                    : hasRightArrow
                    ? 'justify-end'
                    : 'justify-start'
                }`}
              >
                {hasLeftArrow && (
                  <button
                    type="button"
                    onClick={() => onSwapAdjacentSlots(idx, idx - 1)}
                    title="Trocar com o slot à esquerda"
                    className="p-1.5 rounded-lg bg-gray-900 text-white hover:bg-blue-600 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
                  </button>
                )}

                {hasRightArrow && (
                  <button
                    type="button"
                    onClick={() => onSwapAdjacentSlots(idx, idx + 1)}
                    title="Trocar com o slot à direita"
                    className="p-1.5 rounded-lg bg-gray-900 text-white hover:bg-blue-600 transition-colors cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Linha 1: Cards de Servants (não clicáveis) */}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3 items-stretch select-none pointer-events-none">
          {slotOrder.map((slotKey, idx) => {
            const isFrontlineEnd = idx === 2;
            const isSupport = slotKey === 'sSlot3';

            if (isSupport) {
              return (
                <div
                  key={slotKey}
                  className={`flex flex-col ${
                    isFrontlineEnd ? 'md:border-r-2 md:border-gray-400 md:pr-3' : ''
                  }`}
                >
                  <div className="w-full flex-1 min-h-[165px] rounded-xl border-2 border-gray-800 bg-slate-50 flex items-center justify-center p-2 text-center">
                    <span className="text-xs font-medium text-gray-500">Support</span>
                  </div>
                </div>
              );
            }

            const slotData = teamDoc[slotKey].char;
            const dbChar = slotData
              ? characters.find((c) => c.id === slotData.id)
              : undefined;
            const formGroups = dbChar ? getCharacterFormGroups(dbChar) : [];
            const activeFormGroup = slotData
              ? formGroups.find((g) => g.formValue === slotData.form) ?? formGroups[0]
              : undefined;

            return (
              <div
                key={slotKey}
                className={`flex flex-col ${
                  isFrontlineEnd ? 'md:border-r-2 md:border-gray-400 md:pr-3' : ''
                }`}
              >
                {slotData ? (
                  <div className="w-full flex-1 min-h-[165px] rounded-xl border-2 border-gray-800 bg-slate-50/70 p-2 flex flex-col justify-start">
                    <span className="text-[10px] font-semibold uppercase text-blue-700 truncate">
                      {slotData.class}
                    </span>
                    <span className="block w-full text-xs font-bold text-gray-900 leading-snug mt-0.5 truncate">
                      {slotData.name}
                    </span>

                    <img
                      src={getCharacterFaceUrl(slotData.id, slotData.form)}
                      alt={slotData.name}
                      className="mt-1.5 w-full aspect-square rounded-lg object-cover border border-gray-300 bg-white"
                    />

                    {activeFormGroup && (
                      <div className="mt-2 pt-1.5 border-t border-gray-200">
                        <div className="w-full px-2 py-0.5 rounded-full bg-blue-600 text-white text-[9.5px] font-semibold leading-tight text-center truncate">
                          {activeFormGroup.label}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="w-full flex-1 min-h-[165px] rounded-xl border-2 border-gray-800 bg-slate-50/40 flex items-center justify-center p-2 text-center">
                    <span className="text-xs font-medium text-gray-500">Empty Slot</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Linha 2: Cards de Craft Essences acompanhando cada coluna (não clicáveis) */}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3 items-start mt-2 select-none pointer-events-none">
          {slotOrder.map((slotKey, idx) => {
            const isFrontlineEnd = idx === 2;

            if (slotKey === 'sSlot3') {
              return (
                <div
                  key={`ce-${slotKey}`}
                  className={isFrontlineEnd ? 'md:pr-3' : ''}
                />
              );
            }

            const ceSlotKey = SERVANT_TO_CE_MAP[slotKey];
            const entry = teamDoc[ceSlotKey][0];

            if (entry === 'locked') {
              return (
                <div
                  key={`ce-${slotKey}`}
                  className={isFrontlineEnd ? 'md:pr-3' : ''}
                >
                  <div className="w-full py-3 px-2 rounded-xl border-2 border-gray-700 bg-gray-100 flex flex-col items-center justify-center gap-1 text-gray-700">
                    <Lock className="w-4 h-4" />
                    <span className="text-xs font-bold">Locked</span>
                  </div>
                </div>
              );
            }

            if (entry !== undefined) {
              const ceIdStr = String(entry);
              const ceInfo = craftEssences.find((ce) => String(ce.id) === ceIdStr);
              const ceName = ceInfo?.name ?? `CE #${ceIdStr}`;

              return (
                <div
                  key={`ce-${slotKey}`}
                  className={isFrontlineEnd ? 'md:pr-3' : ''}
                >
                  <div className="w-full rounded-xl border-2 border-gray-800 bg-slate-50/70 p-2 flex flex-col">
                    <span className="block w-full text-[10px] font-bold text-gray-900 truncate mb-1">
                      {ceName}
                    </span>
                    <img
                      src={`https://static.atlasacademy.io/JP/EquipFaces/f_${ceIdStr}0.png`}
                      alt={ceName}
                      className="w-full aspect-[128/60] rounded-lg object-cover border border-gray-300 bg-white"
                    />
                  </div>
                </div>
              );
            }

            return (
              <div
                key={`ce-${slotKey}`}
                className={isFrontlineEnd ? 'md:pr-3' : ''}
              >
                <div className="w-full py-3.5 px-2 rounded-xl border-2 border-gray-800 bg-slate-50/40 flex items-center justify-center text-center">
                  <span className="text-xs font-medium text-gray-500">Empty Slot</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </BaseModal>
  );
}