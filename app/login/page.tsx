import { LoginForm } from "@/components/LoginForm";
import { isLocalMode } from "@/lib/runtime-mode";

export default async function LoginPage() {
  const localMode = await isLocalMode();
  return <LoginForm localMode={localMode} />;
}
