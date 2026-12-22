"use client";

import { useEffect, useRef } from "react";

type Anim = { destroy(): void; play(): void };

// Анимированный стикер (TGS → Lottie JSON из /public/stickers).
// Автоплей + loop. Без перезапуска по клику.
export default function Sticker({ id, size = 140 }: { id: string; size?: number; loop?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const anim = useRef<Anim | null>(null);
  useEffect(() => {
    let dead = false;
    (async () => {
      const [{ default: lottie }, data] = await Promise.all([
        import("lottie-web/build/player/lottie_light"),
        fetch(`/stickers/${id}.json`).then((r) => r.json()),
      ]);
      if (dead || !box.current) return;
      anim.current = lottie.loadAnimation({
        container: box.current,
        renderer: "svg",
        loop: true,
        autoplay: true,
        animationData: data,
      }) as unknown as Anim;
    })().catch(() => {});
    return () => {
      dead = true;
      anim.current?.destroy();
      anim.current = null;
    };
  }, [id]);
  return <div ref={box} className="sticker" style={{ width: size, height: size }} aria-hidden />;
}
