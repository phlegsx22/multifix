import { FC } from 'react';
import Image from 'next/image';

interface WalletIconProps {
  type: 'metamask' | 'trust' | 'coinbase' | 'ledger' | 'phantom' | 'solflare' | 'zerion' | 'trezor' | 'keplr' | 'leap' | 'okx' | 'safepal';
  className?: string;
}

export const WalletIcon: FC<WalletIconProps> = ({ type, className = "w-12 h-12" }) => {
  const iconMap: Record<string, string> = {
    metamask: '/metasmask.png',
    trust: '/trust.png',
    coinbase: '/coinbase.svg',
    ledger: '/ledger.png',
    phantom: '/phantom.webp',
    solflare: '/solflare.avif',
    zerion: '/zerion.png',
    trezor: '/trezor.png',
    keplr: '/keplr.png',
    leap: '/leap.avif',
    okx: '/okx.png',
    safepal: '/safepal.png',
  };

  const iconPath = iconMap[type];

  if (!iconPath) {
    return null;
  }

  return (
    <div className={`${className} rounded-xl overflow-hidden flex items-center justify-center relative bg-gray-100 flex-shrink-0`}>
      <Image
        src={iconPath}
        alt={`${type} wallet icon`}
        width={64}
        height={64}
        className="w-full h-full object-contain"
        quality={100}
        unoptimized
      />
    </div>
  );
};
