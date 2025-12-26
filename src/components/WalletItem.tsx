import { FC } from 'react';
import { WalletIcon } from '@/components/WalletIcon';
import { Badge } from './ui/badge';

interface WalletItemProps {
  name: string;
  icon: 'metamask' | 'trust' | 'coinbase' | 'ledger' | 'phantom' | 'solflare' | 'zerion' | 'trezor' | 'keplr' | 'leap' | 'okx' | 'safepal';
  recommended?: boolean;
  onClick?: () => void;
}

export const WalletItem: FC<WalletItemProps> = ({ 
  name, 
  icon, 
  recommended = false, 
  onClick 
}) => {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-xl shadow-md hover:shadow-lg hover:bg-gray-50 cursor-pointer transition-all duration-200 group animate-fade-in"
    >
      <WalletIcon type={icon} />
      <span className="font-medium text-black">{name}</span>
      {recommended && (
        <Badge variant="recommended" className="ml-auto">
          RECOMMENDED
        </Badge>
      )}
    </button>
  );
};
