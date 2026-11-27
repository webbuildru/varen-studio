"use client";

import dynamic from "next/dynamic";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Box,
  Expand,
  Minimize,
  Minus,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Photo } from "@/components/photo";
import { materials } from "@/content/materials";
import { featured, projects, type Project } from "@/content/projects";
import {
  angles,
  angleLabels,
  defaults,
  modes,
  modeLabels,
  times,
  timeLabels,
  type CameraArrow,
  type Model,
  type Settings,
} from "@/lib/architecture";

const Scene = dynamic(() => import("./scene"), { ssr: false });
const cameraArrows = [
  { key: "ArrowLeft", icon: ArrowLeft, label: "Повернуть влево" },
  { key: "ArrowRight", icon: ArrowRight, label: "Повернуть вправо" },
  { key: "ArrowUp", icon: ArrowUp, label: "Наклонить камеру вверх" },
  { key: "ArrowDown", icon: ArrowDown, label: "Наклонить камеру вниз" },
] as const;

class SceneBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { crashed: boolean }
> {
  state = { crashed: false };
  static getDerivedStateFromError() {
    return { crashed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.crashed ? null : this.props.children;
  }
}

export function Viewer({
  project = featured,
  explorer = false,
}: {
  project?: Project;
  explorer?: boolean;
}) {
  const [selected, setSelected] = useState(project);
  const [settings, setSettings] = useState<Settings>(defaults);
  const [started, setStarted] = useState(false);
  const [model, setModel] = useState<Model | null>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [full, setFull] = useState(false);
  const [fullError, setFullError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [pin, setPin] = useState<number | null>(null);
  const [reduced, setReduced] = useState(false);
  const [active, setActive] = useState(true);
  const shell = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const zoomControlRef = useRef<((factor: number) => void) | null>(null);
  const turnControlRef = useRef<((key: CameraArrow) => void) | null>(null);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    const fullscreen = () =>
      setFull(document.fullscreenElement === shell.current);
    document.addEventListener("fullscreenchange", fullscreen);
    return () => {
      query.removeEventListener("change", update);
      document.removeEventListener("fullscreenchange", fullscreen);
    };
  }, []);

  useEffect(() => {
    if (!explorer) return;
    const update = () => {
      const slug = new URLSearchParams(window.location.search).get("project");
      const match = projects.find((item) => item.slug === slug) ?? project;
      setSelected(match);
      setSettings(defaults);
      setReady(false);
      setPin(null);
      setStarted(true);
    };
    update();
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, [explorer, project]);

  useEffect(() => {
    if (!started) return;
    const target = stage.current;
    if (!target) return;
    const observer = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { rootMargin: "150px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [started]);

  useEffect(() => {
    if (!started) return;
    const probe = document
      .createElement("canvas")
      .getContext("webgl2", { failIfMajorPerformanceCaveat: false });
    if (!probe) {
      queueMicrotask(() =>
        setError(
          "WebGL 2 недоступен в этом браузере. Изображения и чертежи можно посмотреть на странице проекта.",
        ),
      );
      return;
    }
    probe.getExtension("WEBGL_lose_context")?.loseContext();
    const request = new AbortController();
    Promise.all([
      fetch(`/architecture/${selected.slug}.json`, { signal: request.signal }),
      import("@/lib/model-schema"),
    ])
      .then(async ([response, { parseModel }]) => {
        if (!response.ok) throw new Error("Model response");
        const data: unknown = await response.json();
        if (request.signal.aborted) return;
        setModel(parseModel(data, selected.slug));
        setError("");
      })
      .catch(() => {
        if (!request.signal.aborted)
          setError(
            "Не удалось загрузить модель. Повторите попытку или откройте галерею проекта.",
          );
      });
    return () => request.abort();
  }, [selected.slug, started, attempt]);

  const fail = useCallback(() => {
    setReady(false);
    setError(
      "Работа 3D-просмотра прервана. Перезагрузите модель, чтобы продолжить.",
    );
  }, []);
  const onReady = useCallback(() => setReady(true), []);
  const selectPin = useCallback((index: number) => setPin(index), []);
  const current = model?.slug === selected.slug ? model : null;
  const update = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    setSettings((previous) => ({ ...previous, [key]: value }));
  const applyMode = (mode: Settings["mode"]) => {
    setPin(null);
    setSettings((previous) => ({
      ...previous,
      mode,
      cut:
        mode === "Section View" && previous.mode !== mode
          ? (current?.section ?? 0)
          : previous.cut,
      angle:
        mode === "Interior"
          ? "Interior"
          : mode === "Section View"
            ? "Front"
            : mode === "Floor View"
              ? "Isometric"
              : previous.angle === "Interior"
                ? "Perspective"
                : previous.angle,
      roof:
        mode === "Floor View"
          ? false
          : mode === "Exterior"
            ? true
            : previous.roof,
    }));
  };
  function changeProject(item: Project) {
    if (item.slug === selected.slug) return;
    setSelected(item);
    setModel(null);
    setSettings(defaults);
    setError("");
    setReady(false);
    setPin(null);
    const url = new URL(window.location.href);
    url.searchParams.set("project", item.slug);
    window.history.replaceState(window.history.state, "", url);
  }
  const fullscreen = async () => {
    setFullError("");
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (shell.current?.requestFullscreen)
        await shell.current.requestFullscreen();
      else setFullError("Полноэкранный режим недоступен в этом браузере.");
    } catch {
      setFullError("Браузеру не удалось открыть полноэкранный режим.");
    }
  };
  const currentPin =
    current && pin !== null ? current.hotspots[pin] : undefined;
  const label = (id: string) =>
    materials.find((material) => material.id === id)?.name ??
    (id === "plaster" ? "Штукатурка" : "Материал не указан");
  const visiblePins =
    current?.hotspots
      .map((point, index) => ({ point, index }))
      .filter(
        ({ point }) =>
          (settings.mode !== "Floor View" || point.level === settings.floor) &&
          (settings.mode !== "Section View" ||
            point.position[2] <= settings.cut) &&
          (settings.roof || !point.roof),
      ) ?? [];

  return (
    <div className="viewer" ref={shell}>
      {explorer && (
        <div className="model-index" aria-label="Выбрать здание">
          {projects.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => changeProject(item)}
              aria-pressed={item.slug === selected.slug}
            >
              <Photo slug={item.slug} alt="" sizes="180px" />
              <span>{item.name}</span>
            </button>
          ))}
        </div>
      )}
      <div className="viewer-heading">
        <div>
          <p className="eyebrow">{selected.type}</p>
          {explorer ? <h2>{selected.name}</h2> : <h3>{selected.name}</h3>}
          {explorer && (
            <p className="viewer-specs">
              {selected.levels.length}{" "}
              {selected.levels.length === 1 ? "уровень" : "уровня"} · Около{" "}
              {selected.area} м² · {selected.place}
            </p>
          )}
        </div>
        <div className="viewer-heading-links">
          {explorer ? (
            <a className="text-link" href={`/projects/${selected.slug}/`}>
              О проекте <ArrowUpRight size={15} />
            </a>
          ) : (
            <a
              className="text-link"
              href={`/architecture-explorer/?project=${selected.slug}`}
            >
              Открыть 3D-обзор <ArrowUpRight size={15} />
            </a>
          )}
          {started && (
            <button
              type="button"
              className="icon-button"
              onClick={fullscreen}
              aria-label={
                full ? "Выйти из полноэкранного режима" : "На весь экран"
              }
            >
              {full ? <Minimize /> : <Expand />}
            </button>
          )}
        </div>
      </div>
      <div className="viewer-stage" ref={stage}>
        {(!started || error || !ready) && (
          <Photo
            slug={selected.slug}
            alt={`${selected.name}: ${selected.images[0]}`}
            className="viewer-poster"
          />
        )}
        {started && current && !error && (
          <div
            className="canvas-slot"
            data-model={current.slug}
            data-mode={settings.mode}
            data-time={settings.time}
            data-ready={ready}
          >
            <SceneBoundary key={`${current.slug}-${attempt}`} onError={fail}>
              <Scene
                model={current}
                settings={settings}
                reduced={reduced}
                active={active}
                onFail={fail}
                onReady={onReady}
                onSelect={selectPin}
                selected={pin}
                zoomControlRef={zoomControlRef}
                turnControlRef={turnControlRef}
              />
            </SceneBoundary>
          </div>
        )}
        {!started && !explorer && (
          <button
            className="button viewer-start"
            type="button"
            onClick={() => setStarted(true)}
          >
            <Box size={18} /> Загрузить 3D-модель
          </button>
        )}
        {started && !ready && !error && (
          <p className="viewer-message" role="status">
            Загрузка {selected.name}…
          </p>
        )}
        {error && (
          <div className="viewer-message" role="status">
            <p>{error}</p>
            <button
              type="button"
              className="button"
              onClick={() => {
                setError("");
                setReady(false);
                setModel(null);
                setAttempt((value) => value + 1);
              }}
            >
              Перезагрузить модель
            </button>
          </div>
        )}
        {ready && (
          <div
            className="camera-arrows"
            role="group"
            aria-label="Вращение модели"
          >
            {cameraArrows.map(({ key, icon: Icon, label }) => (
              <button
                key={key}
                type="button"
                aria-label={label}
                title={label}
                onClick={() => turnControlRef.current?.(key)}
              >
                <Icon size={18} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
        {ready && settings.pins && currentPin && (
          <div className="scene-note">
            <div aria-hidden="true">
              <strong>{currentPin.name}</strong>
              <p>
                {label(currentPin.material)} · {currentPin.detail}
              </p>
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="Закрыть описание детали"
              onClick={() => setPin(null)}
            >
              <X size={16} />
            </button>
          </div>
        )}
      </div>
      {fullError && <p role="status">{fullError}</p>}
      {ready && current && (
        <div className="viewer-tools">
          <div className="viewer-controls">
            <label>
              Режим просмотра
              <select
                aria-label="Режим просмотра"
                value={settings.mode}
                onChange={(event) =>
                  applyMode(event.target.value as Settings["mode"])
                }
              >
                {modes.map((mode) => (
                  <option key={mode} value={mode}>
                    {modeLabels[mode]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Ракурс
              <select
                aria-label="Ракурс"
                value={settings.angle}
                onChange={(event) => {
                  const angle = event.target.value as Settings["angle"];
                  setSettings((previous) => ({
                    ...previous,
                    angle,
                    mode:
                      angle === "Interior"
                        ? "Interior"
                        : previous.mode === "Interior"
                          ? "Exterior"
                          : previous.mode,
                  }));
                }}
              >
                {angles.map((angle) => (
                  <option key={angle} value={angle}>
                    {angleLabels[angle]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Освещение
              <select
                aria-label="Освещение"
                value={settings.time}
                onChange={(event) =>
                  update("time", event.target.value as Settings["time"])
                }
              >
                {times.map((time) => (
                  <option key={time} value={time}>
                    {timeLabels[time]}
                  </option>
                ))}
              </select>
            </label>
            {settings.mode === "Floor View" && (
              <label>
                Этаж
                <select
                  aria-label="Этаж"
                  value={settings.floor}
                  onChange={(event) => {
                    setPin(null);
                    update("floor", Number(event.target.value));
                  }}
                >
                  {selected.levels.map((item, index) => (
                    <option key={item} value={index}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {settings.mode === "Interior" && (
              <label>
                Помещение
                <select
                  aria-label="Помещение"
                  value={settings.room}
                  onChange={(event) =>
                    update("room", Number(event.target.value))
                  }
                >
                  {current.rooms.map((room, index) => (
                    <option key={room.name} value={index}>
                      {room.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {settings.mode === "Material View" && (
              <label>
                Выделить материал
                <select
                  aria-label="Выделить материал"
                  value={settings.material}
                  onChange={(event) => update("material", event.target.value)}
                >
                  <option value="">Все материалы</option>
                  {selected.materials.map((id) => (
                    <option value={id} key={id}>
                      {label(id)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {settings.mode === "Section View" && (
              <label>
                Глубина разреза
                <input
                  type="range"
                  min={-current.extent * 0.48}
                  max={current.extent * 0.48}
                  step=".1"
                  value={settings.cut}
                  onChange={(event) => {
                    setPin(null);
                    update("cut", Number(event.target.value));
                  }}
                />
              </label>
            )}
          </div>
          <div className="viewer-actions">
            <button
              type="button"
              onClick={() => zoomControlRef.current?.(0.885)}
            >
              <Plus size={15} aria-hidden="true" /> Приблизить
            </button>
            <button
              type="button"
              onClick={() => zoomControlRef.current?.(1.13)}
            >
              <Minus size={15} aria-hidden="true" /> Отдалить
            </button>
            <button
              type="button"
              aria-pressed={settings.roof}
              onClick={() => {
                setPin(null);
                update("roof", !settings.roof);
              }}
            >
              Кровля
            </button>
            <button
              type="button"
              aria-pressed={settings.pins}
              onClick={() => {
                setPin(null);
                update("pins", !settings.pins);
              }}
            >
              Точки интереса
            </button>
            <button
              type="button"
              onClick={() =>
                setSettings((previous) => ({
                  ...previous,
                  reset: previous.reset + 1,
                }))
              }
            >
              <RotateCcw size={15} /> Сбросить камеру
            </button>
            <button
              type="button"
              onClick={() => {
                setPin(null);
                setSettings((previous) => ({
                  ...defaults,
                  reset: previous.reset + 1,
                }));
              }}
            >
              Сбросить настройки
            </button>
          </div>
          <p className="viewer-hint">
            Вращайте модель стрелками на экране. Чтобы использовать стрелки
            клавиатуры, сначала выберите модель клавишей Tab.
          </p>
          {settings.pins && settings.mode !== "Exploded View" && (
            <div className="hotspot-panel">
              <label>
                Детали здания
                <select
                  aria-label="Детали здания"
                  value={pin ?? ""}
                  onChange={(event) =>
                    setPin(
                      event.target.value === ""
                        ? null
                        : Number(event.target.value),
                    )
                  }
                >
                  <option value="">Выберите точку интереса</option>
                  {visiblePins.map(({ point, index }) => (
                    <option key={point.name} value={index}>
                      {index + 1}. {point.name}
                    </option>
                  ))}
                </select>
              </label>
              {currentPin && (
                <div aria-live="polite">
                  <strong>
                    {currentPin.name} · {label(currentPin.material)}
                  </strong>
                  <p>{currentPin.detail}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
