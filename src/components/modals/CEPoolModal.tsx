import { BaseModal } from './BaseModal';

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