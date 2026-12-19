import { DaftarForm } from "@/components/DaftarForm";
import { isLocalMode } from "@/lib/runtime-mode";

export default async function DaftarPage() {
  const localMode = await isLocalMode();
  return <DaftarForm localMode={localMode} />;
}
