import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./server";

export const currentSession = cache(async () => {
  const requestHeaders = await headers();
  return getAuth().api.getSession({ headers: requestHeaders });
});

export async function requireSession() {
  const session = await currentSession();
  if (!session) redirect("/login");
  if (session.session.needsMfa) redirect("/verify-mfa");
  return session;
}
