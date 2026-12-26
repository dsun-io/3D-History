import { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Film,
  Globe,
  Layers,
  List,
  Pause,
  Play,
  Route,
  Search,
  Sparkles,
  Tag,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  EVENT_DOMAINS,
  EventDomain,
  HISTORICAL_ERAS,
  HISTORICAL_EVENTS,
  HistoricalEra,
  HistoricalEvent,
  TIMELINE_MAX,
  TIMELINE_MIN,
} from '../data/historyData';
import {
  ALL_DOMAINS,
  filterEventsByDomains,
  formatYearDate,
  getDomainMeta,
} from '../utils/geopolitics';
import type { HoverInfo } from '../scene/SandTableCanvas';

export type PlaybackSpeed = 0.75 | 1 | 1.5 | 2;
export type DossierTab = 'event' | 'list' | 'era';

export interface ChronicleHudProps {
  year: number;
  era: HistoricalEra;
  filteredEvents: HistoricalEvent[];
  selectedEvent: HistoricalEvent | null;
  activeDomains: EventDomain[];
  isPlaying: boolean;
  playbackSpeed: PlaybackSpeed;
  cameraPreset: CameraPresetId;
  showBlocs: boolean;
  showArcs: boolean;
  showChinaLinks: boolean;
  showLabels: boolean;
  soundEnabled: boolean;
  cinematicFollow: boolean;
  dockCollapsed: boolean;
  dossierOpen: boolean;
  dossierTab: DossierTab;
  legendOpen: boolean;
  hoverInfo: HoverInfo | null;
  onYearChange: (year: number) => void;
  onTogglePlay: () => void;
  onCycleSpeed: () => void;
  onStepMilestone: (dir: 1 | -1) => void;
  onSelectEra: (era: HistoricalEra) => void;
  onSelectEvent: (event: HistoricalEvent, openDossier?: boolean) => void;
  onToggleDomain: (domain: EventDomain) => void;
  onResetDomains: () => void;
  onSelectCameraPreset: (preset: CameraPresetId) => void;
  onToggleBlocs: () => void;
  onToggleArcs: () => void;
  onToggleChinaLinks: () => void;
  onToggleLabels: () => void;
  onToggleSound: () => void;
  onToggleDock: () => void;
  onOpenDossierTab: (tab: DossierTab) => void;
  onCloseDossier: () => void;
  onToggleLegend: () => void;
}

