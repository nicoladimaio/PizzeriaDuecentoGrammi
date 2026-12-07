import type { Metadata } from "next";
import { AdminSetPassword } from "@/components/admin-set-password";

export const metadata: Metadata = {
  title: "Scegli la password",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function PasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Il codice arriva dal link nell'email (lib/password-link.ts).
  const { code } = await searchParams;
  return <AdminSetPassword code={typeof code === "string" ? code : ""} />;
}
