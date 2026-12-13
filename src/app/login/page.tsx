import type { Metadata } from "next";
import LoginForm from "./login-form";

export const metadata: Metadata = {
  title: "Akses Petugas | Gempolin Kelurahan Gempolsari",
  description: "Portal masuk petugas Kelurahan Gempolsari",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { expired } = await searchParams;
  return <LoginForm expired={expired === "1"} />;
}
