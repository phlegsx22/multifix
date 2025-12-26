import { FC, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from '@/components/ui/dialog';
import { WalletConnectModal } from './WalletConnectModal';
import { Button } from '@/components/ui/button';

interface WalletConnectDialogProps {
  trigger?: React.ReactNode;
}

export const WalletConnectDialog: FC<WalletConnectDialogProps> = ({ trigger }) => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="default">
            Connect Wallet
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="p-0 border-0 bg-transparent max-w-2xl">
        <WalletConnectModal />
      </DialogContent>
    </Dialog>
  );
};
