import React, { useRef, useState } from 'react';
import { ChevronLeft, Crosshair, RotateCcw, Upload } from 'lucide-react';
import {
  CAR_MODELS,
  PAINT_COLORS,
  PLATE_STYLES,
  RIM_FINISHES,
} from '../data/catalog';
import {
  AppSettings,
  ColorTheme,
  HeadlightPoint,
  PlateStyleId,
  RimFinishId,
} from '../types';
import { CarStage } from './CarStage';

interface CarLibraryViewProps {
  settings: AppSettings;
  theme: ColorTheme;
  onSave: (partial: Partial<AppSettings>) => void;
  onCancel: () => void;
}

export const CarLibraryView: React.FC<CarLibraryViewProps> = ({
  settings,
  theme,
  onSave,
  onCancel,
}) => {
  const [draftCarId, setDraftCarId] = useState(settings.carId);
  const [draftPaintId, setDraftPaintId] = useState(settings.paintId);
  const [draftRimId, setDraftRimId] = useState<RimFinishId>(settings.rimId);
  const [draftPlateStyle, setDraftPlateStyle] = useState<PlateStyleId>(settings.plateStyle);
  const [draftPlateText, setDraftPlateText] = useState(settings.plateText);
  const [draftCustomPhoto, setDraftCustomPhoto] = useState<string | null>(settings.customCarPhoto);
  const [draftHeadlights, setDraftHeadlights] = useState<[HeadlightPoint, HeadlightPoint]>(
    settings.customHeadlights
  );
  const [calibratingIndex, setCalibratingIndex] = useState<0 | 1 | null>(null);
  const [previewLights, setPreviewLights] = useState(settings.headlightsOn);
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Sedan' | 'Hatchback' | 'SUV' | 'Sport'>('All');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeCar = CAR_MODELS.find((c) => c.id === draftCarId) ?? CAR_MODELS[0];
  const activePaint = PAINT_COLORS.find((p) => p.id === draftPaintId) ?? PAINT_COLORS[0];

  const filteredCars =
    categoryFilter === 'All'
      ? CAR_MODELS
      : CAR_MODELS.filter((c) => c.category === categoryFilter);

  const handlePhotoUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftCustomPhoto(reader.result);
        setCalibratingIndex(0);
        setPreviewLights(true);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCalibratePoint = (pt: HeadlightPoint) => {
    if (calibratingIndex === null) return;
    const next: [HeadlightPoint, HeadlightPoint] = [...draftHeadlights] as [
      HeadlightPoint,
      HeadlightPoint,
    ];
    next[calibratingIndex] = pt;
    setDraftHeadlights(next);
    if (calibratingIndex === 0) {
      setCalibratingIndex(1);
    } else {
      setCalibratingIndex(null);
      setPreviewLights(true);
    }
  };

  const handleApply = () => {
    onSave({
      carId: draftCarId,
      paintId: draftPaintId,
      rimId: draftRimId,
      plateStyle: draftPlateStyle,
      plateText: draftPlateText.toUpperCase().slice(0, 10),
      customCarPhoto: draftCustomPhoto,
      customHeadlights: draftHeadlights,
      headlightsOn: previewLights,
    });
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#08090c] p-4 lg:p-5 pb-20 sm:pb-5 overflow-y-auto lg:overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            aria-label="Back"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.12] bg-[#12151b] text-white hover:bg-white/15"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="font-display text-lg font-semibold tracking-[0.16em] text-white uppercase leading-tight">
              CAR LIBRARY
            </h1>
            <p className="text-xs text-zinc-400">
              {activeCar.brand} {activeCar.model} · {activePaint.name} · {activeCar.years}
            </p>
          </div>
        </div>

        {/* Category filter tabs */}
        <div className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#11141a] p-1 overflow-x-auto no-scrollbar">
          {(['All', 'Sedan', 'Hatchback', 'SUV', 'Sport'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[36px] rounded-full px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-white text-[#08090c]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Body */}
      <div className="flex flex-1 flex-col lg:flex-row gap-4 min-h-0">
        {/* Left Studio Preview & Customization Controls */}
        <div className="flex flex-1 flex-col justify-between gap-3 min-w-0">
          {/* Studio Preview Card */}
          <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden rounded-3xl border border-white/[0.08] bg-[#08090c] min-h-[220px] p-2">
            <CarStage
              car={activeCar}
              paintId={draftPaintId}
              rimId={draftRimId}
              plateStyle={draftPlateStyle}
              plateText={draftPlateText}
              customPhoto={draftCustomPhoto}
              customHeadlights={draftHeadlights}
              headlightsOn={previewLights}
              calibratingIndex={calibratingIndex}
              onCalibratePoint={handleCalibratePoint}
              className="max-h-[320px] max-w-[680px]"
            />

            {calibratingIndex !== null && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-black/80 px-4 py-1.5 text-xs font-semibold text-white border border-white/20 backdrop-blur-md">
                Tap the {calibratingIndex === 0 ? 'left' : 'right'} headlight on your car
              </div>
            )}

            <div className="flex w-full items-center justify-between px-3 pb-1 text-xs">
              <span className="font-display text-sm font-medium text-white">
                {draftCustomPhoto ? 'Custom Uploaded Car' : `${activeCar.brand} ${activeCar.model}`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewLights((p) => !p)}
                  className="rounded-full border border-white/[0.12] bg-white/[0.05] px-3 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-white/10"
                >
                  Lights: {previewLights ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.05] px-3 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-white/10"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Own photo</span>
                </button>
                {draftCustomPhoto && (
                  <>
                    <button
                      type="button"
                      onClick={() => setCalibratingIndex(0)}
                      className="flex items-center gap-1 rounded-full border border-white/[0.12] bg-white/[0.05] px-3 py-1.5 text-[11px] text-zinc-200 hover:bg-white/10"
                      title="Set headlight positions"
                    >
                      <Crosshair className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftCustomPhoto(null);
                        setCalibratingIndex(null);
                      }}
                      className="flex items-center gap-1 rounded-full border border-white/[0.12] bg-white/[0.05] px-3 py-1.5 text-[11px] text-zinc-300 hover:bg-white/10"
                      title="Reset to studio car"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handlePhotoUpload(f);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>
          </div>

          {/* Paint Swatches + Rim Finish + Number Plate Strip */}
          <div className="grid gap-3 rounded-3xl border border-white/[0.08] bg-[#11141a] p-4">
            {/* Paint Colour Row */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold tracking-[0.16em] text-zinc-400 uppercase">
                  Colour
                </span>
                <span className="text-xs text-zinc-300">{activePaint.name}</span>
              </div>
              <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-1">
                {PAINT_COLORS.map((paint) => {
                  const selected = draftPaintId === paint.id;
                  return (
                    <button
                      key={paint.id}
                      type="button"
                      title={paint.name}
                      onClick={() => {
                        setDraftCustomPhoto(null);
                        setDraftPaintId(paint.id);
                      }}
                      className={`h-9 w-9 shrink-0 rounded-full transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-white ${
                        selected ? 'ring-2 ring-white ring-offset-2 ring-offset-[#11141a] scale-105' : 'border border-white/15'
                      }`}
                      style={{ backgroundColor: paint.swatch }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Rims + Plate Row */}
            <div className="grid sm:grid-cols-2 gap-3 pt-1 border-t border-white/[0.06]">
              <div>
                <span className="block text-[11px] font-semibold tracking-[0.16em] text-zinc-400 uppercase mb-2">
                  Rim Finish
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {RIM_FINISHES.map((rim) => (
                    <button
                      key={rim.id}
                      type="button"
                      onClick={() => setDraftRimId(rim.id)}
                      className={`flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-[11px] font-medium transition-colors ${
                        draftRimId === rim.id
                          ? 'border-white/50 bg-white/12 text-white'
                          : 'border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-white'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-white/25"
                        style={{ backgroundColor: rim.swatch }}
                      />
                      <span>{rim.name.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-semibold tracking-[0.16em] text-zinc-400 uppercase mb-2">
                  Number Plate
                </span>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Plate style"
                    value={draftPlateStyle}
                    onChange={(e) => setDraftPlateStyle(e.target.value as PlateStyleId)}
                    className="h-10 rounded-xl border border-white/[0.12] bg-[#0b0d12] px-2.5 text-xs text-white focus:outline-none focus:border-white/30"
                  >
                    {PLATE_STYLES.map((ps) => (
                      <option key={ps.id} value={ps.id}>
                        {ps.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={draftPlateText}
                    maxLength={10}
                    onChange={(e) => setDraftPlateText(e.target.value.toUpperCase())}
                    placeholder="ABC 123"
                    className="h-10 min-w-0 flex-1 rounded-xl border border-white/[0.12] bg-[#0b0d12] px-3 font-mono-num text-xs font-semibold uppercase tracking-wider text-white focus:outline-none focus:border-white/30"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Model Grid & Action Footer */}
        <div className="flex w-full lg:w-[360px] xl:w-[400px] shrink-0 flex-col gap-3 min-h-[300px] lg:min-h-0">
          <div className="flex-1 overflow-y-auto dark-scroll pr-1">
            <div className="grid grid-cols-2 gap-2.5">
              {filteredCars.map((c) => {
                const selected = !draftCustomPhoto && draftCarId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setDraftCustomPhoto(null);
                      setDraftCarId(c.id);
                    }}
                    className={`group flex flex-col overflow-hidden rounded-2xl border p-2 text-left transition-all ${
                      selected
                        ? 'bg-[#161a24]'
                        : 'border-white/[0.08] bg-[#11141a] hover:border-white/25'
                    }`}
                    style={selected ? { borderColor: theme.accent } : undefined}
                  >
                    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#08090c]">
                      <img
                        src={c.image}
                        alt={`${c.brand} ${c.model}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-2 px-1">
                      <div className="text-xs font-semibold text-white truncate">
                        {c.brand} {c.model}
                      </div>
                      <div className="text-[10px] text-zinc-500">{c.years}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Save / Cancel Buttons */}
          <div className="grid grid-cols-2 gap-2.5 shrink-0 pt-1">
            <button
              type="button"
              onClick={handleApply}
              className="min-h-[48px] rounded-full bg-white text-xs font-semibold tracking-[0.12em] text-[#08090c] transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              USE THIS CAR
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[48px] rounded-full border border-white/[0.14] bg-[#14171f] text-xs font-semibold tracking-[0.12em] text-zinc-200 hover:bg-white/10"
            >
              CANCEL
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
