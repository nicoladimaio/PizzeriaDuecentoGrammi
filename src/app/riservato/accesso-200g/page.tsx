import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin-login-form";

export const metadata: Metadata = {
  title: "Area riservata",
  robots: {
    index: false,
    follow: false,
  },
};

export default function HiddenLoginPage() {
  return <AdminLoginForm />;
}
