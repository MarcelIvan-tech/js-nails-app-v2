'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Eye, EyeOff, Save, Trash2, Upload } from 'lucide-react';
import type { GalleryPhoto, StudioSettings } from '@/lib/types';

export function AdminGalleryConfigTab({
  photos,
  settings,
  onPhotosChange,
  onSettingsChange,
  onNotify,
}: {
  photos: GalleryPhoto[];
  settings: StudioSettings;
  onPhotosChange: (next: GalleryPhoto[]) => void;
  onSettingsChange: (next: StudioSettings) => void;
  onNotify: (msg: string) => void;
}) {
  const [caption, setCaption] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [depositAmount, setDepositAmount] = useState(
    String(settings.depositAmount)
  );
  const [whatsappPhone, setWhatsappPhone] = useState(settings.whatsappPhone);
  const [savingConfig, setSavingConfig] = useState(false);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || uploading) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.set('file', selectedFile);
      formData.set('caption', caption);
      const res = await fetch('/api/admin/gallery', {
        method: 'POST',
        body: formData,
      });
      const data = (await res.json()) as {
        error?: string;
        photo?: GalleryPhoto;
      };
      if (!res.ok || !data.photo) {
        onNotify(data.error || 'No se pudo subir la imagen.');
        return;
      }
      onPhotosChange([data.photo, ...photos]);
      setCaption('');
      setSelectedFile(null);
      onNotify('Foto subida a la galería.');
    } catch {
      onNotify('Error de red al subir foto.');
    } finally {
      setUploading(false);
    }
  };

  const handleToggleVisible = async (photo: GalleryPhoto) => {
    try {
      const res = await fetch(`/api/admin/gallery/${photo.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVisible: !photo.isVisible }),
      });
      const data = (await res.json()) as {
        error?: string;
        photo?: GalleryPhoto;
      };
      if (!res.ok || !data.photo) {
        onNotify(data.error || 'No se pudo actualizar la foto.');
        return;
      }
      onPhotosChange(
        photos.map((p) => (p.id === photo.id ? data.photo! : p))
      );
    } catch {
      onNotify('Error de red.');
    }
  };

  const handleDeletePhoto = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/gallery/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        onNotify('No se pudo eliminar la foto.');
        return;
      }
      onPhotosChange(photos.filter((p) => p.id !== id));
      onNotify('Foto eliminada.');
    } catch {
      onNotify('Error de red al eliminar foto.');
    }
  };

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    try {
      const res = await fetch('/api/admin/schedule', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          depositAmount: Number(depositAmount),
          whatsappPhone,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        onNotify(data.error || 'No se pudo guardar la configuración.');
        return;
      }
      onSettingsChange({
        ...settings,
        depositAmount: Number(depositAmount),
        whatsappPhone,
      });
      onNotify('Anticipo y WhatsApp receptor actualizados.');
    } catch {
      onNotify('Error de red al guardar configuración.');
    } finally {
      setSavingConfig(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Studio Deposit & WhatsApp Settings */}
      <div className="rounded-2xl bg-goth-900 border border-lilac-500/30 p-4 space-y-3">
        <h3 className="text-sm font-bold text-white">
          Configuración General (Anticipo y WhatsApp)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="admin-deposit-amount"
              className="block text-[11px] font-mono text-slate-300 mb-1"
            >
              Anticipo fijo reglamentario (MXN)
            </label>
            <input
              id="admin-deposit-amount"
              type="number"
              min="0"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              className="w-full rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white font-mono"
            />
          </div>

          <div>
            <label
              htmlFor="admin-whatsapp-phone"
              className="block text-[11px] font-mono text-slate-300 mb-1"
            >
              WhatsApp receptor JS Nails (con código 52)
            </label>
            <input
              id="admin-whatsapp-phone"
              type="tel"
              value={whatsappPhone}
              onChange={(e) => setWhatsappPhone(e.target.value)}
              className="w-full rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white font-mono"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={savingConfig}
          onClick={handleSaveConfig}
          className="px-4 py-2 rounded-xl bg-lilac-600 hover:bg-lilac-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{savingConfig ? 'Guardando...' : 'Guardar Configuración'}</span>
        </button>
      </div>

      {/* Upload Photo to Gallery */}
      <form
        onSubmit={handleUpload}
        className="rounded-2xl bg-goth-900 border border-slate-800 p-4 space-y-3"
      >
        <h3 className="text-sm font-bold text-white">
          Subir Foto al Portafolio
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
            className="text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-lilac-950 file:text-lilac-200 file:font-semibold"
          />
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Descripción del set (opcional)"
            className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            disabled={!selectedFile || uploading}
            className="px-4 py-2 rounded-xl bg-lilac-600 hover:bg-lilac-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? 'Subiendo...' : 'Subir Foto'}</span>
          </button>
        </div>
      </form>

      {/* Gallery Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {photos.map((photo) => (
          <div
            key={photo.id}
            className="rounded-2xl bg-goth-900 border border-slate-800 overflow-hidden flex flex-col"
          >
            <div className="relative aspect-square bg-goth-950">
              <Image
                src={photo.imageUrl}
                alt={photo.caption || 'Set JS Nails'}
                width={320}
                height={320}
                className={`w-full h-full object-cover ${
                  photo.isVisible ? '' : 'opacity-40'
                }`}
              />
            </div>
            <div className="p-2.5 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-300 truncate">
                {photo.caption || 'Set JS Nails'}
              </span>
              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  type="button"
                  aria-label={photo.isVisible ? 'Ocultar foto' : 'Mostrar foto'}
                  onClick={() => handleToggleVisible(photo)}
                  className="p-1 text-slate-300 hover:text-lilac-300 cursor-pointer"
                >
                  {photo.isVisible ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Eliminar foto"
                  onClick={() => handleDeletePhoto(photo.id)}
                  className="p-1 text-rose-400 hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
