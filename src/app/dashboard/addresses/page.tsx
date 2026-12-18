'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AddressFormModal } from '@/components/addresses/AddressFormModal';
import { Trash2, Plus, Pencil, MapPin, Star } from 'lucide-react';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { fetchJson } from '@/lib/errors';
import type { Address } from '@/types';
import { useConfirm } from '@/components/shared/ConfirmDialog';

export default function AddressesPage() {
  const confirm = useConfirm();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    fetchJson<{ addresses?: Address[] }>('/api/customer?action=addresses')
      .then((d) => setAddresses(d.addresses ?? []))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  const retry = () => {
    setError(null);
    setLoading(true);
    load();
  };
  const openNew = () => {
    setEditing(null);
    setOpen(true);
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: string, label: string) => {
    if (
      !(await confirm({
        title: `Remove the "${label}" address?`,
        description: 'You can add it again later.',
        confirmLabel: 'Remove',
      }))
    )
      return;
    const res = await fetch(`/api/customer?addressId=${id}`, { method: 'DELETE' }).catch(() => null);
    if (!res?.ok) {
      toast.error('We couldn\u2019t remove that address. Please try again.');
      return;
    }
    toast.success(`"${label}" address removed`);
    load();
  };

  return (
    <DashboardLayout role="customer">
      <PageHeader title="Saved Addresses" description="Addresses you can choose quickly when you order delivery.">
        <Button type="button" onClick={openNew} className="bg-gradient-to-r from-violet-600 to-indigo-600">
          <Plus className="h-4 w-4" aria-hidden="true" /> Add address
        </Button>
      </PageHeader>

      {loading && <LoadingState label="Loading addresses" count={2} />}
      {error && <ErrorState message={error} onRetry={retry} />}
      {!loading && !error && !addresses.length && (
        <EmptyState
          icon={MapPin}
          title="No saved addresses yet"
          description="Add your home or office address once, and pick it with one tap at checkout."
          actionLabel="Add your first address"
          onAction={openNew}
        />
      )}
      <ul className="space-y-3">
        {addresses.map((addr) => (
          <li key={addr.id}>
          <Card className="border-border/60 bg-card/60">
            <CardContent className="flex items-center justify-between gap-3 p-5">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold">{addr.label}</p>
                  {addr.isDefault && <Badge><Star aria-hidden="true" />Default</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">
                  {addr.line1}
                  {addr.line2 ? `, ${addr.line2}` : ''}, {addr.city} {addr.postcode}
                </p>
              </div>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Edit address ${addr.label}`}
                  onClick={() => {
                    setEditing(addr);
                    setOpen(true);
                  }}
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Remove address ${addr.label}`} onClick={() => handleDelete(addr.id, addr.label)}>
                  <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                </Button>
              </div>
            </CardContent>
          </Card>
          </li>
        ))}
      </ul>

      <AddressFormModal
        open={open}
        onOpenChange={setOpen}
        initial={editing}
        onSaved={() => load()}
      />
    </DashboardLayout>
  );
}
