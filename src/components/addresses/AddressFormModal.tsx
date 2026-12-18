'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { LocateFixed, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { Address } from '@/types';

const AddressMap = dynamic(() => import('@/components/addresses/AddressMap'), {
  ssr: false,
  loading: () => <div className="h-56 animate-pulse rounded-xl bg-muted" />,
});

const PRESETS = ['Home', 'Office', 'Other'] as const;

export type AddressDraft = {
  label: string;
  line1: string;
  line2: string;
  city: string;
  postcode: string;
  isDefault: boolean;
  latitude?: number;
  longitude?: number;
};

const emptyDraft = (): AddressDraft => ({
  label: 'Home',
  line1: '',
  line2: '',
  city: '',
  postcode: '',
  isDefault: false,
});

function presetFor(label: string): (typeof PRESETS)[number] {
  if (label === 'Home' || label === 'Office') return label;
  return 'Other';
}

async function reverseGeocode(lat: number, lng: number) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    address?: Record<string, string>;
  };
  const a = data.address ?? {};
  const line1 = [a.house_number, a.road || a.pedestrian || a.neighbourhood]
    .filter(Boolean)
    .join(' ');
  const city = a.city || a.town || a.village || a.municipality || a.state || '';
  return {
    line1,
    line2: a.suburb || a.neighbourhood || '',
    city,
    postcode: a.postcode || '',
  };
}

