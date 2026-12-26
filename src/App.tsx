import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CameraPresetId,
  EventDomain,
  HISTORICAL_EVENTS,
  HistoricalEra,
  HistoricalEvent,
  TIMELINE_MAX,
} from './data/historyData';
import {
  ALL_DOMAINS,
  clampYear,
  filterEventsByDomains,
  getEraForYear,
  getEventsForEra,
  getNearestEvent,
  resolveEventAnimationKind,
  selectFloatingLabelEvents,
  stepEventInQueue,
} from './utils/geopolitics';
import { soundscape } from './utils/soundscape';
import SandTableCanvas, { HoverInfo } from './scene/SandTableCanvas';
import ChronicleHud, { DossierTab, PlaybackSpeed } from './components/ChronicleHud';

const PLAYBACK_SPEEDS: PlaybackSpeed[] = [0.75, 1, 1.5, 2];

export default function App() {
  const [year, setYear] = useState<number>(HISTORICAL_EVENTS[0].year);
  const [selectedEventId, setSelectedEventId] = useState<string>(HISTORICAL_EVENTS[0].id);
  const [activeDomains, setActiveDomains] = useState<EventDomain[]>(ALL_DOMAINS);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [cinematicFollow, setCinematicFollow] = useState<boolean>(true);
  const [burstNonce, setBurstNonce] = useState<number>(1);

  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('global');
  const [cameraRequestNonce, setCameraRequestNonce] = useState<number>(0);
  const [focusTargetCoords, setFocusTargetCoords] = useState<[number, number] | null>(null);

  const [showBlocs, setShowBlocs] = useState<boolean>(true);
  const [showArcs, setShowArcs] = useState<boolean>(true);
  const [showChinaLinks, setShowChinaLinks] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [dossierOpen, setDossierOpen] = useState<boolean>(false);
  const [dossierTab, setDossierTab] = useState<DossierTab>('event');
  const [legendOpen, setLegendOpen] = useState<boolean>(false);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);

  const filteredEvents = useMemo(
    () => filterEventsByDomains(activeDomains),
    [activeDomains],
  );

  const era = useMemo(() => getEraForYear(year), [year]);
  const eraEvents = useMemo(
    () => getEventsForEra(era.id, activeDomains),
    [era.id, activeDomains],
  );

  const selectedEvent = useMemo(() => {
    const exact = filteredEvents.find((e) => e.id === selectedEventId);
    if (exact) return exact;
    return getNearestEvent(year, filteredEvents);
  }, [selectedEventId, filteredEvents, year]);

  const floatingLabelEvents = useMemo(
    () => selectFloatingLabelEvents(eraEvents, selectedEvent, 6),
    [eraEvents, selectedEvent],
  );

  // Keep latest queue & event refs accessible inside the documentary director interval
  const queueRef = useRef(filteredEvents);
  queueRef.current = filteredEvents;
  const currentEventIdRef = useRef(selectedEvent.id);
  currentEventIdRef.current = selectedEvent.id;

  // Cinematic 3D Documentary Auto-Cruise Director Loop
  useEffect(() => {
    if (!isPlaying) return;
    const dwellMs = Math.round(4200 / playbackSpeed);
    const timer = window.setInterval(() => {
      const queue = queueRef.current;
      const { event: nextEvt, reachedEnd } = stepEventInQueue(
        currentEventIdRef.current,
        1,
        queue,
      );
      setYear(nextEvt.year);
      setSelectedEventId(nextEvt.id);
      setFocusTargetCoords([nextEvt.coords[0], nextEvt.coords[1]]);
      setCinematicFollow(true);
      setBurstNonce((n) => n + 1);
      soundscape.playCue(nextEvt.sfx);

      if (reachedEnd) {
        setIsPlaying(false);
      }
    }, dwellMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, playbackSpeed]);

  // Sync clean inspection attributes on document.body
  useEffect(() => {
    document.body.dataset.era = era.id;
    document.body.dataset.year = year.toFixed(2);
    document.body.dataset.eventSeq = String(selectedEvent.seq);
    document.body.dataset.playing = String(isPlaying);
    document.body.dataset.animKind = resolveEventAnimationKind(selectedEvent);
  }, [era.id, year, selectedEvent, isPlaying]);

  const triggerEventFocus = useCallback(
    (evt: HistoricalEvent, flyCamera: boolean, playSfx: boolean) => {
      setYear(evt.year);
      setSelectedEventId(evt.id);
      if (flyCamera) {
        setFocusTargetCoords([evt.coords[0], evt.coords[1]]);
      }
      setBurstNonce((n) => n + 1);
      if (playSfx) {
        soundscape.playCue(evt.sfx);
      }
    },
    [],
  );

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      const willPlay = !prev;
      if (willPlay) {
        setDossierOpen(false);
        setLegendOpen(false);
        setCinematicFollow(true);

        // Unlock procedural historical audio on explicit Play click if not yet enabled
        if (!soundscape.isEnabled()) {
          soundscape.setEnabled(true);
          setSoundEnabled(true);
        }

        const queue = queueRef.current;
        const lastEvt = queue[queue.length - 1];
        if (lastEvt && currentEventIdRef.current === lastEvt.id) {
          const firstEvt = queue[0];
          if (firstEvt) {
            setYear(firstEvt.year);
            setSelectedEventId(firstEvt.id);
            setFocusTargetCoords([firstEvt.coords[0], firstEvt.coords[1]]);
            setBurstNonce((n) => n + 1);
            soundscape.playCue(firstEvt.sfx);
          }
        } else {
          const current =
            queue.find((e) => e.id === currentEventIdRef.current) ?? queue[0];
          if (current) {
            setFocusTargetCoords([current.coords[0], current.coords[1]]);
            setBurstNonce((n) => n + 1);
            soundscape.playCue(current.sfx);
          }
        }
      }
      return willPlay;
    });
  }, []);

  // Keyboard shortcuts: Space (Play/Pause), H (Collapse HUD), Escape (Close drawers)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
      } else if (e.key === 'Escape') {
        setDossierOpen(false);
        setLegendOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay]);

  const handleYearChange = useCallback(
    (nextYear: number) => {
      const clamped = clampYear(nextYear);
      setIsPlaying(false);
      setYear(clamped);
      const nearest = getNearestEvent(clamped, filteredEvents);
      if (nearest.id !== selectedEventId) {
        setSelectedEventId(nearest.id);
        setBurstNonce((n) => n + 1);
      }
    },
    [filteredEvents, selectedEventId],
  );

  const handleStepMilestone = useCallback(
    (dir: 1 | -1) => {
      setIsPlaying(false);
      const { event } = stepEventInQueue(selectedEvent.id, dir, filteredEvents);
      setCinematicFollow(true);
      triggerEventFocus(event, true, true);
    },
    [selectedEvent.id, filteredEvents, triggerEventFocus],
  );

  const handleSelectEra = useCallback(
    (targetEra: HistoricalEra) => {
      setIsPlaying(false);
      const eraCandidates = getEventsForEra(targetEra.id, activeDomains);
      const targetEvt =
        eraCandidates[0] ?? getNearestEvent(targetEra.defaultYear, filteredEvents);
      setYear(targetEra.id === 'christmas_2026' ? TIMELINE_MAX : targetEvt.year);
      setSelectedEventId(
        targetEra.id === 'christmas_2026'
          ? HISTORICAL_EVENTS[HISTORICAL_EVENTS.length - 1].id
          : targetEvt.id,
      );
      setFocusTargetCoords(null);
      setCameraPreset('global');
      setCameraRequestNonce((n) => n + 1);
      setBurstNonce((n) => n + 1);
      soundscape.playCue(targetEvt.sfx);
    },
    [activeDomains, filteredEvents],
  );

  const handleSelectEvent = useCallback(
    (evt: HistoricalEvent, openDossier = false) => {
      setIsPlaying(false);
      setCinematicFollow(true);
      triggerEventFocus(evt, true, true);
      if (openDossier) {
        setDossierTab('event');
        setDossierOpen(true);
        setLegendOpen(false);
      }
    },
    [triggerEventFocus],
  );

  const handleToggleDomain = useCallback(
    (domain: EventDomain) => {
      setActiveDomains((prev) => {
        const allSelected = prev.length === ALL_DOMAINS.length;
        // Clicking a single domain when all are active focuses directly on that domain for intuitive exploration
        let next: EventDomain[];
        if (allSelected) {
          next = [domain];
        } else if (prev.includes(domain)) {
          next = prev.filter((d) => d !== domain);
          if (next.length === 0) next = ALL_DOMAINS;
        } else {
          next = [...prev, domain];
        }
        const nextPool = filterEventsByDomains(next);
        if (!nextPool.some((e) => e.id === selectedEventId) && nextPool.length > 0) {
          const nearest = getNearestEvent(year, nextPool);
          setYear(nearest.year);
          setSelectedEventId(nearest.id);
          setFocusTargetCoords([nearest.coords[0], nearest.coords[1]]);
          setBurstNonce((n) => n + 1);
        }
        return next;
      });
    },
    [selectedEventId, year],
  );

  const handleResetDomains = useCallback(() => {
    setActiveDomains(ALL_DOMAINS);
  }, []);

  const handleCycleSpeed = useCallback(() => {
    setPlaybackSpeed((prev) => {
      const idx = PLAYBACK_SPEEDS.indexOf(prev);
      return PLAYBACK_SPEEDS[(idx + 1) % PLAYBACK_SPEEDS.length];
    });
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundscape.setEnabled(next);
      if (next) {
        soundscape.playCue(selectedEvent.sfx);
      }
      return next;
    });
  }, [selectedEvent.sfx]);

  const handleSelectCameraPreset = useCallback((preset: CameraPresetId) => {
    setCinematicFollow(false);
    setFocusTargetCoords(null);
    setCameraPreset(preset);
    setCameraRequestNonce((n) => n + 1);
  }, []);

  const handleUserCameraControl = useCallback(() => {
    setCinematicFollow(false);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0d1117]">
      <SandTableCanvas
        year={year}
        era={era}
        eraEvents={eraEvents}
        floatingLabelEvents={floatingLabelEvents}
        selectedEvent={selectedEvent}
        cameraPreset={cameraPreset}
        cameraRequestNonce={cameraRequestNonce}
        focusTargetCoords={focusTargetCoords}
        burstNonce={burstNonce}
        showBlocs={showBlocs}
        showArcs={showArcs}
        showChinaLinks={showChinaLinks}
        showLabels={showLabels && !dossierOpen}
        isPlaying={isPlaying}
        cinematicFollow={cinematicFollow}
        onSelectEvent={(evt) => handleSelectEvent(evt, false)}
        onHoverChange={setHoverInfo}
        onUserCameraControl={handleUserCameraControl}
      />

      <ChronicleHud
        year={year}
        era={era}
        filteredEvents={filteredEvents}
        selectedEvent={selectedEvent}
        activeDomains={activeDomains}
        isPlaying={isPlaying}
        playbackSpeed={playbackSpeed}
        cameraPreset={cameraPreset}
        showBlocs={showBlocs}
        showArcs={showArcs}
        showChinaLinks={showChinaLinks}
        showLabels={showLabels}
        soundEnabled={soundEnabled}
        cinematicFollow={cinematicFollow}
        dockCollapsed={dockCollapsed}
        dossierOpen={dossierOpen}
        dossierTab={dossierTab}
        legendOpen={legendOpen}
        hoverInfo={hoverInfo}
        onYearChange={handleYearChange}
        onTogglePlay={handleTogglePlay}
        onCycleSpeed={handleCycleSpeed}
        onStepMilestone={handleStepMilestone}
        onSelectEra={handleSelectEra}
        onSelectEvent={handleSelectEvent}
        onToggleDomain={handleToggleDomain}
        onResetDomains={handleResetDomains}
        onSelectCameraPreset={handleSelectCameraPreset}
        onToggleBlocs={() => setShowBlocs((v) => !v)}
        onToggleArcs={() => setShowArcs((v) => !v)}
        onToggleChinaLinks={() => setShowChinaLinks((v) => !v)}
        onToggleLabels={() => setShowLabels((v) => !v)}
        onToggleSound={handleToggleSound}
        onToggleDock={() => setDockCollapsed((v) => !v)}
        onOpenDossierTab={(tab) => {
          setDossierTab(tab);
          setDossierOpen(true);
          setLegendOpen(false);
        }}
        onCloseDossier={() => setDossierOpen(false)}
        onToggleLegend={() => {
          setLegendOpen((v) => !v);
          setDossierOpen(false);
        }}
      />
    </main>
  );
}
