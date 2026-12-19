import type { ComponentType } from 'react';
import {
  BankIcon,
  BasketIcon,
  CoffeeIcon,
  CookieIcon,
  HeartbeatIcon,
  PrinterIcon,
  StorefrontIcon,
  type IconProps,
} from 'phosphor-react-native';
import type { FacilityIconKind } from '../building.types';

/** WHY: the set has no vending machine, so a snack stands in. */
const ICONS: Readonly<Record<FacilityIconKind, ComponentType<IconProps>>> = {
  printer: PrinterIcon,
  cafe: CoffeeIcon,
  convenienceStore: StorefrontIcon,
  store: BasketIcon,
  atm: BankIcon,
  vendingMachine: CookieIcon,
  aed: HeartbeatIcon,
};

interface FacilityIconProps extends IconProps {
  kind: FacilityIconKind;
}

export function FacilityIcon({ kind, ...props }: FacilityIconProps) {
  const Icon = ICONS[kind];
  return <Icon weight="fill" {...props} />;
}
