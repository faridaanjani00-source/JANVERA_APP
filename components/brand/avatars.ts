export type AvatarGroup = "janvera" | "perempuan" | "lakilaki";

export type AvatarOption = {
  id: string;
  name: string;
  emoji: string;
  bg: string;
  accent: string;
  group: AvatarGroup;
  label?: string;
  image?: string;
};

/** Avatar bawaan JANVÉRA + karakter pilihan (6 perempuan, 10 laki-laki). */
export const AVATARS: AvatarOption[] = [
  {
    id: "coin",
    name: "Koin JANVÉRA",
    emoji: "🪙",
    bg: "#f7ead0",
    accent: "#c8a96a",
    group: "janvera",
    label: "Default",
    image: "/janvera/avatars/coin.png",
  },

  {
    id: "nami",
    name: "Nami",
    emoji: "🧡",
    bg: "#ffe2c4",
    accent: "#e9792c",
    group: "perempuan",
    label: "Navigator",
    image: "/janvera/avatars/nami.png",
  },
  {
    id: "nico-robin",
    name: "Nico Robin",
    emoji: "🌺",
    bg: "#e6d9f5",
    accent: "#6b4b9a",
    group: "perempuan",
    label: "Arkeolog",
    image: "/janvera/avatars/nico-robin.png",
  },
  {
    id: "boa-hancock",
    name: "Boa Hancock",
    emoji: "💋",
    bg: "#f8d7dc",
    accent: "#b8274d",
    group: "perempuan",
    label: "Kaisar",
    image: "/janvera/avatars/boa-hancock.png",
  },
  {
    id: "vivi",
    name: "Vivi",
    emoji: "👑",
    bg: "#d6e9fb",
    accent: "#2c6fb5",
    group: "perempuan",
    label: "Putri",
    image: "/janvera/avatars/vivi.png",
  },
  {
    id: "perona",
    name: "Perona",
    emoji: "👻",
    bg: "#f6d9e8",
    accent: "#b84f86",
    group: "perempuan",
    label: "Ghost",
    image: "/janvera/avatars/perona.png",
  },
  {
    id: "jewelry-bonney",
    name: "Jewelry Bonney",
    emoji: "💎",
    bg: "#fbeec5",
    accent: "#b58a1f",
    group: "perempuan",
    label: "Supernova",
    image: "/janvera/avatars/jewelry-bonney.png",
  },

  {
    id: "monkey-d-luffy",
    name: "Monkey D. Luffy",
    emoji: "🎩",
    bg: "#ffe0d8",
    accent: "#c8352b",
    group: "lakilaki",
    label: "Kapten",
    image: "/janvera/avatars/monkey-d-luffy.png",
  },
  {
    id: "roronoa-zoro",
    name: "Roronoa Zoro",
    emoji: "⚔️",
    bg: "#d9ead9",
    accent: "#2f7d4f",
    group: "lakilaki",
    label: "Swordmaster",
    image: "/janvera/avatars/roronoa-zoro.png",
  },
  {
    id: "sanji",
    name: "Sanji",
    emoji: "🍳",
    bg: "#dce9f7",
    accent: "#2f5f9e",
    group: "lakilaki",
    label: "Koki",
    image: "/janvera/avatars/sanji.png",
  },
  {
    id: "usopp",
    name: "Usopp",
    emoji: "🎯",
    bg: "#f8edcc",
    accent: "#a97b1d",
    group: "lakilaki",
    label: "Sniper",
    image: "/janvera/avatars/usopp.png",
  },
  {
    id: "tony-tony-chopper",
    name: "Tony Tony Chopper",
    emoji: "🦌",
    bg: "#f8dada",
    accent: "#b33c4b",
    group: "lakilaki",
    label: "Dokter",
    image: "/janvera/avatars/tony-tony-chopper.png",
  },
  {
    id: "trafalgar-law",
    name: "Trafalgar Law",
    emoji: "⚕️",
    bg: "#d7e2ee",
    accent: "#274b73",
    group: "lakilaki",
    label: "Dokter",
    image: "/janvera/avatars/trafalgar-law.png",
  },
  {
    id: "portgas-d-ace",
    name: "Portgas D. Ace",
    emoji: "🔥",
    bg: "#ffe1c9",
    accent: "#d7531f",
    group: "lakilaki",
    label: "Komandan",
    image: "/janvera/avatars/portgas-d-ace.png",
  },
  {
    id: "sabo",
    name: "Sabo",
    emoji: "🕶️",
    bg: "#e0e3ea",
    accent: "#3b465e",
    group: "lakilaki",
    label: "Chief of Staff",
    image: "/janvera/avatars/sabo.png",
  },
  {
    id: "shanks",
    name: "Shanks",
    emoji: "🗡️",
    bg: "#f7ded9",
    accent: "#a52c37",
    group: "lakilaki",
    label: "Yonko",
    image: "/janvera/avatars/shanks.png",
  },
  {
    id: "jinbe",
    name: "Jinbe",
    emoji: "🌊",
    bg: "#d3e9f2",
    accent: "#1d6f9c",
    group: "lakilaki",
    label: "Helmsman",
    image: "/janvera/avatars/jinbe.png",
  },
];

export const AVATAR_MAP: Record<string, AvatarOption> = Object.fromEntries(
  AVATARS.map((a) => [a.id, a]),
);

export const DEFAULT_AVATAR_ID = "coin";

export const AVATAR_GROUPS: Array<{ id: AvatarGroup; title: string; subtitle: string }> = [
  { id: "janvera", title: "Identitas JANVÉRA", subtitle: "Avatar bawaan" },
  { id: "perempuan", title: "Karakter Perempuan", subtitle: "6 pilihan" },
  { id: "lakilaki", title: "Karakter Laki-laki", subtitle: "10 pilihan" },
];
