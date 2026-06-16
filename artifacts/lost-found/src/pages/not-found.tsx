import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { AlertTriangle, Home, Search } from "lucide-react";

export default function NotFound() {
  return (
    <Layout>
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="bg-muted/50 p-6 rounded-full mb-6">
          <AlertTriangle className="w-16 h-16 text-muted-foreground" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight mb-2 text-foreground">404 - Page Not Found</h1>
        <p className="text-xl text-muted-foreground max-w-md mb-8">
          The page you are looking for doesn't exist or has been moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <Link href="/">
            <Button size="lg" className="w-full sm:w-auto gap-2">
              <Home className="w-5 h-5" />
              Return Home
            </Button>
          </Link>
          <Link href="/browse">
            <Button size="lg" variant="outline" className="w-full sm:w-auto gap-2">
              <Search className="w-5 h-5" />
              Browse Items
            </Button>
          </Link>
        </div>
      </div>
    </Layout>
  );
}
