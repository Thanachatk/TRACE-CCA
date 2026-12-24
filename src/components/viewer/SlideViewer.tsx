import React, { useEffect, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Layers,
  Grid,
  Flame,
  Scan,
  Tag,
  SlidersHorizontal,
  ShieldAlert,
  Crosshair,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { Language, PathologyCase, RiskLevel } from '../../types/onco';

interface SlideViewerProps {
  activeCase: PathologyCase;
  selectedRoiId: string;
  onSelectRoi: (roiId: string) => void;
  highlightedClaimRoiId?: string | null;
  lang: Language;
}

const riskStroke: Record<RiskLevel, string> = {
  high: '#F43F5E',
  moderate: '#F59E0B',
  low: '#10B981',
  insufficient: '#94A3B8',
};

const riskFill: Record<RiskLevel, string> = {
  high: 'rgba(244, 63, 94, 0.14)',
  moderate: 'rgba(245, 158, 11, 0.14)',
  low: 'rgba(16, 185, 129, 0.10)',
  insufficient: 'rgba(100, 116, 139, 0.18)',
};

const riskPinClass: Record<RiskLevel, string> = {
  high: 'bg-rose-600 text-white border-rose-300',
  moderate: 'bg-amber-500 text-white border-amber-200',
  low: 'bg-emerald-600 text-white border-emerald-300',
  insufficient: 'bg-slate-700 text-slate-100 border-slate-400 border-dashed',
};

export function SlideViewer({
  activeCase,
  selectedRoiId,
  onSelectRoi,
  highlightedClaimRoiId,
  lang,
}: SlideViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const stageRef = useRef<HTMLDivElement>(null);
  const imageLayerRef = useRef<HTMLDivElement>(null);

  // Layer toggles
  const [showContours, setShowContours] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [heatmapOpacity, setHeatmapOpacity] = useState(0.45);

  // Optical calibration
  const [showAdjust, setShowAdjust] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(104);

  // Cursor telemetry
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);
  const [stageWidthPx, setStageWidthPx] = useState(640);

  useEffect(() => {
    if (!stageRef.current) return;
    const observer = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 0) setStageWidthPx(w);
    });
    observer.observe(stageRef.current);
    return () => observer.disconnect();
  }, []);

  // Reset view when switching case
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setBrightness(100);
    setContrast(104);
  }, [activeCase.id]);

  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const focusOnRoi = (roiId: string) => {
    const roi = activeCase.rois.find((r) => r.id === roiId);
    if (!roi || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const targetZoom = 1.9;
    const cx = roi.bbox.x + roi.bbox.w / 2;
    const cy = roi.bbox.y + roi.bbox.h / 2;
    // Translate center of ROI to center of stage
    const dx = ((50 - cx) / 100) * rect.width * targetZoom;
    const dy = ((50 - cy) / 100) * rect.height * targetZoom;
    setZoom(targetZoom);
    setPan({ x: dx, y: dy });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (imageLayerRef.current) {
      const rect = imageLayerRef.current.getBoundingClientRect();
      const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const relY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      setCursorCoords({
        x: Math.round(relX * activeCase.imageWidthPx),
        y: Math.round(relY * activeCase.imageHeightPx),
      });
    }
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({ x: dragStartRef.current.panX + dx, y: dragStartRef.current.panY + dy });
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.18 : -0.18;
    setZoom((z) => {
      const next = Math.max(1, Math.min(3.5, Number((z + delta).toFixed(2))));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  // Continuous scale bar derived from rendered stage width, zoom, and micronsPerPixel
  const fovUm = (activeCase.imageWidthPx * activeCase.micronsPerPixel) / zoom;
  const pxPerUm = stageWidthPx / Math.max(1, fovUm);
  const candidates = [50, 100, 200, 250, 500];
  const scaleUm =
    candidates.find((um) => um * pxPerUm >= 68 && um * pxPerUm <= 160) ||
    (fovUm < 600 ? 50 : fovUm < 1400 ? 100 : 250);
  const scaleWidthPx = Math.max(52, Math.min(170, Math.round(scaleUm * pxPerUm)));

  return (
    <div className="flex flex-col rounded-2xl overflow-hidden border border-slate-800/80 shadow-sm bg-[#0B1218]">
      {/* Viewer Top Toolbar */}
      <div className="px-3 py-2 bg-[#101923] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-slate-200">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 pr-1.5 border-r border-slate-700/80 mr-1">
            <Layers className="w-3.5 h-3.5 text-teal-400" />
            {lang === 'th' ? 'เลเยอร์' : 'Layers'}
          </span>

          <LayerToggle
            active={showContours}
            onClick={() => setShowContours((v) => !v)}
            icon={<Scan className="w-3.5 h-3.5" />}
            label={lang === 'th' ? 'ขอบเขต' : 'Contours'}
          />
          <LayerToggle
            active={showHeatmap}
            onClick={() => setShowHeatmap((v) => !v)}
            icon={<Flame className="w-3.5 h-3.5" />}
            label={lang === 'th' ? 'MIL Heatmap' : 'MIL Heatmap'}
            disabled={!activeCase.quality.isSufficient}
          />
          <LayerToggle
            active={showGrid}
            onClick={() => setShowGrid((v) => !v)}
            icon={<Grid className="w-3.5 h-3.5" />}
            label={lang === 'th' ? 'กริด Tile' : 'Tile Grid'}
          />
          <LayerToggle
            active={showLabels}
            onClick={() => setShowLabels((v) => !v)}
            icon={<Tag className="w-3.5 h-3.5" />}
            label={lang === 'th' ? 'ป้าย ROI' : 'ROI Pins'}
          />
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => focusOnRoi(selectedRoiId)}
            title={lang === 'th' ? 'ซูมไปที่ ROI ที่เลือก' : 'Focus active ROI'}
            className="h-7 px-2 rounded-md text-[11px] font-medium text-teal-300 bg-teal-950/70 hover:bg-teal-900/80 border border-teal-700/50 inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Crosshair className="w-3 h-3" />
            <span className="hidden sm:inline">{lang === 'th' ? 'โฟกัส ROI' : 'Focus ROI'}</span>
          </button>

          <button
            onClick={() => setShowAdjust((v) => !v)}
            title={lang === 'th' ? 'ปรับแสง/ความคมชัด' : 'Adjust optical view'}
            className={cn(
              'h-7 w-7 rounded-md inline-flex items-center justify-center border cursor-pointer transition-colors',
              showAdjust
                ? 'bg-slate-700 text-white border-slate-500'
                : 'text-slate-400 hover:text-white border-transparent hover:bg-slate-800'
            )}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-slate-700 mx-0.5" />

          <button
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.3).toFixed(2))))}
            className="h-7 w-7 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 inline-flex items-center justify-center cursor-pointer"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[11px] text-slate-300 w-10 text-center tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.3).toFixed(2))))}
            className="h-7 w-7 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 inline-flex items-center justify-center cursor-pointer"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleReset}
            className="h-7 w-7 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 inline-flex items-center justify-center cursor-pointer"
            aria-label="Reset zoom"
            title={lang === 'th' ? 'รีเซ็ตมุมมอง' : 'Reset view'}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Adjustment popover bar */}
      {showAdjust && (
        <div className="px-4 py-2 bg-[#14202C] border-b border-slate-800 flex flex-wrap items-center gap-5 text-[11px] text-slate-300">
          <label className="flex items-center gap-2">
            <span>{lang === 'th' ? 'ความสว่าง' : 'Brightness'}</span>
            <input
              type="range"
              min={70}
              max={140}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              className="w-24 accent-teal-500 cursor-pointer"
            />
            <span className="font-mono w-9 tabular-nums">{brightness}%</span>
          </label>
          <label className="flex items-center gap-2">
            <span>{lang === 'th' ? 'คอนทราสต์' : 'Contrast'}</span>
            <input
              type="range"
              min={70}
              max={150}
              value={contrast}
              onChange={(e) => setContrast(Number(e.target.value))}
              className="w-24 accent-teal-500 cursor-pointer"
            />
            <span className="font-mono w-9 tabular-nums">{contrast}%</span>
          </label>
          {activeCase.quality.isSufficient && (
            <label className="flex items-center gap-2">
              <span>{lang === 'th' ? 'ความโปร่งแสง Heatmap' : 'Heatmap Opacity'}</span>
              <input
                type="range"
                min={15}
                max={90}
                value={Math.round(heatmapOpacity * 100)}
                onChange={(e) => setHeatmapOpacity(Number(e.target.value) / 100)}
                className="w-24 accent-rose-500 cursor-pointer"
              />
              <span className="font-mono w-9 tabular-nums">{Math.round(heatmapOpacity * 100)}%</span>
            </label>
          )}
        </div>
      )}

      {/* Optical Stage */}
      <div
        ref={stageRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          handleMouseUp();
          setCursorCoords(null);
        }}
        onWheel={handleWheel}
        className={cn(
          'relative w-full aspect-[4/3] sm:aspect-[16/10] max-h-[540px] optical-stage-bg overflow-hidden select-none',
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        )}
      >
        <div
          ref={imageLayerRef}
          className="absolute inset-0 transition-transform duration-150 ease-out"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
            transitionDuration: isDragging ? '0ms' : '220ms',
          }}
        >
          {/* Base Medical Slide Image */}
          <img
            src={activeCase.imageUrl}
            alt={activeCase.primaryFindingEn}
            draggable={false}
            className="w-full h-full object-cover"
            style={{
              filter: `brightness(${brightness}%) contrast(${contrast}%)`,
            }}
          />

          {/* Foundation Model Tile Grid */}
          {showGrid && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(45,212,191,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(45,212,191,0.22) 1px, transparent 1px)',
                backgroundSize: '6.25% 8.333%',
              }}
            />
          )}

          {/* MIL Attention Heatmap SVG — multiply keeps high contrast on brightfield H&E */}
          {showHeatmap && activeCase.quality.isSufficient && (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none mix-blend-multiply"
              style={{ opacity: heatmapOpacity }}
            >
              <defs>
                {activeCase.rois.map((roi) => {
                  const isHigh = roi.risk === 'high';
                  const isMod = roi.risk === 'moderate';
                  if (roi.risk === 'low') return null;
                  return (
                    <radialGradient key={`grad-${roi.id}`} id={`heat-${roi.id}`} cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor={isHigh ? '#FF2E54' : '#FBBF24'} stopOpacity="0.95" />
                      <stop offset="45%" stopColor={isHigh ? '#FB923C' : '#F59E0B'} stopOpacity="0.55" />
                      <stop offset="100%" stopColor={isMod ? '#F59E0B' : '#EA580C'} stopOpacity="0" />
                    </radialGradient>
                  );
                })}
              </defs>
              {activeCase.rois.map(
                (roi) =>
                  roi.risk !== 'low' && (
                    <circle
                      key={`hm-${roi.id}`}
                      cx={roi.heatmapCenter.x}
                      cy={roi.heatmapCenter.y}
                      r={roi.heatmapCenter.r}
                      fill={`url(#heat-${roi.id})`}
                    />
                  )
              )}
            </svg>
          )}

          {/* Segmentation Polygons */}
          {showContours && (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full"
            >
              {activeCase.rois.map((roi) => {
                const isSelected = roi.id === selectedRoiId;
                const isClaimFocus = roi.id === highlightedClaimRoiId;
                const stroke = riskStroke[roi.risk];
                return (
                  <g
                    key={roi.id}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectRoi(roi.id);
                    }}
                  >
                    <polygon
                      points={roi.polygon}
                      fill={isSelected || isClaimFocus ? riskFill[roi.risk] : 'transparent'}
                      stroke={stroke}
                      strokeWidth={isSelected || isClaimFocus ? 2.6 : 1.5}
                      strokeDasharray={roi.risk === 'insufficient' ? '5 3' : isSelected ? undefined : '4 3'}
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                );
              })}
            </svg>
          )}

          {/* ROI Floating Pin Labels */}
          {showLabels &&
            activeCase.rois.map((roi) => {
              const isSelected = roi.id === selectedRoiId;
              return (
                <button
                  key={`pin-${roi.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectRoi(roi.id);
                  }}
                  style={{
                    left: `${roi.bbox.x}%`,
                    top: `${Math.max(2, roi.bbox.y - 3)}%`,
                    transform: `scale(${Math.max(0.6, 1 / zoom)})`,
                    transformOrigin: 'top left',
                  }}
                  className={cn(
                    'absolute z-10 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold font-mono border shadow-lg transition-all cursor-pointer whitespace-nowrap',
                    riskPinClass[roi.risk],
                    isSelected ? 'ring-2 ring-white scale-105' : 'opacity-90 hover:opacity-100'
                  )}
                >
                  <span>{roi.code}</span>
                  {roi.risk !== 'insufficient' && (
                    <span className="opacity-90">MIL {roi.milAttentionScore}</span>
                  )}
                </button>
              );
            })}
        </div>

        {/* Abstained Quality Gate Overlay Banner */}
        {!activeCase.quality.isSufficient && (
          <div className="pointer-events-none absolute top-3 left-3 right-3 sm:right-auto sm:max-w-md z-20 rounded-xl bg-slate-950/88 backdrop-blur-md border border-slate-500/70 border-dashed px-3.5 py-2.5 text-slate-100 shadow-2xl">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-[11px] leading-snug">
                <p className="font-semibold text-amber-300">
                  {lang === 'th'
                    ? 'ระงับ Heatmap และการวินิจฉัย — ไม่ผ่านเกณฑ์คุณภาพภาพ'
                    : 'Diagnostic Heatmap Suppressed — QC Gate Failed'}
                </p>
                <p className="text-slate-300 mt-0.5">
                  {lang === 'th'
                    ? 'หลัก “ไม่มีหลักฐาน ไม่สรุป” ปิดการคาดเดามะเร็งเมื่อภาพเบลอหรือมี Artifact สูง'
                    : '“No Evidence, No Claim” blocks ungrounded overlays on degraded slides.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Scale Bar Overlay (Bottom Left) */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-20 bg-slate-950/75 backdrop-blur-sm border border-white/10 rounded-lg px-2.5 py-1.5 text-white">
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono mb-1">
            <span>{scaleUm} µm</span>
            <span className="text-slate-400">{activeCase.magnification.split(' ')[0]}</span>
          </div>
          <div
            className="h-[3px] bg-white rounded-full relative transition-all duration-200"
            style={{ width: `${scaleWidthPx}px` }}
          >
            <span className="absolute left-0 -top-[2px] w-[1.5px] h-[7px] bg-white" />
            <span className="absolute right-0 -top-[2px] w-[1.5px] h-[7px] bg-white" />
          </div>
        </div>

        {/* Telemetry Readout (Bottom Right) */}
        <div className="pointer-events-none hidden sm:flex items-center gap-3 absolute bottom-3 right-3 z-20 bg-slate-950/75 backdrop-blur-sm border border-white/10 rounded-lg px-2.5 py-1.5 text-[10px] font-mono text-slate-300 tabular-nums">
          <span>
            {cursorCoords
              ? `X:${cursorCoords.x}  Y:${cursorCoords.y} px`
              : `${activeCase.imageWidthPx}×${activeCase.imageHeightPx} px`}
          </span>
          <span className="text-slate-600">|</span>
          <span>{activeCase.stain}</span>
          <span className="text-slate-600">|</span>
          <span>{activeCase.scanner}</span>
        </div>
      </div>

      {/* Viewer Footer Legend */}
      <div className="px-3.5 py-2 bg-[#101923] border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <LegendDot color="bg-rose-500" label={lang === 'th' ? 'ความเสี่ยงสูง (ตรวจก่อน)' : 'High Priority'} />
          <LegendDot color="bg-amber-500" label={lang === 'th' ? 'ก้ำกึ่ง / ปานกลาง' : 'Atypical / Moderate'} />
          <LegendDot color="bg-emerald-500" label={lang === 'th' ? 'เนื้อเยื่อปกติ' : 'Normal Baseline'} />
          <LegendDot color="bg-slate-400 border border-dashed border-slate-200" label={lang === 'th' ? 'หลักฐานไม่พอ (Abstain)' : 'Insufficient Evidence'} />
        </div>
        <span className="text-[10px] text-slate-500">
          {lang === 'th' ? 'ลากเพื่อเลื่อน · เลื่อนลูกกลิ้งเพื่อซูม · คลิกป้าย ROI เพื่อวิเคราะห์' : 'Drag to pan · Scroll to zoom · Click ROI pins to inspect'}
        </span>
      </div>
    </div>
  );
}

function LayerToggle({
  active,
  onClick,
  icon,
  label,
  disabled,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'h-7 px-2 rounded-md text-[11px] font-medium inline-flex items-center gap-1 border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed',
        active
          ? 'bg-slate-700/90 text-white border-slate-500/80'
          : 'bg-transparent text-slate-400 border-transparent hover:bg-slate-800 hover:text-slate-200'
      )}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn('w-2.5 h-2.5 rounded-sm shrink-0', color)} />
      <span>{label}</span>
    </span>
  );
}
