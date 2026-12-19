"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AVATAR_MAP, DEFAULT_AVATAR_ID } from "@/components/brand/avatars";

export const AVATAR_STORAGE_PREFIX = "janvera_avatar_";
export const AVATAR_ID_STORAGE_PREFIX = "janvera_avatar_id_";

export function readLocalAvatar(userId: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(`${AVATAR_STORAGE_PREFIX}${userId}`);
  } catch {
    return null;
  }
}

export function readLocalAvatarId(userId: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(`${AVATAR_ID_STORAGE_PREFIX}${userId}`);
  } catch {
    return null;
  }
}

export function writeLocalAvatar(userId: string, dataUrl: string | null, avatarId?: string): void {
  if (typeof window === "undefined") return;
  try {
    const key = `${AVATAR_STORAGE_PREFIX}${userId}`;
    if (dataUrl) window.localStorage.setItem(key, dataUrl);
    else window.localStorage.removeItem(key);
    if (avatarId) {
      window.localStorage.setItem(`${AVATAR_ID_STORAGE_PREFIX}${userId}`, avatarId);
    }
    window.dispatchEvent(new CustomEvent("janvera:avatar", { detail: { userId } }));
  } catch {
    // Penyimpanan browser penuh / diblokir — abaikan.
  }
}

type AvatarViewProps = {
  avatarId: string | null | undefined;
  avatarUrl?: string | null;
  userId?: string;
  className?: string;
  emojiClassName?: string;
};

export function AvatarView({
  avatarId,
  avatarUrl,
  userId,
  className = "",
  emojiClassName = "text-xl",
}: AvatarViewProps) {
  const [localUrl, setLocalUrl] = useState<string | null>(null);
  const [localId, setLocalId] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    const sync = () => {
      setLocalUrl(readLocalAvatar(userId));
      setLocalId(readLocalAvatarId(userId));
    };
    sync();
    window.addEventListener("janvera:avatar", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("janvera:avatar", sync);
      window.removeEventListener("storage", sync);
    };
  }, [userId]);

  const effectiveId = (userId ? localId : null) || avatarId || DEFAULT_AVATAR_ID;
  const src = (userId ? localUrl : null) || avatarUrl;
  const avatar = AVATAR_MAP[effectiveId] ?? AVATAR_MAP[DEFAULT_AVATAR_ID];

  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="Avatar pengguna" className="h-full w-full object-cover" />
      ) : avatar.image ? (
        <Image
          src={avatar.image}
          alt={`Avatar ${avatar.name}`}
          fill
          sizes="192px"
          className="object-cover"
        />
      ) : (
        <span className={emojiClassName} aria-hidden="true" title={avatar.name}>
          {avatar.emoji}
        </span>
      )}
    </div>
  );
}
