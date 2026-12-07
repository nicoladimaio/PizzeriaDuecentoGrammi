import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin-login-form";

export const metadata: Metadata = {
  title: "Area riservata",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function HiddenLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Dopo aver scelto la password si arriva qui con l'email già scritta.
  const { email } = await searchParams;
  return <AdminLoginForm initialEmail={typeof email === "string" ? email : ""} />;
}
