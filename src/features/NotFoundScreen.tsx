import Link from "next/link";
import { AppLayout } from "@/components/layout/AppLayout";

export default function NotFoundScreen() {
  return (
    <AppLayout>
      <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4 md:min-h-[calc(100vh-4rem)]">
        <div className="text-center">
          <h1 className="mb-4 text-4xl font-bold">404</h1>
          <p className="mb-4 text-xl text-muted-foreground">Oops! Page not found</p>
          <Link href="/dashboard" className="text-primary underline hover:text-primary/90">
            Return to Home
          </Link>
        </div>
      </div>
    </AppLayout>
  );
}
