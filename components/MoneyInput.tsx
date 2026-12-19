"use client";

import { useMemo } from "react";

interface MoneyInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function MoneyInput({
  id,
  value,
  onChange,
  placeholder,
}: MoneyInputProps) {
  const display = useMemo(() => {
    const digits = value.replace(/\D/g, "");
    if (!digits) return "";
    const num = Number(digits);
    return new Intl.NumberFormat("id-ID", {
      maximumFractionDigits: 0,
    }).format(num);
  }, [value]);

  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-[#7a6a6a]">
        Rp
      </span>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={display}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
        placeholder={placeholder ?? "0"}
        className="w-full rounded-xl border border-[#dccfcc] bg-white py-2 pl-9 pr-3 text-sm font-medium text-[#2a1f1f] outline-none focus:border-[#8f2436]"
      />
    </div>
  );
}

