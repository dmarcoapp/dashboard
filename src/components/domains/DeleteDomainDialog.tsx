import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { useIsMobile } from '@/hooks/use-mobile';
import { domainsService } from '@/services/domains-service';
import { toast } from '@/hooks/use-toast';
import type { DomainApi, DomainDeleteResponse } from '@/types/domain';

interface DeleteDomainDialogProps {
  domain: DomainApi;
  trigger: React.ReactNode;
  onDeleted?: (result: DomainDeleteResponse) => void;
}

export function DeleteDomainDialog({ domain, trigger, onDeleted }: DeleteDomainDialogProps) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [blocklist, setBlocklist] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const name = domain.domain || 'this domain';

  useEffect(() => {
    if (!open) setBlocklist(false);
  }, [open]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const result = await domainsService.deleteDomain(domain.id, blocklist);
      setOpen(false);
      const reports = result.deletedReportCount === 1 ? '1 report' : `${result.deletedReportCount} reports`;
      toast({
        title: 'Domain deleted',
        description: result.blocklisted
          ? `${name} and ${reports} were deleted, and the domain is on the blocklist.`
          : `${name} and ${reports} were deleted.`,
      });
      onDeleted?.(result);
    } catch (err) {
      console.error('Failed to delete the domain:', err);
      toast({ title: 'Could not delete the domain', description: 'Try again later.', variant: 'destructive' });
    } finally {
      setDeleting(false);
    }
  };

  const description = (
    <>
      Every report about <span className="font-medium text-foreground break-all">{name}</span> is deleted with it.
      This cannot be undone. If a new report arrives for it, the domain comes back, unless you put it on the blocklist.
    </>
  );

  const blocklistOption = (
    <div className="flex items-start gap-3 rounded-lg border p-3 text-left">
      <Checkbox
        id={`blocklist-${domain.id}`}
        checked={blocklist}
        onCheckedChange={(checked) => setBlocklist(checked === true)}
        disabled={deleting}
        className="mt-0.5"
      />
      <div className="space-y-1">
        <Label htmlFor={`blocklist-${domain.id}`} className="cursor-pointer">Also add it to the blocklist</Label>
        <p className="text-xs text-muted-foreground">
          Reports about this domain are dropped from now on. You can undo it under Blocklist → Domains.
        </p>
      </div>
    </div>
  );

  const deleteButton = (
    <Button
      onClick={handleDelete}
      disabled={deleting}
      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
    >
      {deleting ? 'Deleting...' : 'Delete domain'}
    </Button>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader className="text-left">
            <DrawerTitle>Delete {name}?</DrawerTitle>
            <DrawerDescription>{description}</DrawerDescription>
          </DrawerHeader>
          <div className="px-4">{blocklistOption}</div>
          <DrawerFooter className="pt-4">
            {deleteButton}
            <DrawerClose asChild>
              <Button variant="outline" disabled={deleting}>Cancel</Button>
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent onClick={(event) => event.stopPropagation()}>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-all">Delete {name}?</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {blocklistOption}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
          {deleteButton}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
