import { useBottomSheetModal } from '@gorhom/bottom-sheet';
import { XIcon } from 'phosphor-react-native';
import { SheetIconButton } from './SheetIconButton';

export function SheetCloseButton({ label, onPress }: { label: string; onPress?: () => void }) {
  const { dismiss } = useBottomSheetModal();
  return (
    <SheetIconButton
      icon={XIcon}
      label={label}
      onPress={onPress ?? (() => dismiss())}
    />
  );
}
