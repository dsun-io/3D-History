import {
  CAMERA_PRESETS,
  CameraPreset,
  CameraPresetId,
  DomainMeta,
  EVENT_DOMAINS,
  EraId,
  EventDomain,
  HISTORICAL_ERAS,
  HISTORICAL_EVENTS,
  HistoricalEra,
  HistoricalEvent,
  TIMELINE_MAX,
  TIMELINE_MIN,
} from '../data/historyData';

export interface CountryVisualState {
  colorHex: string;
  elevationBoost: number;
  blocId: string;
  blocName: string;
  isChina: boolean;
}

export const ALL_DOMAINS: EventDomain[] = EVENT_DOMAINS.map((d) => d.id);

export function getDomainMeta(domain: EventDomain): DomainMeta {
  return EVENT_DOMAINS.find((d) => d.id === domain) ?? EVENT_DOMAINS[0];
}

/**
 * Clamps a timeline year value strictly within [1914.5, 2026.98].
 */
export function clampYear(year: number): number {
  if (!Number.isFinite(year)) return TIMELINE_MIN;
  return Math.max(TIMELINE_MIN, Math.min(TIMELINE_MAX, year));
}

/**
 * Resolves which of the 8 geopolitical eras corresponds to a given fractional year.
 */
export function getEraForYear(year: number): HistoricalEra {
  const y = clampYear(year);
  for (const era of HISTORICAL_ERAS) {
    if (y >= era.startYear && y <= era.endYear) {
      return era;
    }
  }
  return HISTORICAL_ERAS[HISTORICAL_ERAS.length - 1];
}

/**
 * Formats a fractional year into a crisp Chinese historical date string.
 * At the end of the timeline (>= 2026.95), renders "2026年12月25日 · 圣诞节".
 */
export function formatYearDate(year: number): string {
  const y = clampYear(year);
  if (y >= 2026.95) {
    return '2026年12月25日 · 圣诞节';
  }
  const wholeYear = Math.floor(y);
  const frac = y - wholeYear;
  const month = Math.min(12, Math.max(1, Math.floor(frac * 12) + 1));
  return `${wholeYear}年${String(month).padStart(2, '0')}月`;
}

/**
 * Resolves the color, relief elevation boost, and geopolitical bloc membership
 * for a country ISO 3166-1 numeric code during a given era.
 */
export function getCountryVisualState(
  isoNumericId: string,
  eraId: EraId,
  showBlocs: boolean,
  highlightChina: boolean,
): CountryVisualState {
  const era = HISTORICAL_ERAS.find((e) => e.id === eraId) ?? HISTORICAL_ERAS[0];
  const paddedId = String(isoNumericId).padStart(3, '0');
  const isChina =
    paddedId === '156' || (paddedId === '158' && era.countryGroups.china?.includes('158'));

  if (!showBlocs) {
    if (isChina && highlightChina) {
      return {
        colorHex: '#C93B32',
        elevationBoost: 0.22,
        blocId: 'china',
        blocName: '中国历史核心区',
        isChina: true,
      };
    }
    return {
      colorHex: '#636B6F',
      elevationBoost: 0,
      blocId: 'terrain',
      blocName: '自然地形沙盘',
      isChina,
    };
  }

  for (const bloc of era.blocs) {
    const members = era.countryGroups[bloc.id];
    if (members && members.includes(paddedId)) {
      const elevationBoost =
        bloc.id === 'china'
          ? highlightChina
            ? 0.26
            : 0.14
          : bloc.id === 'hotspot' || bloc.id === 'axis' || bloc.id === 'central'
            ? 0.08
            : 0.04;
      return {
        colorHex: bloc.color,
        elevationBoost,
        blocId: bloc.id,
        blocName: bloc.name,
        isChina: bloc.id === 'china',
      };
    }
  }

  return {
    colorHex: era.defaultLandColor,
    elevationBoost: 0,
    blocId: 'other',
    blocName: '其他地区 / 中立国',
    isChina: false,
  };
}

/**
 * Filters the 88-event database by active thematic domains (empty set falls back to all).
 */
export function filterEventsByDomains(
  activeDomains: EventDomain[],
  searchQuery = '',
): HistoricalEvent[] {
  const domainSet = new Set(activeDomains.length > 0 ? activeDomains : ALL_DOMAINS);
  const q = searchQuery.trim().toLowerCase();
  return HISTORICAL_EVENTS.filter((evt) => {
    if (!domainSet.has(evt.domain)) return false;
    if (!q) return true;
    return (
      evt.title.toLowerCase().includes(q) ||
      evt.shortTitle.toLowerCase().includes(q) ||
      evt.theater.toLowerCase().includes(q) ||
      evt.dateLabel.toLowerCase().includes(q) ||
      evt.chinaNexus.toLowerCase().includes(q) ||
      evt.summary.toLowerCase().includes(q)
    );
  });
}

/**
 * Returns events belonging to the active era (optionally filtered by active domains).
 */
export function getEventsForEra(
  eraId: EraId,
  activeDomains: EventDomain[] = ALL_DOMAINS,
): HistoricalEvent[] {
  const domainSet = new Set(activeDomains.length > 0 ? activeDomains : ALL_DOMAINS);
  return HISTORICAL_EVENTS.filter(
    (e) => e.eraId === eraId && domainSet.has(e.domain),
  ).sort((a, b) => a.year - b.year);
}

/**
 * Returns the nearest milestone event to the current timeline year within a candidate list.
 */
