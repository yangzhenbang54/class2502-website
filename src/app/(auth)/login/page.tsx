import { redirect } from "next/navigation";

// Login UI removed: legacy links go straight to the public dashboard.
export default function LoginPage() {
  redirect("/dashboard");
}
