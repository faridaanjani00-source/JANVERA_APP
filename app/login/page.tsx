import { LoginForm } from "@/components/LoginForm";
import { isLocalMode } from "@/lib/runtime-mode";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    verified?: string;
    verify_error?: string;
    unverified?: string;
    oauth_error?: string;
  }>;
}) {
  const [localMode, params] = await Promise.all([isLocalMode(), searchParams]);
  const verifyError =
    params.verify_error === "expired"
      ? "expired"
      : params.verify_error === "invalid"
        ? "invalid"
        : null;

  return (
    <LoginForm
      localMode={localMode}
      verified={params.verified === "1"}
      verifyError={verifyError}
      unverified={params.unverified === "1"}
      oauthError={params.oauth_error === "cancelled" ? "cancelled" : params.oauth_error === "failed" ? "failed" : null}
    />
  );
}
