import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { useIsMobile } from '@/hooks/use-mobile';
import { blocklistService } from '@/services/blocklist-service';
import { normalizeBlocklistPattern, validateBlocklistPattern } from '@/lib/blocklist-pattern';
import { ApiError } from '@/lib/api-client';
import type { BlocklistEntryApi, BlocklistEntryKind } from '@/types/blocklist';
import { BLOCKLIST_KIND_TEXT } from './blocklist-kinds';

interface AddBlocklistDialogProps {
  kind: BlocklistEntryKind;
  onCreated?: (entry: BlocklistEntryApi) => void;
}

export function AddBlocklistDialog({ kind, onCreated }: AddBlocklistDialogProps) {
  const text = BLOCKLIST_KIND_TEXT[kind];
  const fieldId = `blocklist-pattern-${kind}`;
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [pattern, setPattern] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setPattern('');
      setError(null);
      setIsSubmitting(false);
    }
  }, [open]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedPattern = pattern.trim();
    const validation = validateBlocklistPattern(trimmedPattern, kind);
    if (!validation.valid) {
      setError(validation.error || 'Invalid pattern.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const normalizedPattern = normalizeBlocklistPattern(trimmedPattern);
      const entry = await blocklistService.createBlocklistEntry({ pattern: normalizedPattern, kind });
      setPattern('');
      setOpen(false);
      onCreated?.(entry);
    } catch (submitError) {
      console.error('Failed to create blocklist entry:', submitError);
      if (submitError instanceof ApiError) {
        setError(submitError.message || 'Failed to create blocklist entry.');
      } else {
        setError('Failed to create blocklist entry.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const formContent = (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <Label htmlFor={fieldId}>{text.fieldLabel}</Label>
        <Input
          id={fieldId}
          placeholder={text.placeholder}
          value={pattern}
          onChange={(event) => setPattern(event.target.value)}
        />
        <p className="text-xs text-muted-foreground">{text.hint}</p>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Adding...' : text.addButton}
        </Button>
      </div>
    </form>
  );

  const triggerButton = (
    <Button>
      <Plus className="h-4 w-4 mr-2" />
      {text.addButton}
    </Button>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger asChild>{triggerButton}</DrawerTrigger>
        <DrawerContent className="max-h-[85vh]">
          <DrawerHeader className="text-left">
            <DrawerTitle>{text.addTitle}</DrawerTitle>
            <DrawerDescription>
              {text.addDescription}
            </DrawerDescription>
          </DrawerHeader>
          <div className="px-4 pb-6">{formContent}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{triggerButton}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{text.addTitle}</DialogTitle>
          <DialogDescription>
            {text.addDescription}
          </DialogDescription>
        </DialogHeader>
        {formContent}
      </DialogContent>
    </Dialog>
  );
}
