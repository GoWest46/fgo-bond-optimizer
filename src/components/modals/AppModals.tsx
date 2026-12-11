import { useState, useEffect, type ReactNode } from 'react';
import { X, Lock } from 'lucide-react';

// As 15 classes jogáveis padrão do FGO para o filtro multi-select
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

// Estrutura padrão para todos os modais (fundo escuro, clique fora para fechar, botão X e tecla ESC)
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
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 animate-fadeIn"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-white border-2 border-gray-800 rounded-2xl w-full ${maxWidthClass} p-6 shadow-xl relative`}
      >
        {/* Cabeçalho do Modal */}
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

        {/* Conteúdo */}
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

// 2. Modal Add Servant (com filtro multi-select das 15 classes + área em branco para o futuro scroll)
export function AddServantModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);

  const toggleClass = (cls: string) => {
    setSelectedClasses((prev) =>
      prev.includes(cls) ? prev.filter((item) => item !== cls) : [...prev, cls]
    );
  };

  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title="Add Servant" maxWidthClass="max-w-2xl">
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

        {/* Espaço em branco reservado para a futura barra de pesquisa e lista com scroll */}
        <div className="h-64 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50/50" />
      </div>
    </BaseModal>
  );
}

// 3. Modal Fix a Craft Essence (com botão placeholder "lock this slot" + área em branco)
export function FixCEModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Fix a Craft Essence"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border-2 border-gray-400 text-gray-600 text-xs font-medium hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            lock this slot
          </button>
        </div>

        {/* Espaço em branco reservado para a futura barra de pesquisa e lista com scroll */}
        <div className="h-64 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50/50" />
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