export default function ChronicleHud({
  year,
  era,
  filteredEvents,
  selectedEvent,
  activeDomains,
  isPlaying,
  playbackSpeed,
  cameraPreset,
  showBlocs,
  showArcs,
  showChinaLinks,
  showLabels,
  soundEnabled,
  dockCollapsed,
  dossierOpen,
  dossierTab,
  legendOpen,
  hoverInfo,
  onYearChange,
  onTogglePlay,
  onCycleSpeed,
  onStepMilestone,
  onSelectEra,
  onSelectEvent,
  onToggleDomain,
  onResetDomains,
  onSelectCameraPreset,
  onToggleBlocs,
  onToggleArcs,
  onToggleChinaLinks,
  onToggleLabels,
  onToggleSound,
  onToggleDock,
  onOpenDossierTab,
  onCloseDossier,
  onToggleLegend,
}: ChronicleHudProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const formattedDate = formatYearDate(year);
  const activeEvent = selectedEvent ?? filteredEvents[0] ?? HISTORICAL_EVENTS[0];
  const activeDomainMeta = getDomainMeta(activeEvent.domain);
  const allDomainsSelected = activeDomains.length === ALL_DOMAINS.length;

  const queueIndex = useMemo(() => {
    const idx = filteredEvents.findIndex((e) => e.id === activeEvent.id);
    return idx >= 0 ? idx + 1 : 1;
  }, [filteredEvents, activeEvent.id]);

  const searchableList = useMemo(
    () => filterEventsByDomains(activeDomains, searchQuery),
    [activeDomains, searchQuery],
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Top-Left Minimal Museum Masthead + Top-Right Quick Cinematic Status */}
      <header className="pointer-events-none flex items-start justify-between gap-3 px-3 pt-3 sm:px-6 sm:pt-4">
        <div
          className="pointer-events-auto max-w-[min(540px,92vw)] border border-[#d4a853]/28 bg-[#10151e]/92 px-3.5 py-2 shadow-lg sm:px-4 sm:py-2.5"
          data-testid="era-masthead"
        >
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h1 className="font-display text-base font-bold tracking-wide text-[#f2ede2] sm:text-lg whitespace-nowrap">
              史脉沙盘
            </h1>
            <span className="text-[11px] text-[#a9b2c0] sm:text-xs whitespace-nowrap">
              1914 一战至 2026 圣诞 · 全维度 88 大历史节点
            </span>
          </div>

          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span
              className="font-mono-tabular text-sm font-semibold text-[#e5be6d] sm:text-base whitespace-nowrap"
              data-testid="current-date-label"
            >
              {formattedDate}
            </span>
            <span aria-hidden="true" className="text-[#d4a853]/45">
              ·
            </span>
            <span
              className="font-display text-xs font-semibold text-[#f2ede2] sm:text-sm"
              data-testid="current-era-name"
            >
              {era.name}
            </span>
          </div>
        </div>

        {/* Top-Right Quick Actions: Sound & Full 88-Event Index */}
        <div className="pointer-events-auto hidden items-center gap-1.5 sm:flex">
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? '关闭历史氛围音效' : '开启历史氛围音效'}
            className={`flex h-9 items-center gap-1.5 border px-3 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#e5be6d] ${
              soundEnabled
                ? 'border-[#d4a853]/55 bg-[#241f15]/95 text-[#f2cf7e]'
                : 'border-white/15 bg-[#10151e]/92 text-[#b7c0ce] hover:text-[#f2ede2]'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{soundEnabled ? '音效开' : '音效关'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              dossierOpen && dossierTab === 'list'
                ? onCloseDossier()
                : onOpenDossierTab('list')
            }
            data-testid="open-88-index-btn"
            className="flex h-9 items-center gap-1.5 border border-[#d4a853]/45 bg-[#10151e]/94 px-3 text-xs font-medium text-[#f2ede2] transition-colors hover:border-[#e5be6d] hover:bg-[#1a2230] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#e5be6d]"
          >
            <List className="h-3.5 w-3.5 text-[#e5be6d]" aria-hidden="true" />
            <span>88大事件全表</span>
          </button>
        </div>
      </header>

      {/* Cursor Hover Tooltip (no backdrop-blur over WebGL) */}
      {hoverInfo && (
        <div
          className="pointer-events-none fixed z-30 border border-[#d4a853]/40 bg-[#121720]/96 px-3 py-1.5 shadow-md"
          style={{
            left: Math.min(hoverInfo.x + 14, window.innerWidth - 240),
            top: Math.max(12, hoverInfo.y - 46),
          }}
        >
          <div className="text-xs font-semibold text-[#f2ede2] whitespace-nowrap">
            {hoverInfo.title}
          </div>
          {hoverInfo.subtitle && (
            <div className="mt-0.5 text-[11px] text-[#d4a853] whitespace-nowrap">
              {hoverInfo.subtitle}
            </div>
          )}
        </div>
      )}

      {/* Bottom Zone: Popovers (Legend / 88-Event Drawer) + Cinematic Dual-Track Subtitle Bar + Collapsible Dock */}
      <div className="pointer-events-none relative flex flex-col items-center px-2.5 pb-2.5 sm:px-5 sm:pb-3.5">
        {/* Compact Bloc Legend Sheet */}
        {legendOpen && !dockCollapsed && (
          <section
            aria-label="当前时代阵营图例"
            className="pointer-events-auto mb-2 w-full max-w-[min(1120px,97vw)] border border-[#d4a853]/30 bg-[#10151e]/96 px-4 py-3 shadow-xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-2">
              <div className="flex items-center gap-2 text-xs text-[#e5be6d]">
                <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="font-semibold">阵营与领土图例</span>
                <span aria-hidden="true" className="text-[#a9b2c0]/50">
                  ·
                </span>
                <span className="text-[#a9b2c0]">{era.name}</span>
              </div>
              <button
                type="button"
                onClick={onToggleLegend}
                aria-label="关闭阵营图例"
                className="flex h-7 w-7 items-center justify-center text-[#a9b2c0] transition-colors hover:text-[#f2ede2] focus-visible:outline-2 focus-visible:outline-[#e5be6d]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {era.blocs.map((bloc) => (
                <div key={bloc.id} className="flex items-start gap-2.5">
                  <span
                    className="mt-1 h-3 w-3 shrink-0 border border-white/25"
                    style={{ backgroundColor: bloc.color }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#f2ede2]">
                      {bloc.name}
                    </div>
                    <div className="text-[11px] leading-snug text-[#9aa5b5]">
                      {bloc.description}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Dismissible Historical Dossier & 88-Event Master Chronicle Drawer */}
        {dossierOpen && (
          <aside
            aria-label="历史档案与88大事件全表"
            data-testid="history-dossier"
            className="pointer-events-auto mb-2 w-full max-w-[min(1120px,97vw)] border border-[#d4a853]/38 bg-[#10151e]/97 shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2">
              <div className="flex items-center gap-2 overflow-x-auto">
                <div className="flex items-center gap-1 bg-[#19202c] p-0.5">
                  <button
                    type="button"
                    onClick={() => onOpenDossierTab('event')}
                    className={`px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      dossierTab === 'event'
                        ? 'bg-[#d4a853] text-[#11151d]'
                        : 'text-[#b7c0ce] hover:text-[#f2ede2]'
                    }`}
                  >
                    当前节点档案
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenDossierTab('list')}
                    data-testid="tab-88-list"
                    className={`px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      dossierTab === 'list'
                        ? 'bg-[#d4a853] text-[#11151d]'
                        : 'text-[#b7c0ce] hover:text-[#f2ede2]'
                    }`}
                  >
                    88大事件全表 ({searchableList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenDossierTab('era')}
                    className={`px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      dossierTab === 'era'
                        ? 'bg-[#d4a853] text-[#11151d]'
                        : 'text-[#b7c0ce] hover:text-[#f2ede2]'
                    }`}
                  >
                    时代全景对比
                  </button>
                </div>

                {dossierTab === 'list' && (
                  <div className="relative flex items-center">
                    <Search
                      className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#8c98ab]"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="搜索事件、年份或中国脉络…"
                      data-testid="search-88-input"
                      aria-label="搜索88大事件"
                      className="h-7 w-48 border border-white/15 bg-[#151c27] pl-8 pr-2.5 text-xs text-[#f2ede2] placeholder-[#7e8a9e] focus:border-[#d4a853] focus:outline-none sm:w-64"
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onCloseDossier}
                aria-label="关闭档案面板"
                className="flex items-center gap-1 px-2.5 py-1 text-xs text-[#a9b2c0] transition-colors hover:bg-white/6 hover:text-[#f2ede2] focus-visible:outline-2 focus-visible:outline-[#e5be6d] whitespace-nowrap"
              >
                <span>收起</span>
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="dossier-scroll max-h-[42vh] overflow-y-auto px-4 py-3 sm:px-5">
              {dossierTab === 'event' && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-4">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#a9b2c0]">
                      <span
                        className="inline-block h-2 w-2 shrink-0"
                        style={{ backgroundColor: activeDomainMeta.color }}
                        aria-hidden="true"
                      />
                      <span className="font-mono-tabular text-[#e5be6d]">
                        #{activeEvent.seq}/88 · {activeEvent.dateLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activeEvent.theater}</span>
                      <span aria-hidden="true">·</span>
                      <span style={{ color: activeDomainMeta.color }}>
                        {activeDomainMeta.label}
                      </span>
                    </div>
                    <h2 className="mt-1 font-display text-lg font-bold text-[#f2ede2]">
                      {activeEvent.title}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#cbd3df]">
                      {activeEvent.summary}
                    </p>
                    <div className="mt-2.5 border-t border-white/10 pt-2">
                      <div className="text-[11px] font-semibold text-[#e5be6d]">
                        版图与世界结构变迁
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#b7c0ce]">
                        {activeEvent.territoryChange}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-white/10 pt-3 lg:col-span-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4">
                    <div className="text-xs font-semibold text-[#7db4e0]">
                      世界大势与深远影响
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#d7dde7]">
                      {activeEvent.globalImpact}
                    </p>
                  </div>

                  <div className="border-t border-white/10 pt-3 lg:col-span-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4">
                    <div className="text-xs font-semibold text-[#e86a5e]">
                      同期中国脉络与中外联动
                      {activeEvent.chinaAnchorName
                        ? ` · ${activeEvent.chinaAnchorName}`
                        : ''}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#f2ede2]">
                      {activeEvent.chinaNexus}
                    </p>
                  </div>
                </div>
              )}

              {dossierTab === 'list' && (
                <div className="space-y-1" data-testid="events-88-list">
                  {searchableList.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[#9aa5b5]">
                      未找到匹配的历史事件，请尝试清空搜索关键词或开启更多领域筛选。
                    </div>
                  ) : (
                    searchableList.map((evt) => {
                      const dMeta = getDomainMeta(evt.domain);
                      const isSel = activeEvent.id === evt.id;
                      return (
                        <button
                          key={evt.id}
                          type="button"
                          onClick={() => {
                            onSelectEvent(evt, false);
                            onCloseDossier();
                          }}
                          data-testid={`event-row-${evt.seq}`}
                          className={`grid w-full grid-cols-1 gap-1 border px-3 py-2 text-left transition-colors sm:grid-cols-12 sm:items-center sm:gap-3 ${
                            isSel
                              ? 'border-[#e5be6d]/70 bg-[#252016]'
                              : 'border-white/6 bg-[#141a25]/80 hover:border-[#d4a853]/40 hover:bg-[#1a2230]'
                          }`}
                        >
                          <div className="flex items-center gap-2 sm:col-span-3">
                            <span className="font-mono-tabular text-[11px] font-semibold text-[#e5be6d] w-7 shrink-0">
                              #{String(evt.seq).padStart(2, '0')}
                            </span>
                            <span
                              className="h-2 w-2 shrink-0"
                              style={{ backgroundColor: dMeta.color }}
                              aria-hidden="true"
                            />
                            <span className="font-mono-tabular text-[11px] text-[#b7c0ce] whitespace-nowrap">
                              {evt.dateLabel}
                            </span>
                          </div>
                          <div className="sm:col-span-4 min-w-0">
                            <div className="truncate text-xs font-semibold text-[#f2ede2]">
                              {evt.title}
                            </div>
                            <div className="text-[11px] text-[#8e9aad] truncate">
                              {dMeta.label} · {evt.theater}
                            </div>
                          </div>
                          <div className="sm:col-span-5 min-w-0">
                            <div className="truncate text-[11px] text-[#e8a49c]">
                              中国脉络：{evt.chinaNexus}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}

              {dossierTab === 'era' && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <div className="text-xs font-semibold text-[#7db4e0]">
                      全球大势 · {era.name}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#d7dde7]">
                      {era.worldOverview}
                    </p>
                  </div>
                  <div className="border-t border-white/10 pt-3 md:border-t-0 md:border-l md:pt-0 md:pl-4">
                    <div className="text-xs font-semibold text-[#e86a5e]">
                      中国历史坐标 · 核心节点：{era.chinaFocalCity}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#f2ede2]">
                      {era.chinaOverview}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Cinematic Documentary Dual-Track Subtitle Bar (World + China Parallel Narrative) */}
        {!dossierOpen && (
          <section
            aria-label="纪录片中外双线实时字幕"
            data-testid="cinematic-subtitle-bar"
            className="pointer-events-auto mb-1.5 w-full max-w-[min(1160px,97vw)] border border-[#d4a853]/32 bg-[#0f141d]/94 px-3 py-1.5 shadow-xl sm:px-4 sm:py-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                <span
                  className="inline-block h-2 w-2 shrink-0"
                  style={{ backgroundColor: activeDomainMeta.color }}
                  aria-hidden="true"
                />
                <span className="font-mono-tabular text-[11px] font-semibold text-[#e5be6d] whitespace-nowrap">
                  第 {activeEvent.seq}/88 幕 · {activeEvent.dateLabel}
                </span>
                <span aria-hidden="true" className="hidden text-[#8e9aad] sm:inline">
                  ·
                </span>
                <span
                  className="hidden text-[11px] font-medium whitespace-nowrap sm:inline"
                  style={{ color: activeDomainMeta.color }}
                >
                  {activeDomainMeta.label}
                </span>
                <span aria-hidden="true" className="hidden text-[#8e9aad] sm:inline">
                  ·
                </span>
                <h2
                  className="font-display text-xs font-bold text-[#f5f0e6] sm:text-sm truncate"
                  data-testid="subtitle-event-title"
                >
                  {activeEvent.title}
                </h2>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {dockCollapsed && (
                  <button
                    type="button"
                    onClick={onTogglePlay}
                    className="flex h-6 items-center gap-1 bg-[#c93b32] px-2.5 text-[11px] font-semibold text-[#f7f4ee] hover:bg-[#d9483e] whitespace-nowrap"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3 w-3" aria-hidden="true" />
                        <span>暂停</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3" aria-hidden="true" />
                        <span>连播</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenDossierTab('event')}
                  className="flex h-6 items-center gap-1 border border-[#d4a853]/35 bg-[#18202c] px-2 text-[11px] text-[#e5be6d] transition-colors hover:border-[#e5be6d] hover:text-[#f7e1a5] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#e5be6d]"
                >
                  <BookOpen className="h-3 w-3" aria-hidden="true" />
                  <span>详情</span>
                </button>
              </div>
            </div>

            <div className="mt-1 grid grid-cols-1 gap-1 border-t border-white/8 pt-1 md:grid-cols-2 md:gap-4">
              <p className="text-[11px] leading-snug text-[#cfd7e3] line-clamp-1 sm:text-xs sm:line-clamp-2">
                <span className="font-semibold text-[#7db4e0]">世界格局：</span>
                {activeEvent.globalImpact}
              </p>
              <p className="text-[11px] leading-snug text-[#f2ede2] line-clamp-1 sm:text-xs sm:line-clamp-2 md:border-l md:border-white/10 md:pl-3.5">
                <span className="font-semibold text-[#ef7b6e]">同期中国：</span>
                {activeEvent.chinaNexus}
              </p>
            </div>
          </section>
        )}

        {/* Collapse / Expand Handle attached cleanly to top edge of Command Dock */}
        <div className="pointer-events-auto flex items-center justify-center">
          <button
            type="button"
            onClick={onToggleDock}
            aria-expanded={!dockCollapsed}
            aria-label={dockCollapsed ? '展开沙盘控制栏' : '隐藏沙盘控制栏'}
            className="flex items-center gap-1.5 border border-b-0 border-[#d4a853]/30 bg-[#10151e]/95 px-3.5 py-0.5 text-[11px] font-medium text-[#d4a853] transition-colors hover:bg-[#1a2230] hover:text-[#f4d382] focus-visible:outline-2 focus-visible:outline-[#e5be6d] whitespace-nowrap"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>展开控制栏 (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>隐藏控制栏 (H)</span>
              </>
            )}
          </button>
        </div>

        {/* Unified Bottom Command Dock */}
        {!dockCollapsed && (
          <nav
            aria-label="历史沙盘导演控制、领域筛选与时间轴"
            data-testid="command-dock"
            className="pointer-events-auto w-full max-w-[min(1160px,97vw)] border border-[#d4a853]/30 bg-[#10151e]/96 px-3 py-2 shadow-2xl sm:px-4"
          >
            {/* Row 1A: All 8 Historical Eras Navigation Strip (100% visible with zero clipping on desktop) */}
            <div className="flex flex-col gap-1.5 border-b border-white/10 pb-1.5">
              <div className="flex items-center justify-between gap-2">
                <div
                  className="flex items-center gap-1 overflow-x-auto"
                  data-testid="era-tabs-bar"
                >
                  {HISTORICAL_ERAS.map((item) => {
                    const active = item.id === era.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectEra(item)}
                        aria-pressed={active}
                        className={`px-2 py-0.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e5be6d] ${
                          active
                            ? 'bg-[#d4a853] text-[#11151d]'
                            : 'text-[#b7c0ce] hover:bg-white/6 hover:text-[#f2ede2]'
                        }`}
                      >
                        {item.shortLabel}
                      </button>
                    );
                  })}
                </div>

                {/* 6 Thematic Domain Filters shown on desktop beside or cleanly wrapped below */}
                <div
                  className="hidden items-center gap-1 lg:flex shrink-0"
                  aria-label="历史领域筛选"
                  data-testid="domain-filter-bar"
                >
                  <button
                    type="button"
                    onClick={onResetDomains}
                    aria-pressed={allDomainsSelected}
                    className={`border px-1.5 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e5be6d] ${
                      allDomainsSelected
                        ? 'border-[#e5be6d] bg-[#2a2417] text-[#f4d382]'
                        : 'border-white/12 bg-transparent text-[#9aa5b5] hover:text-[#f2ede2]'
                    }`}
                  >
                    全部88
                  </button>
                  {EVENT_DOMAINS.map((d) => {
                    const active = activeDomains.includes(d.id);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => onToggleDomain(d.id)}
                        aria-pressed={active}
                        data-testid={`domain-btn-${d.id}`}
                        className={`flex items-center gap-1 border px-1.5 py-0.5 text-[11px] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e5be6d] ${
                          active
                            ? 'border-white/25 bg-[#1a2230] text-[#f2ede2]'
                            : 'border-white/8 bg-transparent text-[#6f7b8e] hover:text-[#b7c0ce]'
                        }`}
                      >
                        <span
                          className="h-1.5 w-1.5 shrink-0"
                          style={{
                            backgroundColor: d.color,
                            opacity: active ? 1 : 0.35,
                          }}
                          aria-hidden="true"
                        />
                        <span>{d.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile / Tablet Domain Filter Strip */}
              <div
                className="flex items-center gap-1 overflow-x-auto lg:hidden"
                aria-label="历史领域筛选"
              >
                <button
                  type="button"
                  onClick={onResetDomains}
                  aria-pressed={allDomainsSelected}
                  className={`border px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    allDomainsSelected
                      ? 'border-[#e5be6d] bg-[#2a2417] text-[#f4d382]'
                      : 'border-white/12 bg-transparent text-[#9aa5b5]'
                  }`}
                >
                  全部88
                </button>
                {EVENT_DOMAINS.map((d) => {
                  const active = activeDomains.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onToggleDomain(d.id)}
                      aria-pressed={active}
                      className={`flex items-center gap-1 border px-2 py-0.5 text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-white/25 bg-[#1a2230] text-[#f2ede2]'
                          : 'border-white/8 bg-transparent text-[#6f7b8e]'
                      }`}
                    >
                      <span
                        className="h-1.5 w-1.5 shrink-0"
                        style={{
                          backgroundColor: d.color,
                          opacity: active ? 1 : 0.35,
                        }}
                        aria-hidden="true"
                      />
                      <span>{d.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 2: Cinematic Auto-Cruise Controls + Speed + Smooth Timeline Scrubber */}
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  data-testid="cinematic-play-btn"
                  aria-label={isPlaying ? '暂停3D电影连播' : '开启3D电影自动巡航连播'}
                  className="flex h-8 items-center gap-1.5 bg-[#c93b32] px-3 text-xs font-semibold text-[#f7f4ee] transition-colors hover:bg-[#d9483e] focus-visible:outline-2 focus-visible:outline-[#e5be6d] whitespace-nowrap shrink-0"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>暂停放映</span>
                    </>
                  ) : (
                    <>
                      <Film className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>电影连播</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onStepMilestone(-1)}
                  aria-label="上一个大事件"
                  data-testid="prev-event-btn"
                  className="flex h-8 w-8 items-center justify-center border border-white/12 bg-[#181f2b] text-[#d5dce6] transition-colors hover:border-[#d4a853]/50 hover:text-[#f2ede2] focus-visible:outline-2 focus-visible:outline-[#e5be6d]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onStepMilestone(1)}
                  aria-label="下一个大事件"
                  data-testid="next-event-btn"
                  className="flex h-8 w-8 items-center justify-center border border-white/12 bg-[#181f2b] text-[#d5dce6] transition-colors hover:border-[#d4a853]/50 hover:text-[#f2ede2] focus-visible:outline-2 focus-visible:outline-[#e5be6d]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onCycleSpeed}
                  aria-label="切换播放倍速"
                  data-testid="speed-toggle-btn"
                  className="flex h-8 items-center justify-center border border-white/12 bg-[#181f2b] px-2 font-mono-tabular text-[11px] text-[#e5be6d] transition-colors hover:border-[#d4a853]/50 whitespace-nowrap"
                >
                  {playbackSpeed}x
                </button>
              </div>

              {/* Smooth Timeline Scrubber */}
              <div className="flex flex-1 items-center gap-2.5 min-w-0">
                <span className="font-mono-tabular text-[11px] text-[#9aa5b5] whitespace-nowrap">
                  1914
                </span>
                <label htmlFor="chronicle-year-slider" className="sr-only">
                  历史年份时间轴（1914年至2026年12月25日）
                </label>
                <input
                  id="chronicle-year-slider"
                  type="range"
                  min={TIMELINE_MIN}
                  max={TIMELINE_MAX}
                  step={0.05}
                  value={year}
                  onChange={(e) => onYearChange(Number(e.target.value))}
                  className="chronicle-slider w-full"
                />
                <span className="font-mono-tabular text-[11px] text-[#e5be6d] whitespace-nowrap">
                  2026.12.25
                </span>
                <span
                  className="hidden font-mono-tabular text-[11px] text-[#9aa5b5] md:inline whitespace-nowrap"
                  data-testid="queue-progress-label"
                >
                  ({queueIndex}/{filteredEvents.length})
                </span>
              </div>
            </div>

            {/* Row 3: Regional Camera Presets & Tactical Map Layer Toggles */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
              <div className="flex items-center gap-1 overflow-x-auto">
                <Compass
                  className="mr-0.5 hidden h-3.5 w-3.5 text-[#a9b2c0] sm:block shrink-0"
                  aria-hidden="true"
                />
                {CAMERA_PRESETS.map((preset) => {
                  const active = cameraPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectCameraPreset(preset.id)}
                      aria-pressed={active}
                      className={`px-2 py-1 text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e5be6d] ${
                        active
                          ? 'bg-white/14 font-medium text-[#f2ede2]'
                          : 'text-[#9aa5b5] hover:bg-white/6 hover:text-[#f2ede2]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto">
                <button
                  type="button"
                  onClick={onToggleBlocs}
                  aria-pressed={showBlocs}
                  className={`flex items-center gap-1 border px-2 py-1 text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e5be6d] ${
                    showBlocs
                      ? 'border-[#d4a853]/50 bg-[#252016] text-[#e5be6d]'
                      : 'border-white/10 bg-transparent text-[#9aa5b5] hover:text-[#f2ede2]'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>领土阵营</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleArcs}
                  aria-pressed={showArcs}
                  className={`flex items-center gap-1 border px-2 py-1 text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e5be6d] ${
                    showArcs
                      ? 'border-[#d4a853]/50 bg-[#252016] text-[#e5be6d]'
                      : 'border-white/10 bg-transparent text-[#9aa5b5] hover:text-[#f2ede2]'
                  }`}
                >
                  <Route className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>航线弧光</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleChinaLinks}
                  aria-pressed={showChinaLinks}
                  className={`flex items-center gap-1 border px-2 py-1 text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e5be6d] ${
                    showChinaLinks
                      ? 'border-[#c93b32]/70 bg-[#2a1718] text-[#f08b82]'
                      : 'border-white/10 bg-transparent text-[#9aa5b5] hover:text-[#f2ede2]'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>中外联动</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleLabels}
                  aria-pressed={showLabels}
                  data-testid="toggle-3d-labels-btn"
                  className={`flex items-center gap-1 border px-2 py-1 text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e5be6d] ${
                    showLabels
                      ? 'border-[#d4a853]/50 bg-[#252016] text-[#e5be6d]'
                      : 'border-white/10 bg-transparent text-[#9aa5b5] hover:text-[#f2ede2]'
                  }`}
                >
                  <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>3D浮标</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleSound}
                  aria-pressed={soundEnabled}
                  className={`flex items-center gap-1 border px-2 py-1 text-xs transition-colors whitespace-nowrap shrink-0 sm:hidden focus-visible:outline-2 focus-visible:outline-[#e5be6d] ${
                    soundEnabled
                      ? 'border-[#d4a853]/50 bg-[#252016] text-[#e5be6d]'
                      : 'border-white/10 bg-transparent text-[#9aa5b5]'
                  }`}
                >
                  {soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>音效</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleLegend}
                  aria-pressed={legendOpen}
                  className={`flex items-center gap-1 border px-2 py-1 text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e5be6d] ${
                    legendOpen
                      ? 'border-[#d4a853]/60 bg-[#252016] text-[#f4d382]'
                      : 'border-white/12 bg-[#181f2a] text-[#cbd3df] hover:text-[#f2ede2]'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>图例</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    dossierOpen && dossierTab === 'list'
                      ? onCloseDossier()
                      : onOpenDossierTab('list')
                  }
                  aria-pressed={dossierOpen && dossierTab === 'list'}
                  className={`flex items-center gap-1 border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#e5be6d] ${
                    dossierOpen
                      ? 'border-[#e5be6d] bg-[#d4a853] text-[#11151d]'
                      : 'border-[#d4a853]/45 bg-[#1b222e] text-[#f2ede2] hover:bg-[#242d3d]'
                  }`}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>88事件表</span>
                </button>
              </div>
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
