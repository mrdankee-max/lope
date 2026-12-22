"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, X, ZoomIn, ZoomOut } from "lucide-react";
import GlassIconButton from "./GlassIconButton";

type Props = {
  src: string;
  onCancel: () => void;
  onSave: (dataUrl: string) => void;
};

const OUT = 256;

export default function AvatarEditor({ src, onCancel, onSave }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [ready, setReady] = useState(false);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    // dark backdrop
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, size, size);

    const base = Math.max(size / img.width, size / img.height);
    const scale = base * zoom;
    const w = img.width * scale;
    const h = img.height * scale;
    const x = (size - w) / 2 + offset.x;
    const y = (size - h) / 2 + offset.y;
    ctx.drawImage(img, x, y, w, h);

    // dim outside circle
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, size, size);
    ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2, true);
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fill();
    ctx.restore();

    // circle guide
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [offset.x, offset.y, zoom]);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setReady(true);
      // fit so image covers the circle
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    img.src = src;
  }, [src]);

  useEffect(() => {
    if (ready) draw();
  }, [ready, draw]);

  function onPointerDown(e: React.PointerEvent) {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!drag.current) return;
    setOffset({
      x: drag.current.ox + (e.clientX - drag.current.x),
      y: drag.current.oy + (e.clientY - drag.current.y),
    });
  }
  function onPointerUp() {
    drag.current = null;
  }

  function exportSquare() {
    const img = imgRef.current;
    if (!img) return;
    const out = document.createElement("canvas");
    out.width = OUT;
    out.height = OUT;
    const ctx = out.getContext("2d")!;
    const base = Math.max(OUT / img.width, OUT / img.height);
    const scale = base * zoom;
    // map editor offsets (preview is 280px) to OUT
    const preview = canvasRef.current?.width ?? 280;
    const ratio = OUT / preview;
    const w = img.width * scale * ratio;
    const h = img.height * scale * ratio;
    const x = (OUT - w) / 2 + offset.x * ratio;
    const y = (OUT - h) / 2 + offset.y * ratio;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, OUT, OUT);
    ctx.drawImage(img, x, y, w, h);
    onSave(out.toDataURL("image/jpeg", 0.9));
  }

  return (
    <div className="avatar-editor-overlay">
      <header className="appbar settings-bar">
        <GlassIconButton icon={<X size={20} strokeWidth={1.5} />} size={40} aria-label="Отмена" onClick={onCancel} />
        <h1 className="appbar-title m-0">Фото профиля</h1>
        <GlassIconButton icon={<Check size={20} strokeWidth={1.8} />} size={40} accent aria-label="Готово" onClick={exportSquare} />
      </header>
      <div className="avatar-editor-body">
        <canvas
          ref={canvasRef}
          width={280}
          height={280}
          className="avatar-editor-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />
        <p className="note" style={{ textAlign: "center", marginTop: 12 }}>
          Перетащите фото и подгоните масштаб
        </p>
        <div className="avatar-editor-zoom">
          <button type="button" className="bday-nav" aria-label="Уменьшить" onClick={() => setZoom((z) => Math.max(1, +(z - 0.15).toFixed(2)))}>
            <ZoomOut size={18} />
          </button>
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Масштаб"
          />
          <button type="button" className="bday-nav" aria-label="Увеличить" onClick={() => setZoom((z) => Math.min(3, +(z + 0.15).toFixed(2)))}>
            <ZoomIn size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
