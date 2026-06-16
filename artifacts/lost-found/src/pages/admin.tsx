import { Layout } from "@/components/layout";
import { 
  useGetDashboardStats, 
  useGetItemsByCategory, 
  useGetItemsByLocation,
  useListItems
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { Archive, CheckCircle, Clock, AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
import { format } from "date-fns";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Admin() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats({ query: { queryKey: ["dashboardStats"] } });
  const { data: categoryStats, isLoading: catLoading } = useGetItemsByCategory({ query: { queryKey: ["itemsByCategory"] } });
  const { data: locationStats, isLoading: locLoading } = useGetItemsByLocation({ query: { queryKey: ["itemsByLocation"] } });
  const { data: recentItems, isLoading: itemsLoading } = useListItems({ status: "open" }, { query: { queryKey: ["items", { status: "open" }] } });

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#a288fe', '#ff6666'];

  return (
    <Layout>
      <div className="flex flex-col gap-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">Overview of the lost & found system operations.</p>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Total Open" 
            value={stats?.totalOpen} 
            loading={statsLoading} 
            icon={<AlertCircle className="w-5 h-5 text-blue-500" />} 
          />
          <StatCard 
            title="Matched" 
            value={stats?.totalMatched} 
            loading={statsLoading} 
            icon={<Clock className="w-5 h-5 text-amber-500" />} 
          />
          <StatCard 
            title="Resolved" 
            value={stats?.totalResolved} 
            loading={statsLoading} 
            icon={<CheckCircle className="w-5 h-5 text-emerald-500" />} 
          />
          <StatCard 
            title="Resolution Rate" 
            value={stats?.resolutionRate ? `${(stats.resolutionRate * 100).toFixed(1)}%` : '0%'} 
            loading={statsLoading} 
            icon={<Archive className="w-5 h-5 text-purple-500" />} 
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Chart: By Category */}
          <Card>
            <CardHeader>
              <CardTitle>Items by Category</CardTitle>
              <CardDescription>Breakdown of lost and found items by category type</CardDescription>
            </CardHeader>
            <CardContent>
              {catLoading ? (
                <Skeleton className="w-full h-[300px]" />
              ) : categoryStats && categoryStats.length > 0 ? (
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryStats} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="categoryName" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="lostCount" name="Lost" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="foundCount" name="Found" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground border border-dashed rounded-md">
                  No category data available
                </div>
              )}
            </CardContent>
          </Card>

          {/* Chart: By Location */}
          <Card>
            <CardHeader>
              <CardTitle>Items by Branch/Location</CardTitle>
              <CardDescription>Distribution of reports across bank branches</CardDescription>
            </CardHeader>
            <CardContent>
              {locLoading ? (
                <Skeleton className="w-full h-[300px]" />
              ) : locationStats && locationStats.length > 0 ? (
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={locationStats.slice(0, 7)} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" />
                      <YAxis dataKey="branch" type="category" width={100} tick={{fontSize: 12}} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="total" name="Total Items" fill="hsl(var(--chart-2))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground border border-dashed rounded-md">
                  No location data available
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Open Items Table */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Open Cases</CardTitle>
              <CardDescription>Items that need attention or matching</CardDescription>
            </div>
            <Link href="/browse?status=open">
              <Button variant="outline" size="sm">View All</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {itemsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : recentItems && recentItems.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b">
                    <tr>
                      <th className="px-4 py-3 font-medium">Type</th>
                      <th className="px-4 py-3 font-medium">Item</th>
                      <th className="px-4 py-3 font-medium">Location</th>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentItems.slice(0, 5).map((item) => (
                      <tr key={item.id} className="border-b last:border-0 hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded text-xs font-semibold ${item.type === 'lost' ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'}`}>
                            {item.type.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium line-clamp-1">{item.title}</p>
                          <p className="text-xs text-muted-foreground">{item.categoryName}</p>
                        </td>
                        <td className="px-4 py-3">{item.branch}</td>
                        <td className="px-4 py-3">{format(new Date(item.incidentDate), 'MMM d, yyyy')}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link href={`/items/${item.id}`}>
                            <Button variant="ghost" size="sm">Manage</Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground border border-dashed rounded-md">
                No open cases found.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

function StatCard({ title, value, loading, icon }: { title: string; value?: string | number; loading: boolean; icon: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="p-6 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
          {loading ? (
            <Skeleton className="h-8 w-16" />
          ) : (
            <h3 className="text-3xl font-bold">{value !== undefined ? value : '-'}</h3>
          )}
        </div>
        <div className="p-3 bg-muted rounded-full">
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}
