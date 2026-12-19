import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

export function ArrowLeftIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export function PencilIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

export function CameraIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}

export function UserIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20a8 8 0 0 1 16 0" />
    </svg>
  );
}

export function MailIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect width="20" height="16" x="2" y="4" rx="2.5" />
      <path d="m22 7-10 6L2 7" />
    </svg>
  );
}

export function PhoneIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.33 1.78.63 2.62a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.46-1.2a2 2 0 0 1 2.11-.45c.84.3 1.72.51 2.62.63A2 2 0 0 1 22 16.92Z" />
    </svg>
  );
}

export function CalendarIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect width="18" height="18" x="3" y="4" rx="2.5" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

export function GenderIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="9" r="5" />
      <path d="M12 14v7M9 18h6" />
    </svg>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect width="18" height="11" x="3" y="11" rx="2.5" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

export function ShieldIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2m-7.07-14.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2m-14.07 7.07 1.41-1.41m11.32-11.32 1.41-1.41" />
    </svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
    </svg>
  );
}

export function MonitorIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect width="20" height="14" x="2" y="3" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}

export function GlobeIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
    </svg>
  );
}

export function BellIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

export function ReceiptIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
      <path d="M8 7h8M8 11h8M8 15h5" />
    </svg>
  );
}

export function PieIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
      <path d="M22 12A10 10 0 0 0 12 2v10Z" />
    </svg>
  );
}

export function RepeatIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m17 2 4 4-4 4" />
      <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
      <path d="m7 22-4-4 4-4" />
      <path d="M21 13v1a4 4 0 0 1-4 4H3" />
    </svg>
  );
}

export function DownloadIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m7 10 5 5 5-5M12 15V3" />
    </svg>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m20 6-11 11-5-5" />
    </svg>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

export function LogOutIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5M21 12H9" />
    </svg>
  );
}

export function InfoIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4M12 8h.01" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export function WalletIllustration({ className = "h-24 w-36" }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 120" fill="none" className={className} aria-hidden="true">
      <ellipse cx="98" cy="100" rx="64" ry="11" fill="#e9cfd0" fillOpacity="0.45" />
      {/* Soft decorative circle */}
      <circle cx="118" cy="54" r="40" fill="#f6e3e1" />
      <circle cx="48" cy="74" r="22" fill="#f7e7dc" />
      {/* Gold coin */}
      <circle cx="132" cy="36" r="16" fill="#e6c88a" stroke="#c8a96a" strokeWidth="2.5" />
      <circle cx="132" cy="36" r="10.5" fill="#f2ddb0" stroke="#c8a96a" strokeWidth="1.2" />
      <text x="132" y="41" textAnchor="middle" fill="#8d6b2b" fontSize="13" fontWeight="700" fontFamily="serif">
        Rp
      </text>
      {/* Floating small coin */}
      <circle cx="52" cy="34" r="9" fill="#f2d6d9" stroke="#c57d8a" strokeWidth="1.8" />
      <path d="M52 29v10M47 34h10" stroke="#a35262" strokeWidth="1.5" strokeLinecap="round" />
      {/* Card behind wallet */}
      <rect x="64" y="28" width="60" height="38" rx="8" transform="rotate(-10 64 28)" fill="#d894a0" />
      <rect x="70" y="37" width="18" height="10" rx="2.5" transform="rotate(-10 70 37)" fill="#f7e6c4" />
      {/* Main Burgundy Wallet */}
      <rect x="44" y="46" width="88" height="54" rx="13" fill="var(--janvera-primary, #6f1d2a)" />
      <rect x="44" y="46" width="88" height="16" rx="10" fill="#8f2436" fillOpacity="0.45" />
      <path d="M48 56h80" stroke="#f0d9d5" strokeOpacity="0.35" strokeDasharray="3 3" strokeWidth="1.2" />
      {/* Clasp */}
      <rect x="106" y="65" width="32" height="18" rx="9" fill="#c8a96a" />
      <circle cx="115" cy="74" r="4" fill="#fff5e0" />
      {/* Sparkles */}
      <path d="M156 60l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#c8a96a" fillOpacity="0.7" />
      <path d="M32 54l1.5 3.5 3.5 1.5-3.5 1.5L32 64l-1.5-3.5L27 59l3.5-1.5Z" fill="#d9887a" fillOpacity="0.8" />
    </svg>
  );
}

export function SettingsIllustration({ className = "h-24 w-36" }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 120" fill="none" className={className} aria-hidden="true">
      <ellipse cx="98" cy="100" rx="64" ry="11" fill="#e9cfd0" fillOpacity="0.45" />
      <circle cx="116" cy="54" r="40" fill="#f6e3e1" />
      <circle cx="48" cy="74" r="22" fill="#f7e7dc" />
      {/* Sliders Panel */}
      <rect x="48" y="34" width="76" height="62" rx="14" fill="#ffffff" stroke="#eadfdd" strokeWidth="2" />
      <line x1="62" y1="52" x2="110" y2="52" stroke="#eadfdd" strokeWidth="4" strokeLinecap="round" />
      <line x1="62" y1="52" x2="88" y2="52" stroke="var(--janvera-primary, #6f1d2a)" strokeWidth="4" strokeLinecap="round" />
      <circle cx="88" cy="52" r="5.5" fill="var(--janvera-primary, #6f1d2a)" stroke="#ffffff" strokeWidth="2" />
      <line x1="62" y1="68" x2="110" y2="68" stroke="#eadfdd" strokeWidth="4" strokeLinecap="round" />
      <line x1="62" y1="68" x2="76" y2="68" stroke="#c8a96a" strokeWidth="4" strokeLinecap="round" />
      <circle cx="76" cy="68" r="5.5" fill="#c8a96a" stroke="#ffffff" strokeWidth="2" />
      <line x1="62" y1="84" x2="110" y2="84" stroke="#eadfdd" strokeWidth="4" strokeLinecap="round" />
      <line x1="62" y1="84" x2="98" y2="84" stroke="#d9887a" strokeWidth="4" strokeLinecap="round" />
      <circle cx="98" cy="84" r="5.5" fill="#d9887a" stroke="#ffffff" strokeWidth="2" />
      {/* Floating Gear */}
      <g transform="translate(128,44)">
        <circle cx="0" cy="0" r="18" fill="var(--janvera-primary, #6f1d2a)" />
        <circle cx="0" cy="0" r="7" fill="#fbf7f6" />
        <path
          d="M0-22v6M0 16v6M-22 0h6M16 0h6M-15.5-15.5l4.2 4.2M11.3 11.3l4.2 4.2M15.5-15.5l-4.2 4.2M-11.3 11.3l-4.2 4.2"
          stroke="var(--janvera-primary, #6f1d2a)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle cx="0" cy="0" r="7" fill="#fbf7f6" />
      </g>
      {/* Shield check accent */}
      <circle cx="46" cy="36" r="12" fill="#f3e2d8" stroke="#c8a96a" strokeWidth="1.6" />
      <path d="m41 36 3.5 3.5 7-7" stroke="#8d6b2b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M156 80l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2Z" fill="#c8a96a" fillOpacity="0.7" />
    </svg>
  );
}
