import { BaseModal } from './BaseModal';

export function MasterConfigModal({
  isOpen,
  onClose,
  maxCost,
  onChangeMaxCost,
}: {
  isOpen: boolean;
  onClose: () => void;
  maxCost: number;
  onChangeMaxCost: (value: number) => void;
}) {
  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Master Config"
      maxWidthClass="max-w-md"
    >
      <div className="py-4 space-y-3">
        <label className="block text-sm font-semibold text-gray-900">
          Max Team Cost (56 – 118)
        </label>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={56}
            max={118}
            step={1}
            value={maxCost}
            onChange={(e) => onChangeMaxCost(Number(e.target.value))}
            className="flex-1 accent-blue-600 cursor-pointer"
          />
          <input
            type="number"
            min={56}
            max={118}
            step={1}
            value={maxCost}
            onChange={(e) => onChangeMaxCost(Number(e.target.value))}
            className="w-20 px-2.5 py-1.5 rounded-lg border-2 border-gray-800 text-center text-sm font-bold text-gray-900"
          />
        </div>
        <p className="text-xs text-gray-500">
          Limita o custo máximo permitido ao montar seu time e nas recomendações.
        </p>
      </div>
    </BaseModal>
  );
}