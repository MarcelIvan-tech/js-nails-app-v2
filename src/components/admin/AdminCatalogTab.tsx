'use client';

import React, { useState } from 'react';
import { Plus, Save, Search } from 'lucide-react';
import type {
  DecorFilterCategory,
  ServiceItem,
  ServiceStep,
} from '@/lib/types';

export function AdminCatalogTab({
  services,
  onServicesChange,
  onNotify,
}: {
  services: ServiceItem[];
  onServicesChange: (next: ServiceItem[]) => void;
  onNotify: (msg: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [stepFilter, setStepFilter] = useState<string>('all');
  const [drafts, setDrafts] = useState<
    Record<string, { price: string; name: string; isActive: boolean }>
  >({});
  const [savingCode, setSavingCode] = useState<string | null>(null);

  // New service creator state
  const [newStep, setNewStep] = useState<ServiceStep>('decor');
  const [newSubCat, setNewSubCat] =
    useState<Exclude<DecorFilterCategory, 'all'>>('efectos');
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('20');
  const [newUnit, setNewUnit] = useState('Por uña');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);

  const visibleServices = services.filter((s) => {
    if (stepFilter !== 'all' && s.step !== stepFilter) return false;
    if (
      query.trim() &&
      !s.name.toLowerCase().includes(query.trim().toLowerCase()) &&
      !s.id.toLowerCase().includes(query.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const getDraft = (s: ServiceItem) =>
    drafts[s.id] ?? {
      price: String(s.price),
      name: s.name,
      isActive: s.isActive !== false,
    };

  const setDraftField = (
    s: ServiceItem,
    patch: Partial<{ price: string; name: string; isActive: boolean }>
  ) => {
    const cur = getDraft(s);
    setDrafts((prev) => ({
      ...prev,
      [s.id]: { ...cur, ...patch },
    }));
  };

  const handleSaveService = async (s: ServiceItem) => {
    const draft = getDraft(s);
    setSavingCode(s.id);
    try {
      const res = await fetch(`/api/admin/services/${s.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: draft.name,
          price: Number(draft.price),
          isActive: draft.isActive,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        service?: ServiceItem;
      };
      if (!res.ok || !data.service) {
        onNotify(data.error || 'No se pudo actualizar el servicio.');
        return;
      }
      onServicesChange(
        services.map((item) => (item.id === s.id ? data.service! : item))
      );
      onNotify(`Servicio "${data.service.name}" actualizado.`);
    } catch {
      onNotify('Error de red al guardar servicio.');
    } finally {
      setSavingCode(null);
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      const res = await fetch('/api/admin/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: newStep,
          subCategory: newStep === 'decor' ? newSubCat : null,
          name: newName,
          price: Number(newPrice),
          unit: newUnit,
          description: newDesc,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        service?: ServiceItem;
      };
      if (!res.ok || !data.service) {
        onNotify(data.error || 'No se pudo agregar el servicio.');
        return;
      }
      onServicesChange([...services, data.service]);
      setNewName('');
      setNewDesc('');
      onNotify(`Nuevo servicio "${data.service.name}" agregado.`);
    } catch {
      onNotify('Error de red al agregar servicio.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Add New Service Form */}
      <form
        onSubmit={handleCreateService}
        className="rounded-2xl bg-goth-900 border border-lilac-500/30 p-4 space-y-3"
      >
        <div className="flex items-center gap-2 text-xs font-bold text-lilac-200 uppercase tracking-wider font-mono">
          <Plus className="w-4 h-4 text-lilac-300" />
          <span>Agregar Nuevo Concepto</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <select
            value={newStep}
            onChange={(e) => setNewStep(e.target.value as ServiceStep)}
            className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white"
          >
            <option value="decor">Decoración / Nail Art</option>
            <option value="base_natural">Uña Natural</option>
            <option value="base_presson">Press On Kits</option>
            <option value="retiro">Retiro Previo</option>
          </select>

          {newStep === 'decor' && (
            <select
              value={newSubCat}
              onChange={(e) =>
                setNewSubCat(
                  e.target.value as Exclude<DecorFilterCategory, 'all'>
                )
              }
              className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white"
            >
              <option value="efectos">Efectos</option>
              <option value="charms">Charms & Pedrería</option>
              <option value="stickers">Stickers</option>
              <option value="relieve">Relieve 3D</option>
              <option value="art">Hand-Painted</option>
            </select>
          )}

          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nombre del servicio"
            className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white"
          />

          <input
            type="number"
            min="0"
            required
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
            placeholder="Precio MXN"
            className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white font-mono"
          />

          <input
            type="text"
            required
            value={newUnit}
            onChange={(e) => setNewUnit(e.target.value)}
            placeholder="Unidad (ej. Por uña)"
            className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white"
          />

          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Descripción breve (opcional)"
            className="rounded-xl bg-goth-850 border border-slate-700 px-3 py-2 text-xs text-white sm:col-span-2"
          />

          <button
            type="submit"
            disabled={creating}
            className="rounded-xl bg-lilac-600 hover:bg-lilac-500 text-white text-xs font-bold px-4 py-2 cursor-pointer"
          >
            {creating ? 'Agregando...' : 'Agregar Servicio'}
          </button>
        </div>
      </form>

      {/* Search & Filter */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar servicio o código..."
            className="w-full rounded-xl bg-goth-900 border border-slate-700 pl-8 pr-3 py-2 text-xs text-white"
          />
        </div>
        <select
          value={stepFilter}
          onChange={(e) => setStepFilter(e.target.value)}
          className="rounded-xl bg-goth-900 border border-slate-700 px-3 py-2 text-xs text-white"
        >
          <option value="all">Todos ({services.length})</option>
          <option value="base_natural">Uña Natural</option>
          <option value="base_extension">Extensiones (#1-#8)</option>
          <option value="base_presson">Press On Kits</option>
          <option value="retiro">Retiros</option>
          <option value="decor">Decoraciones</option>
        </select>
      </div>

      {/* Inline Service Rows */}
      <div className="space-y-2.5">
        {visibleServices.map((s) => {
          const draft = getDraft(s);
          return (
            <div
              key={s.id}
              className="rounded-2xl bg-goth-900 border border-slate-800 p-3.5 flex flex-wrap items-center gap-2.5"
            >
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-goth-850 text-lilac-300 border border-lilac-500/30">
                {s.id}
              </span>

              <input
                type="text"
                aria-label={`Nombre de ${s.name}`}
                value={draft.name}
                onChange={(e) => setDraftField(s, { name: e.target.value })}
                className="flex-1 min-w-[180px] rounded-xl bg-goth-850 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
              />

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-400 font-mono">$</span>
                <input
                  type="number"
                  min="0"
                  aria-label={`Precio de ${s.name}`}
                  value={draft.price}
                  onChange={(e) => setDraftField(s, { price: e.target.value })}
                  className="w-20 rounded-xl bg-goth-850 border border-slate-700 px-2.5 py-1.5 text-xs text-white font-mono"
                />
              </div>

              <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isActive}
                  onChange={(e) =>
                    setDraftField(s, { isActive: e.target.checked })
                  }
                  className="accent-lilac-500"
                />
                <span>Activo</span>
              </label>

              <button
                type="button"
                aria-label={`Guardar ${s.name}`}
                disabled={savingCode === s.id}
                onClick={() => handleSaveService(s)}
                className="px-3 py-1.5 rounded-xl bg-lilac-600 hover:bg-lilac-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Guardar</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