export function getNearestEvent(
  year: number,
  candidates: HistoricalEvent[] = HISTORICAL_EVENTS,
): HistoricalEvent {
  const pool = candidates.length > 0 ? candidates : HISTORICAL_EVENTS;
  const y = clampYear(year);
  let best = pool[0];
  let minDiff = Math.abs(best.year - y);
  for (const evt of pool) {
    const diff = Math.abs(evt.year - y);
    if (diff < minDiff) {
      minDiff = diff;
      best = evt;
    }
  }
  return best;
}

/**
 * Steps chronologically to the next or previous event inside a filtered event queue.
 */
export function stepEventInQueue(
  currentEventId: string | null,
  direction: 1 | -1,
  queue: HistoricalEvent[] = HISTORICAL_EVENTS,
): { event: HistoricalEvent; reachedEnd: boolean } {
  const pool = queue.length > 0 ? queue : HISTORICAL_EVENTS;
  const idx = currentEventId ? pool.findIndex((e) => e.id === currentEventId) : -1;
  if (idx === -1) {
    return {
      event: direction === 1 ? pool[0] : pool[pool.length - 1],
      reachedEnd: false,
    };
  }
  const nextIdx = idx + direction;
  if (nextIdx >= pool.length) {
    return { event: pool[pool.length - 1], reachedEnd: true };
  }
  if (nextIdx < 0) {
    return { event: pool[0], reachedEnd: false };
  }
  return {
    event: pool[nextIdx],
    reachedEnd: direction === 1 && nextIdx === pool.length - 1,
  };
}

/**
 * Computes the subset of era events to display as live 3D-projected floating labels
 * (always prioritizing the focused event + up to maxCount-1 geographically distributed era peers).
 */
export function selectFloatingLabelEvents(
  eraEvents: HistoricalEvent[],
  selectedEvent: HistoricalEvent | null,
  maxCount = 6,
): HistoricalEvent[] {
  const result: HistoricalEvent[] = [];
  const usedIds = new Set<string>();

  if (selectedEvent) {
    result.push(selectedEvent);
    usedIds.add(selectedEvent.id);
  }

  for (const evt of eraEvents) {
    if (result.length >= maxCount) break;
    if (usedIds.has(evt.id)) continue;
    // Maintain geographic spacing so labels stay readable across continents
    const tooClose = result.some(
      (existing) =>
        Math.hypot(
          existing.coords[0] - evt.coords[0],
          existing.coords[1] - evt.coords[1],
        ) < 9,
    );
    if (!tooClose) {
      result.push(evt);
      usedIds.add(evt.id);
    }
  }

  return result;
}

/**
 * Resolves a camera preset by ID.
 */
export function getCameraPreset(id: CameraPresetId): CameraPreset {
  return CAMERA_PRESETS.find((p) => p.id === id) ?? CAMERA_PRESETS[0];
}

export type EventAnimationKind =
  | 'atomic_bomb'
  | 'amphibious_landing'
  | 'naval_battle'
  | 'air_battle'
  | 'land_battle'
  | 'space_launch'
  | 'science_tech'
  | 'canal_trade'
  | 'finance_crisis'
  | 'olympics_culture'
  | 'pandemic_disaster'
  | 'wall_fall'
  | 'christmas_finale'
  | 'diplomacy_treaty';

/**
 * Maps each historical event to its bespoke, vivid 3D animated scene
 * (atomic bomb drop + mushroom cloud, amphibious beach landing, naval fleet duel,
 * dogfighting aircraft, advancing tanks + artillery, rocket liftoff + moon/satellites, etc.).
 */
export function resolveEventAnimationKind(evt: HistoricalEvent): EventAnimationKind {
  const titleText = `${evt.id} ${evt.title}`;

  if (evt.sfx === 'christmas' || /圣诞|christmas/i.test(titleText)) {
    return 'christmas_finale';
  }
  if (/原子弹|氢弹|核爆|广岛|长崎|核试|hiroshima|atomic|nuclear-test|chernobyl|切尔诺贝利/i.test(titleText)) {
    return 'atomic_bomb';
  }
  if (/诺曼底|登陆|仁川|normandy|incheon|landing/i.test(titleText)) {
    return 'amphibious_landing';
  }
  if (/柏林墙|berlin-wall/i.test(titleText)) {
    return 'wall_fall';
  }
  if (/空战|飞越大西洋|林白|驼峰|9·11|大飞机|c919|不列颠空战|britain|aviation|flight/i.test(titleText)) {
    return 'air_battle';
  }
  if (
    evt.miniature === 'naval' ||
    /海战|珍珠港|中途岛|日德兰|古巴导弹|马岛|naval|midway|pearl|jutland/i.test(titleText)
  ) {
    return 'naval_battle';
  }
  if (evt.domain === 'war') {
    return 'land_battle';
  }
  if (
    /卫星|阿波罗|登月|航天|神舟|空间站|嫦娥|星舰|加加林|火箭|东方红|apollo|sputnik|gagarin|space|shenzhou|change|starship/i.test(
      titleText,
    )
  ) {
    return 'space_launch';
  }
  if (evt.domain === 'science') {
    return 'science_tech';
  }
  if (/大萧条|金融危机|次贷|雷曼|石油危机|广场协议|布雷顿|滞胀|崩盘|crash|crisis|bretton/i.test(titleText)) {
    return 'finance_crisis';
  }
  if (evt.domain === 'economy') {
    return 'canal_trade';
  }
  if (evt.domain === 'culture') {
    return 'olympics_culture';
  }
  if (evt.domain === 'crisis') {
    return 'pandemic_disaster';
  }
  return 'diplomacy_treaty';
}

