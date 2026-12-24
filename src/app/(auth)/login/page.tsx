import { connection } from "next/server";
import { quickDemoEnabled } from "@/auth/demo-config";
import { AuthForm } from "@/components/auth-form";
import { DemoAccess } from "@/components/demo-access";

export default async function Page() {
  await connection();
  const demo = quickDemoEnabled();
  return (
    <div className={demo ? "auth-split" : "mx-auto max-w-md"}>
      {demo && <DemoAccess />}
      <AuthForm mode="login" registrationClosed={process.env.VIBEKIT_DEMO_MODE === "true"} emailEnabled={Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)} />
    </div>
  );
}
