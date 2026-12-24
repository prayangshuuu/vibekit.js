import { requireSession } from "@/auth/session";
import { AccountSettings } from "@/components/account-settings";

export default async function Settings() {
  const { user } = await requireSession();
  return (
    <>
      <h1 className="page-title mb-6">Account settings</h1>
      <AccountSettings name={user.name} email={user.email} enabled={Boolean(user.twoFactorEnabled)} emailEnabled={Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)} />
    </>
  );
}
