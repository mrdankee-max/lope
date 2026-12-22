import { Bookmark } from "lucide-react";
import type { UserLite } from "@/lib/types";
import { avatarTone, initials } from "@/lib/client";

type Props = {
  peer: Pick<UserLite, "id" | "name" | "username"> & { online?: boolean; avatarUrl?: string | null };
  size?: number;
  saved?: boolean;
  showOnline?: boolean;
};

export default function Avatar({ peer, size = 56, saved = false, showOnline = false }: Props) {
  const isService = peer.username === "lope";
  const bg = saved || isService ? "var(--accent)" : avatarTone(peer.id);
  const src = peer.avatarUrl || null;
  return (
    <span className="avatar-wrap" style={{ width: size, height: size }}>
      <span
        className="avatar"
        style={{
          width: size,
          height: size,
          background: src ? "transparent" : bg,
          fontSize: Math.round(size * 0.38),
          overflow: "hidden",
        }}
      >
        {src && !saved ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" draggable={false} />
        ) : saved ? (
          <Bookmark size={Math.round(size * 0.46)} strokeWidth={1.5} />
        ) : isService ? (
          "L"
        ) : (
          initials(peer.name)
        )}
      </span>
      {showOnline && peer.online && !saved ? <span className="online-dot" /> : null}
    </span>
  );
}
