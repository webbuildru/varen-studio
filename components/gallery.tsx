"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, Expand, Minus, Plus, X } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";
import { Photo } from "@/components/photo";

type Plate = {
  title: string;
  image: string;
  index?: number;
  drawing?: boolean;
};

export function Gallery({
  name,
  items,
  diagram = false,
}: {
  name: string;
  items: Plate[];
  diagram?: boolean;
}) {
  const [position, setPosition] = useState(0);
  const [error, setError] = useState("");
  const [zoom, setZoom] = useState(1);
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const item = items[position];
  const move = (delta: number) => {
    setZoom(1);
    setPosition((current) => (current + delta + items.length) % items.length);
  };
  const keys = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  };
  const picture = (plate: Plate, large = false) =>
    plate.drawing ? (
      <Image
        src={plate.image}
        alt={`${name} — ${plate.title}`}
        width={1000}
        height={500}
        unoptimized
      />
    ) : (
      <Photo
        slug={plate.image}
        index={plate.index}
        alt={`${name} — ${plate.title}`}
        sizes={large ? "100vw" : "(max-width: 720px) 100vw, 48vw"}
      />
    );
  const fullscreen = async () => {
    try {
      setError("");
      if (!stage.current?.requestFullscreen)
        setError("Полноэкранный режим недоступен в этом браузере.");
      else if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.current.requestFullscreen();
    } catch {
      setError("Браузеру не удалось открыть полноэкранный режим.");
    }
  };
  return (
    <>
      <div className={diagram ? "drawings-grid" : "gallery-grid"}>
        {items.map((plate, index) => (
          <button
            type="button"
            className="plate"
            key={plate.title}
            onClick={(event) => {
              opener.current = event.currentTarget;
              setPosition(index);
              setError("");
              setZoom(1);
              dialog.current?.showModal();
            }}
            aria-label={`Увеличить: ${plate.title}`}
          >
            {picture(plate)}
            <span>
              {plate.title}
              <Expand size={16} />
            </span>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        className="lightbox"
        aria-label={`Галерея: ${name}`}
        onKeyDown={keys}
        onClose={() => opener.current?.focus()}
      >
        <div className="lightbox-inner" ref={stage}>
          <div className="lightbox-tools">
            <p aria-live="polite">
              {item.title}{" "}
              <span>
                {position + 1} / {items.length}
              </span>
            </p>
            <button
              className="icon-button"
              type="button"
              onClick={fullscreen}
              aria-label="Переключить полноэкранный режим"
            >
              <Expand />
            </button>
            <button
              className="icon-button"
              type="button"
              onClick={async () => {
                if (document.fullscreenElement === stage.current)
                  await document.exitFullscreen();
                dialog.current?.close();
              }}
              aria-label="Закрыть галерею"
            >
              <X />
            </button>
          </div>
          {error && <p role="status">{error}</p>}
          <div
            className={`lightbox-picture ${zoom > 1 ? "is-zoomed" : ""}`}
            tabIndex={zoom > 1 ? 0 : undefined}
            aria-label={zoom > 1 ? "Чертёж с прокруткой" : undefined}
            role={zoom > 1 ? "region" : undefined}
            onKeyDown={(event) => {
              if (zoom > 1 && event.target === event.currentTarget)
                event.stopPropagation();
            }}
          >
            <div style={zoom > 1 ? { width: `${zoom * 100}%` } : undefined}>
              {picture(item, true)}
            </div>
          </div>
          <div className="lightbox-navigation">
            <button
              className="icon-button"
              type="button"
              onClick={() => move(-1)}
              aria-label="Предыдущее изображение"
            >
              <ArrowLeft />
            </button>
            <button
              className="icon-button"
              type="button"
              onClick={() => move(1)}
              aria-label="Следующее изображение"
            >
              <ArrowRight />
            </button>
            {diagram && (
              <>
                <button
                  className="icon-button"
                  type="button"
                  aria-label="Уменьшить масштаб"
                  disabled={zoom === 1}
                  onClick={() => setZoom((value) => Math.max(1, value - 0.5))}
                >
                  <Minus />
                </button>
                <button
                  className="icon-button"
                  type="button"
                  aria-label="Увеличить масштаб"
                  disabled={zoom === 3}
                  onClick={() => setZoom((value) => Math.min(3, value + 0.5))}
                >
                  <Plus />
                </button>
              </>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
