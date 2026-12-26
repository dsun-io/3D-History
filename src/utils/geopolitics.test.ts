import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAP_DEPTH,
  MAP_WIDTH,
  buildArcPoints,
  computeTerrainRelief,
  latLonToSandTable,
  normalizeLongitude,
} from './projection';
import {
  ALL_DOMAINS,
  clampYear,
  filterEventsByDomains,
  formatYearDate,
  getCountryVisualState,
  getEraForYear,
  getEventsForEra,
  getNearestEvent,
  resolveEventAnimationKind,
  selectFloatingLabelEvents,
  stepEventInQueue,
} from './geopolitics';
import { HISTORICAL_ERAS, HISTORICAL_EVENTS, TIMELINE_MAX, TIMELINE_MIN } from '../data/historyData';

test('projection maps coordinates cleanly within sand-table boundaries', () => {
  const beijing = latLonToSandTable(39.9, 116.4);
  assert.ok(beijing.x > 0 && beijing.x < MAP_WIDTH / 2);
  assert.ok(beijing.z < 0 && beijing.z > -MAP_DEPTH / 2);

  const newYork = latLonToSandTable(40.71, -74.0);
  assert.ok(newYork.x < 0 && newYork.x > -MAP_WIDTH / 2);
  assert.equal(normalizeLongitude(20), 0);
  assert.equal(normalizeLongitude(-170), 170);
});

test('parabolic 3D arcs and plateau terrain relief behave as expected', () => {
  const arc = buildArcPoints(39.9, 116.4, 48.85, 2.35, 20, 0.3);
  assert.equal(arc.length, 21);
  assert.ok(arc[10].y > arc[0].y + 0.5);

  const tibet = computeTerrainRelief(32, 90);
  const coast = computeTerrainRelief(0, -40);
  assert.ok(tibet > coast + 0.25);
});

test('timeline resolves all 8 eras cleanly from 1914 WWI to Christmas 2026', () => {
  assert.equal(getEraForYear(1914.5).id, 'ww1');
  assert.equal(getEraForYear(1931.7).id, 'interwar');
  assert.equal(getEraForYear(1943.5).id, 'ww2');
  assert.equal(getEraForYear(1955.4).id, 'coldwar_early');
  assert.equal(getEraForYear(1985.0).id, 'reform_detente');
  assert.equal(getEraForYear(2005.0).id, 'globalization');
  assert.equal(getEraForYear(2017.0).id, 'bri_shift');
  assert.equal(getEraForYear(2026.98).id, 'christmas_2026');

  assert.equal(formatYearDate(2026.98), '2026年12月25日 · 圣诞节');
  assert.equal(formatYearDate(1949.75), '1949年10月');
  assert.equal(clampYear(1800), TIMELINE_MIN);
  assert.equal(clampYear(2050), TIMELINE_MAX);
});

test('88-event database is strictly ordered, complete across all 6 domains and 8 eras', () => {
  assert.equal(HISTORICAL_EVENTS.length, 88, 'Must contain all 88 planned historical events');

  for (let i = 0; i < HISTORICAL_EVENTS.length; i++) {
    const evt = HISTORICAL_EVENTS[i];
    assert.equal(evt.seq, i + 1);
    assert.ok(evt.globalImpact.length > 10, `Event ${evt.id} has globalImpact`);
    assert.ok(evt.chinaNexus.length > 10, `Event ${evt.id} has chinaNexus`);
    if (i > 0) {
      assert.ok(
        evt.year >= HISTORICAL_EVENTS[i - 1].year,
        `Chronological order violated at ${evt.id} (${evt.year} < ${HISTORICAL_EVENTS[i - 1].year})`,
      );
    }
  }

  for (const domain of ALL_DOMAINS) {
    const matched = filterEventsByDomains([domain]);
    assert.ok(matched.length >= 5, `Domain ${domain} should have at least 5 events`);
  }

  for (const era of HISTORICAL_ERAS) {
    const eraEvts = getEventsForEra(era.id);
    assert.ok(eraEvts.length >= 8, `Era ${era.id} should have at least 8 events`);
  }
});

test('cinematic queue stepping, search filtering, and floating label spacing work accurately', () => {
  const sciQueue = filterEventsByDomains(['science']);
  assert.ok(sciQueue.some((e) => e.id === 'e47-apollo-1969'));
  assert.ok(sciQueue.some((e) => e.id === 'e81-genai-2022'));

  const step1 = stepEventInQueue(sciQueue[0].id, 1, sciQueue);
  assert.equal(step1.event.id, sciQueue[1].id);
  assert.equal(step1.reachedEnd, false);

  const last = stepEventInQueue(sciQueue[sciQueue.length - 1].id, 1, sciQueue);
  assert.equal(last.reachedEnd, true);

  const searchRes = filterEventsByDomains(ALL_DOMAINS, '阿波罗');
  assert.equal(searchRes.length, 1);
  assert.equal(searchRes[0].id, 'e47-apollo-1969');

  const ww2Evts = getEventsForEra('ww2');
  const labels = selectFloatingLabelEvents(ww2Evts, ww2Evts[0], 6);
  assert.ok(labels.length >= 2 && labels.length <= 6);
  assert.equal(labels[0].id, ww2Evts[0].id);

  assert.equal(getNearestEvent(2026.98).id, 'e88-christmas-2026');
});

test('geopolitical territory shifts reflect WWI, Cold War, USSR dissolution, and 2026 multipolarity', () => {
  assert.equal(getCountryVisualState('276', 'ww1', true, true).blocId, 'central');
  assert.equal(getCountryVisualState('616', 'coldwar_early', true, true).blocId, 'warsaw');
  assert.equal(getCountryVisualState('616', 'globalization', true, true).blocId, 'eu');
  const china2026 = getCountryVisualState('156', 'christmas_2026', true, true);
  assert.equal(china2026.isChina, true);
  assert.ok(china2026.elevationBoost >= 0.24);
});

test('bespoke 3D animation resolver maps iconic events to exact vivid spectacles', () => {
  const bySearch = (q: string) => {
    const found = HISTORICAL_EVENTS.find(
      (e) => e.title.includes(q) || e.id.includes(q),
    );
    assert.ok(found, `Expected event matching ${q}`);
    return found;
  };

  assert.equal(resolveEventAnimationKind(bySearch('广岛')), 'atomic_bomb');
  assert.equal(resolveEventAnimationKind(bySearch('第一颗原子弹')), 'atomic_bomb');
  assert.equal(resolveEventAnimationKind(bySearch('诺曼底')), 'amphibious_landing');
  assert.equal(resolveEventAnimationKind(bySearch('中途岛')), 'naval_battle');
  assert.equal(resolveEventAnimationKind(bySearch('珍珠港')), 'naval_battle');
  assert.equal(resolveEventAnimationKind(bySearch('不列颠空战')), 'air_battle');
  assert.equal(resolveEventAnimationKind(bySearch('斯大林格勒')), 'land_battle');
  assert.equal(resolveEventAnimationKind(bySearch('阿波罗')), 'space_launch');
  assert.equal(resolveEventAnimationKind(bySearch('柏林墙')), 'wall_fall');
  assert.equal(resolveEventAnimationKind(bySearch('奥运')), 'olympics_culture');
  assert.equal(resolveEventAnimationKind(bySearch('2026圣诞')), 'christmas_finale');
});

