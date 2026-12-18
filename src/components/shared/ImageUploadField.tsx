'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RemoteImage } from '@/components/shared/RemoteImage';
import { toast } from 'sonner';
import { Loader2, Upload } from 'lucide-react';

interface ImageUploadFieldProps {
  value: string;
  onChange: (url: string) => void;
  folder?: 'menu' | 'categories' | 'misc';
  label?: string;
}

export function ImageUploadField({
  value,
  onChange,
  folder = 'menu',
  label = 'Image',
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      body.append('folder', folder);
      const res = await fetch('/api/upload', { method: 'POST', body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Upload failed');
      onChange(data.url);
      toast.success('Image uploaded');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <Label>{label}</Label>
        <Input
          className="mt-1"
          placeholder="Paste image link (https://...)"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <p className="mt-1 text-xs text-muted-foreground">
          Paste any public image URL, or upload a file below.
        </p>
      </div>

      <div className="rounded-xl border border-dashed border-border p-3">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <Button
          type="button"
          variant="secondary"
          className="w-full"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading...
            </>
          ) : (
            <>
              <Upload className="mr-2 h-4 w-4" /> Or upload file (optional, max 5 MB)
            </>
          )}
        </Button>
      </div>

      {value ? (
        <div className="relative mx-auto h-32 w-full max-w-xs overflow-hidden rounded-xl border border-border/60">
          <RemoteImage src={value} alt="Preview" fill sizes="320px" className="object-cover" />
        </div>
      ) : null}
    </div>
  );
}