export function AddressFormModal({
  open,
  onOpenChange,
  initial,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: Address | null;
  onSaved: (address: Address) => void;
}) {
  const [preset, setPreset] = useState<(typeof PRESETS)[number]>('Home');
  const [customLabel, setCustomLabel] = useState('');
  const [form, setForm] = useState<AddressDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);
  const suppressGeocodeUntil = useRef(0);

  // Reset the form each time the dialog opens (or switches to another address).
  // Done during render, React's recommended way to reset state when a prop changes,
  // instead of an effect that renders the stale form first and then re-renders.
  const openKey = open ? (initial?.id ?? 'new') : null;
  const [prevOpenKey, setPrevOpenKey] = useState<string | null>(null);
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey);
    if (openKey && initial) {
      const nextPreset = presetFor(initial.label);
      setPreset(nextPreset);
      setCustomLabel(nextPreset === 'Other' ? initial.label : '');
      setForm({
        label: initial.label,
        line1: initial.line1,
        line2: initial.line2 ?? '',
        city: initial.city,
        postcode: initial.postcode,
        isDefault: initial.isDefault,
        latitude: initial.latitude,
        longitude: initial.longitude,
      });
    } else if (openKey) {
      setPreset('Home');
      setCustomLabel('');
      setForm(emptyDraft());
    }
  }

  useEffect(() => {
    if (!open) return;
    if (Date.now() < suppressGeocodeUntil.current) return;
    const street = form.line1.trim();
    const city = form.city.trim();
    if (street.length < 4 && city.length < 3) return;
    const query = [street, form.line2.trim(), city, form.postcode.trim(), 'Pakistan'].filter(Boolean).join(', ');
    const handle = window.setTimeout(async () => {
      setSearching(true);
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=pk&q=${encodeURIComponent(query)}`;
        const res = await fetch(url, { headers: { Accept: 'application/json' } });
        if (!res.ok) return;
        const rows = (await res.json()) as { lat?: string; lon?: string }[];
        const hit = rows[0];
        if (!hit?.lat || !hit.lon) return;
        const latitude = Number(hit.lat);
        const longitude = Number(hit.lon);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
        setForm((current) => ({ ...current, latitude, longitude }));
      } catch {
        // The typed address is kept if the map cannot find it.
      } finally {
        setSearching(false);
      }
    }, 700);
    return () => window.clearTimeout(handle);
  }, [open, form.line1, form.line2, form.city, form.postcode]);

  const applyPin = async (lat: number, lng: number) => {
    suppressGeocodeUntil.current = Date.now() + 4000;
    setForm((current) => ({ ...current, latitude: lat, longitude: lng }));
    try {
      const found = await reverseGeocode(lat, lng);
      if (!found) return;
      setForm((current) => ({
        ...current,
        latitude: lat,
        longitude: lng,
        line1: found.line1 || current.line1,
        line2: found.line2 || current.line2,
        city: found.city || current.city,
        postcode: found.postcode || current.postcode,
      }));
    } catch {
      toast.message('Pin saved. Fill in the street details if they did not fill in.');
    }
  };

  const locateMe = () => {
    if (!navigator.geolocation) {
      toast.error('Location is not available in this browser');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        void applyPin(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setLocating(false);
        toast.error('Could not read your current location');
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  const save = async () => {
    const label = (preset === 'Other' ? customLabel : preset).trim();
    if (!label || !form.line1.trim() || !form.city.trim() || !form.postcode.trim()) {
      toast.error('Add a label, street, city, and postcode');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        action: 'address',
        id: initial?.id,
        label,
        line1: form.line1.trim(),
        line2: form.line2.trim() || undefined,
        city: form.city.trim(),
        postcode: form.postcode.trim(),
        isDefault: form.isDefault,
        latitude: form.latitude,
        longitude: form.longitude,
      };
      const res = await fetch('/api/customer', {
        method: initial ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to save address');
      toast.success(initial ? 'Address updated' : 'Address saved');
      onSaved(data.address as Address);
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save address');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{initial ? 'Edit address' : 'Add address'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label id="address-preset-label">Save as</Label>
            <div role="group" aria-labelledby="address-preset-label" className="mt-2 flex flex-wrap gap-2">
              {PRESETS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setPreset(option)}
                  aria-pressed={preset === option}
                  className={cn(
                    'min-h-11 rounded-full border px-4 py-1.5 text-sm font-medium',
                    preset === option
                      ? 'border-violet-600 bg-violet-600 text-white'
                      : 'border-border',
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
            {preset === 'Other' && (
              <Input
                className="mt-2"
                placeholder="Label, e.g. Parents"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
              />
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label className="flex items-center gap-1">
                <MapPin className="h-4 w-4" /> Choose on map
              </Label>
              <Button type="button" size="sm" variant="outline" onClick={locateMe} disabled={locating}>
                <LocateFixed className="mr-1 h-4 w-4" />
                {locating ? 'Locating...' : 'My current location'}
              </Button>
            </div>
            <AddressMap latitude={form.latitude} longitude={form.longitude} onPick={applyPin} />
            <p className="text-xs text-muted-foreground">
              {searching
                ? 'Finding that address on the map...'
                : 'Type the street and city and the pin moves there. Tap the map if you want to adjust it.'}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="f-street-house">Street / house</Label>
              <Input id="f-street-house"
                className="mt-1"
                placeholder="House no., street, area"
                value={form.line1}
                onChange={(e) => setForm({ ...form, line1: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="f-address-line-2-optional">Address line 2 (optional)</Label>
              <Input id="f-address-line-2-optional"
                className="mt-1"
                value={form.line2}
                onChange={(e) => setForm({ ...form, line2: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="f-city">City</Label>
              <Input id="f-city"
                className="mt-1"
                placeholder="Islamabad"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="f-postcode">Postcode</Label>
              <Input id="f-postcode"
                className="mt-1"
                placeholder="44000"
                value={form.postcode}
                onChange={(e) => setForm({ ...form, postcode: e.target.value })}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="addr-default"
              checked={form.isDefault}
              onCheckedChange={(value) => setForm({ ...form, isDefault: Boolean(value) })}
            />
            <Label htmlFor="addr-default">Set as default address</Label>
          </div>

          <Button
            type="button"
            onClick={save}
            disabled={saving}
            className="w-full bg-gradient-to-r from-violet-600 to-indigo-600"
          >
            {saving ? 'Saving...' : 'Save address'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
