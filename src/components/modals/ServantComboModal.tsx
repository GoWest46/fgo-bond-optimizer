import { X } from 'lucide-react';
import type { ServantComboResult } from '../../utils/servantComboOptimizer';

interface ServantComboModalProps {
  combo: ServantComboResult | null;
  onClose: () => void;
}

function ComboSection({
  combo,
  title,
  isPrimary = false,
}: {
  combo: ServantComboResult;
  title: string;
  isPrimary?: boolean;
}) {
  return (
    <div
      className={
        isPrimary
          ? 'pb-5 border-b-2 border-gray-300'
          : 'pt-4 pb-4 border-b border-gray-200 last:border-b-0 last:pb-0'
      }
    >
      {/* Título da seção (ex: +80% Bond ou +60% Bond) */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <h3 className={isPrimary ? 'text-base font-bold text-gray-900' : 'text-sm font-semibold text-gray-800'}>
          {title}
        </h3>
        <span className="text-xs font-medium text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
          {combo.servants.length} Servant{combo.servants.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Pills das CEs do combo */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {combo.ces.map((ce) => {
          const ceId = String(ce.id);
          return (
            <div
              key={ceId}
              className="flex items-center gap-1.5 bg-gray-50 border border-gray-300 rounded-lg pr-2 overflow-hidden"
            >
              <img
                src={`https://static.atlasacademy.io/JP/EquipFaces/f_${ceId}0.png`}
                alt={ce.name}
                className="w-12 aspect-[128/60] object-cover shrink-0"
              />
              <span className="text-[11px] font-medium text-gray-800 truncate max-w-[130px]">
                {ce.name}
              </span>
            </div>
          );
        })}
      </div>

      {/* Grid compacto de Servants compatíveis */}
      <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
        {combo.servants.map((item) => (
          <div
            key={`${item.character.id}-${item.formValue}`}
            className="border border-gray-200 rounded-xl p-1.5 flex flex-col items-center text-center bg-white"
          >
            <img
              src={item.faceUrl}
              alt={item.character.name}
              loading="lazy"
              className="w-full aspect-square rounded-lg object-cover border border-gray-200 bg-gray-100"
            />
            <span
              title={item.character.name}
              className="mt-1 text-[10px] font-semibold text-gray-900 leading-tight line-clamp-2 w-full"
            >
              {item.character.name}
            </span>
            {item.isSpecificForm && (
              <span className="mt-0.5 px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[9px] font-semibold">
                {item.formLabel}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ServantComboModal({ combo, onClose }: ServantComboModalProps) {
  if (!combo) return null;

  const subCombos = combo.subCombos ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white border-2 border-gray-800 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
        {/* Cabeçalho fixo */}
        <div className="flex items-start justify-between gap-3 p-5 border-b border-gray-200 shrink-0">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Combo Principal: {combo.ces.length} CEs (+{combo.totalBonus}% Bond)
            </h2>
            {subCombos.length > 0 && (
              <p className="text-xs text-gray-500 mt-0.5">
                Inclui {subCombos.length} sub-combo{subCombos.length === 1 ? '' : 's'} com menos CEs dentro deste conjunto
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full border border-gray-300 text-gray-500 hover:text-red-600 hover:border-red-500 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Conteúdo rolável: Combo principal + Sub-combos separados */}
        <div className="p-5 overflow-y-auto">
          <ComboSection
            combo={combo}
            title={`Combo Completo (${combo.ces.length} CEs • +${combo.totalBonus}%)`}
            isPrimary
          />

          {subCombos.map((sub) => (
            <ComboSection
              key={sub.id}
              combo={sub}
              title={`Sub-combo (${sub.ces.length} CEs • +${sub.totalBonus}%)`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}