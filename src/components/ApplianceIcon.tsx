import {
  AirVent,
  Droplets,
  Fan,
  Flame,
  Laptop,
  Lightbulb,
  Microwave,
  Plug,
  Refrigerator,
  Shirt,
  Tv,
  Waves,
} from 'lucide-react';
import React from 'react';
import type { ApplianceIconKey } from '../types/energy';

interface ApplianceIconProps {
  iconKey: ApplianceIconKey;
  className?: string;
}

export const ApplianceIcon: React.FC<ApplianceIconProps> = ({ iconKey, className = 'w-5 h-5' }) => {
  switch (iconKey) {
    case 'refrigerator':
      return <Refrigerator className={className} />;
    case 'ac':
      return <AirVent className={className} />;
    case 'washing_machine':
      return <Waves className={className} />;
    case 'television':
      return <Tv className={className} />;
    case 'fan':
      return <Fan className={className} />;
    case 'water_heater':
      return <Flame className={className} />;
    case 'microwave':
      return <Microwave className={className} />;
    case 'iron':
      return <Shirt className={className} />;
    case 'lighting':
      return <Lightbulb className={className} />;
    case 'water_pump':
      return <Droplets className={className} />;
    case 'computer':
      return <Laptop className={className} />;
    default:
      return <Plug className={className} />;
  }
};
