import { requireSession } from "@/auth/session";
import { AccountSettings } from "@/components/account-settings";

export default async function Settings() {
  const { user } = await requireSession();
  if (user.demoWorkspace) return (
    <>
      <h1 className="page-title">Account settings</h1>
      <p className="hint mt-3">Profile and security changes are available with a personal account.</p>
    </>
  );
  return (
    <>
      <h1 className="page-title mb-6">Account settings</h1>
      <AccountSettings name={user.name} email={user.email} enabled={Boolean(user.twoFactorEnabled)} emailEnabled={Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)} />
    </>
  );
}
