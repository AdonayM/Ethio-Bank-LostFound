import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Search, PlusCircle, AlertTriangle, ShieldCheck, Activity } from "lucide-react";
import { useGetRecentItems } from "@workspace/api-client-react";
import { ItemCard } from "@/components/item-card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: recentItems, isLoading } = useGetRecentItems({ limit: 6 }, { query: { queryKey: ["recentItems"] } });

  return (
    <Layout>
      <div className="flex flex-col gap-12 pb-10">
        {/* Hero Section */}
        <section className="bg-white rounded-2xl p-8 md:p-12 shadow-sm border overflow-hidden relative">
          <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
            <ShieldCheck className="w-64 h-64 text-primary" />
          </div>
          <div className="max-w-2xl relative z-10">
            <Badge className="bg-primary/10 text-primary border-primary/20 mb-6 hover:bg-primary/20">
              EthioBank Internal Systems
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-4">
              Lost & Found Portal
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              A secure, centralized system for reporting, tracking, and resolving lost and found items across all EthioBank branches.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/report?type=lost">
                <Button size="lg" className="w-full sm:w-auto gap-2 bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  <AlertTriangle className="w-5 h-5" />
                  Report Lost Item
                </Button>
              </Link>
              <Link href="/report?type=found">
                <Button size="lg" className="w-full sm:w-auto gap-2 bg-emerald-600 text-white hover:bg-emerald-700">
                  <PlusCircle className="w-5 h-5" />
                  Report Found Item
                </Button>
              </Link>
              <Link href="/browse">
                <Button size="lg" variant="outline" className="w-full sm:w-auto gap-2">
                  <Search className="w-5 h-5" />
                  Browse Directory
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Recent Activity */}
        <section>
          <div className="flex items-center gap-2 mb-6">
            <Activity className="w-5 h-5 text-primary" />
            <h2 className="text-2xl font-bold tracking-tight">Recent Activity</h2>
          </div>
          
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-64 rounded-xl border bg-card p-4 flex flex-col gap-4">
                  <Skeleton className="h-6 w-1/3" />
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-16 w-full" />
                  <div className="mt-auto">
                    <Skeleton className="h-10 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : recentItems && recentItems.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentItems.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-white rounded-xl border border-dashed">
              <p className="text-muted-foreground">No recent activity found.</p>
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}

function Badge({ children, className }: { children: React.ReactNode, className?: string }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${className}`}>{children}</span>;
}
