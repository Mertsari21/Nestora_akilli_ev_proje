import React from 'react';
import {
  AirVent,
  Cpu,
  Lightbulb,
  Monitor,
  PlugZap,
  Refrigerator,
  Tv,
} from 'lucide-react';
import { DeviceType } from '../types/smartHome';

interface DeviceIconProps {
  type: DeviceType;
  className?: string;
}

export const DeviceIcon: React.FC<DeviceIconProps> = ({ type, className = 'w-5 h-5' }) => {
  switch (type) {
    case 'light':
      return <Lightbulb className={className} />;
    case 'ac':
      return <AirVent className={className} />;
    case 'tv':
      return <Tv className={className} />;
    case 'pc':
      return <Monitor className={className} />;
    case 'fridge':
      return <Refrigerator className={className} />;
    case 'plug':
      return <PlugZap className={className} />;
    default:
      return <Cpu className={className} />;
  }
};
