import { BaseModal } from './BaseModal';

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