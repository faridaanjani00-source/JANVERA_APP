import Image from "next/image";

type LogoProps = {
  className?: string;
  priority?: boolean;
  alt?: string;
};

/** Identitas visual resmi JANVÉRA — gambar lampiran asli, tanpa diubah. */
export function JanveraLogoMark({ className = "", priority, alt = "Logo JANVÉRA" }: LogoProps) {
  return (
    <Image
      src="/janvera/logo.png"
      alt={alt}
      width={256}
      height={256}
      priority={priority}
      className={`object-contain ${className}`}
    />
  );
}

export function JanveraWordmark({ className = "" }: { className?: string }) {
  return (
    <div className={className}>
      <div className="text-[1.55rem] font-semibold tracking-[0.18em] text-white">JANVÉRA</div>
      <div className="mt-0.5 text-[10px] tracking-[0.22em] text-[#f0d9d5] uppercase">
        Personal Finance Manager
      </div>
    </div>
  );
}
