import { redirect } from "next/navigation";

// Middleware redirects authenticated users to their role dashboard. If we get
// here, the user is unauthenticated, so send them to login.
export default function Home() {
  redirect("/login");
}
