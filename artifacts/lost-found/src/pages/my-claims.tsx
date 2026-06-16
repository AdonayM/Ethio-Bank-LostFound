import { Layout } from "@/components/layout";
import { useAuth } from "@/contexts/auth-context";
import { useGetMyClaims } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { format } from "date-fns";
import { Link, Redirect } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, ArrowRight, Clock, CheckCircle, XCircle } from "lucide-react";

export default function MyClaims() {
  const { user, isLoading: userLoading } = useAuth();
  
  const { data: claims, isLoading: claimsLoading } = useGetMyClaims({
    query: {
      enabled: !!user,
      queryKey: ["myClaims"]
    }
  });

  if (userLoading) {
    return (
      <Layout>
        <div className="space-y-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-[400px] w-full" />
        </div>
      </Layout>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">My Claims</h1>
        <p className="text-muted-foreground">
          Track the status of items you have claimed.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            Submitted Claims
          </CardTitle>
          <CardDescription>Your history of submitted ownership claims</CardDescription>
        </CardHeader>
        <CardContent>
          {claimsLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full" />)}
            </div>
          ) : claims && claims.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b">
                  <tr>
                    <th className="px-4 py-3 font-medium">Item</th>
                    <th className="px-4 py-3 font-medium">Date Submitted</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Notes</th>
                    <th className="px-4 py-3 font-medium text-right">View</th>
                  </tr>
                </thead>
                <tbody>
                  {claims.map((claim) => (
                    <tr key={claim.id} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <p className="font-medium line-clamp-1">{claim.itemTitle}</p>
                      </td>
                      <td className="px-4 py-3">{format(new Date(claim.createdAt), 'MMM d, yyyy')}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold
                          ${claim.status === 'pending' ? 'bg-amber-100 text-amber-800' : 
                            claim.status === 'approved' ? 'bg-green-100 text-green-800' : 
                            'bg-red-100 text-red-800'}`}>
                          {claim.status === 'pending' && <Clock className="w-3 h-3" />}
                          {claim.status === 'approved' && <CheckCircle className="w-3 h-3" />}
                          {claim.status === 'rejected' && <XCircle className="w-3 h-3" />}
                          {claim.status.charAt(0).toUpperCase() + claim.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3 max-w-[200px]">
                        <p className="truncate text-muted-foreground">
                          {claim.adminNote || "-"}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/items/${claim.itemId}`}>
                          <Button variant="ghost" size="sm">
                            Details <ArrowRight className="w-4 h-4 ml-1" />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground border border-dashed rounded-lg bg-muted/10">
              <FileText className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-1">No claims found</h3>
              <p>You haven't submitted any ownership claims yet.</p>
              <Link href="/browse">
                <Button variant="outline" className="mt-4">Browse Found Items</Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </Layout>
  );
}