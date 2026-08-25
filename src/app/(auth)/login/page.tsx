import { redirect } from "next/navigation";

/** Kept as a compatibility route; the class site is publicly browsable. */
export default function LoginPage() {
  redirect("/dashboard");
}
