import { Layout } from "@/components/layout";
import { useGetDashboardStats, useGetItemsByCategory, useGetItemsByLocation, useListItems, useListUsers, useApproveUser, useRejectUser, useListAllClaims, useApproveClaim, useRejectClaim } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Archive, CheckCircle, Clock, AlertCircle, Users, FileText, XCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
import { format } from "date-fns";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function Admin() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats({ query: { queryKey: ["dashboardStats"] } });
  const { data: categoryStats, isLoading: catLoading } = useGetItemsByCategory({ query: { queryKey: ["itemsByCategory"] } });
  const { data: locationStats, isLoading: locLoading } = useGetItemsByLocation({ query: { queryKey: ["itemsByLocation"] } });
  const { data: recentItems, isLoading: itemsLoading } = useListItems({ status: "open" }, { query: { queryKey: ["items", { status: "open" }] } });

  // Users
  const { data: pendingUsers, isLoading: pendingUsersLoading } = useListUsers({ status: 'pending' }, { query: { queryKey: ["users", { status: 'pending' }] } });
  const { data: approvedUsers, isLoading: approvedUsersLoading } = useListUsers({ status: 'approved' }, { query: { queryKey: ["users", { status: 'approved' }] } });
  
  // Claims
  const { data: pendingClaims, isLoading: pendingClaimsLoading } = useListAllClaims({ status: 'pending' }, { query: { queryKey: ["allClaims", { status: 'pending' }] } });

  return (
    <Layout>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Admin Dashboard</h1>
            <p className="text-muted-foreground">Overview of the lost & found system operations.</p>
          </div>
          <div className="flex gap-2">
            {stats?.pendingUsers ? (
              <Badge variant="destructive" className="flex items-center gap-1 text-sm py-1 px-3">
                <Users className="w-4 h-4" />
                {stats.pendingUsers} Pending Users
              </Badge>
            ) : null}
            {stats?.pendingClaims ? (
              <Badge variant="destructive" className="flex items-center gap-1 text-sm py-1 px-3 bg-amber-500 hover:bg-amber-600">
                <FileText className="w-4 h-4" />
                {stats.pendingClaims} Pending Claims
              </Badge>
            ) : null}
          </div>
        </div>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="users">
              User Approvals
              {stats?.pendingUsers ? (
                <span className="ml-2 bg-red-500 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center">
                  {stats.pendingUsers}
                </span>
              ) : null}
            </TabsTrigger>
            <TabsTrigger value="claims">
              Evidence Claims
              {stats?.pendingClaims ? (
                <span className="ml-2 bg-amber-500 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center">
                  {stats.pendingClaims}
                </span>
              ) : null}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-6 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="Total Open" value={stats?.totalOpen} loading={statsLoading} icon={<AlertCircle className="w-5 h-5 text-blue-500" />} />
              <StatCard title="Matched" value={stats?.totalMatched} loading={statsLoading} icon={<Clock className="w-5 h-5 text-amber-500" />} />
              <StatCard title="Resolved" value={stats?.totalResolved} loading={statsLoading} icon={<CheckCircle className="w-5 h-5 text-emerald-500" />} />
              <StatCard title="Resolution Rate" value={stats?.resolutionRate ? `${(stats.resolutionRate * 100).toFixed(1)}%` : '0%'} loading={statsLoading} icon={<Archive className="w-5 h-5 text-purple-500" />} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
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
                    {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
                  </div>
                ) : recentItems && recentItems.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b">
                        <tr>
                          <th className="px-4 py-3 font-medium">Type</th>
                          <th className="px-4 py-3 font-medium">Item</th>
                          <th className="px-4 py-3 font-medium">Location</th>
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
                            </td>
                            <td className="px-4 py-3">{item.branch}</td>
                            <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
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
          </TabsContent>

          <TabsContent value="users" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>User Approvals</CardTitle>
                <CardDescription>Review and approve new user registrations</CardDescription>
              </CardHeader>
              <CardContent>
                {pendingUsersLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
                  </div>
                ) : pendingUsers && pendingUsers.length > 0 ? (
                  <UserApprovalTable users={pendingUsers} />
                ) : (
                  <div className="text-center py-12 text-muted-foreground border border-dashed rounded-md bg-muted/10">
                    <CheckCircle className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                    <p>No pending user approvals.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="claims" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Evidence Claims</CardTitle>
                <CardDescription>Review claims submitted by users for lost items</CardDescription>
              </CardHeader>
              <CardContent>
                {pendingClaimsLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full" />)}
                  </div>
                ) : pendingClaims && pendingClaims.length > 0 ? (
                  <ClaimApprovalList claims={pendingClaims} />
                ) : (
                  <div className="text-center py-12 text-muted-foreground border border-dashed rounded-md bg-muted/10">
                    <CheckCircle className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                    <p>No pending evidence claims to review.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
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

function UserApprovalTable({ users }: { users: any[] }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const approveUser = useApproveUser();
  const rejectUser = useRejectUser();
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [actionType, setActionType] = useState<'approve'|'reject' | null>(null);
  const [note, setNote] = useState("");

  const handleAction = () => {
    if (!selectedUser || !actionType) return;
    
    const mutation = actionType === 'approve' ? approveUser : rejectUser;
    
    mutation.mutate({ id: selectedUser.id, data: { note } }, {
      onSuccess: () => {
        toast({ title: `User ${actionType}d successfully` });
        queryClient.invalidateQueries({ queryKey: ["users"] });
        queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
        setSelectedUser(null);
        setNote("");
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Action failed", description: err.message });
      }
    });
  };

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Contact</th>
              <th className="px-4 py-3 font-medium">Account No.</th>
              <th className="px-4 py-3 font-medium">Registered</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3 font-medium">{u.name}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-col">
                    <span className="text-xs">{u.email}</span>
                    <span className="text-xs text-muted-foreground">{u.phone}</span>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-xs">{u.accountNumber || "-"}</td>
                <td className="px-4 py-3 text-xs">{format(new Date(u.createdAt), 'MMM d, yyyy')}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => { setSelectedUser(u); setActionType('reject'); }}>
                      Reject
                    </Button>
                    <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => { setSelectedUser(u); setActionType('approve'); }}>
                      Approve
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={!!selectedUser} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{actionType === 'approve' ? 'Approve' : 'Reject'} User: {selectedUser?.name}</DialogTitle>
            <DialogDescription>
              {actionType === 'approve' 
                ? "This user will be able to report items and submit claims."
                : "This user will be denied access to the portal."}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <label className="text-sm font-medium block mb-2">Internal Note (Optional)</label>
            <Textarea 
              value={note} 
              onChange={(e) => setNote(e.target.value)} 
              placeholder="e.g., Verified account number with branch manager"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedUser(null)}>Cancel</Button>
            <Button 
              variant={actionType === 'approve' ? 'default' : 'destructive'} 
              className={actionType === 'approve' ? "bg-green-600 hover:bg-green-700" : ""}
              onClick={handleAction}
              disabled={approveUser.isPending || rejectUser.isPending}
            >
              Confirm {actionType === 'approve' ? 'Approval' : 'Rejection'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ClaimApprovalList({ claims }: { claims: any[] }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const approveClaim = useApproveClaim();
  const rejectClaim = useRejectClaim();
  const [selectedClaim, setSelectedClaim] = useState<any>(null);
  const [actionType, setActionType] = useState<'approve'|'reject' | null>(null);
  const [note, setNote] = useState("");

  const handleAction = () => {
    if (!selectedClaim || !actionType) return;
    
    const mutation = actionType === 'approve' ? approveClaim : rejectClaim;
    
    mutation.mutate({ id: selectedClaim.id, data: { note } }, {
      onSuccess: () => {
        toast({ title: `Claim ${actionType}d successfully` });
        queryClient.invalidateQueries({ queryKey: ["allClaims"] });
        queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
        setSelectedClaim(null);
        setNote("");
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Action failed", description: err.message });
      }
    });
  };

  return (
    <div className="space-y-4">
      {claims.map((claim) => (
        <Card key={claim.id} className="border-amber-200">
          <CardHeader className="bg-amber-50/50 pb-3">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  Claim for: <Link href={`/items/${claim.itemId}`} className="text-primary hover:underline">{claim.itemTitle}</Link>
                </CardTitle>
                <CardDescription>Submitted by {claim.userName} on {format(new Date(claim.createdAt), 'MMM d, yyyy')}</CardDescription>
              </div>
              <Badge className="bg-amber-500 hover:bg-amber-600">Pending Review</Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-4 text-sm">
            <div>
              <p className="font-semibold text-muted-foreground uppercase text-xs mb-1">Claim Description</p>
              <p className="p-3 bg-muted rounded-md">{claim.description}</p>
            </div>
            
            {claim.evidenceText && (
              <div>
                <p className="font-semibold text-muted-foreground uppercase text-xs mb-1">Evidence Details</p>
                <p className="p-3 bg-muted rounded-md">{claim.evidenceText}</p>
              </div>
            )}
            
            {claim.evidenceFileKey && (
              <div>
                <a href={`/api/storage/objects/${claim.evidenceFileKey}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-primary hover:underline bg-primary/5 px-3 py-2 rounded-md">
                  <FileText className="w-4 h-4" /> View Attached Evidence File
                </a>
              </div>
            )}

            <div className="flex gap-2 justify-end pt-2 border-t mt-4">
              <Button variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => { setSelectedClaim(claim); setActionType('reject'); }}>
                <XCircle className="w-4 h-4 mr-2" /> Reject Claim
              </Button>
              <Button className="bg-green-600 hover:bg-green-700" onClick={() => { setSelectedClaim(claim); setActionType('approve'); }}>
                <CheckCircle className="w-4 h-4 mr-2" /> Approve & Match
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      <Dialog open={!!selectedClaim} onOpenChange={(open) => !open && setSelectedClaim(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{actionType === 'approve' ? 'Approve' : 'Reject'} Claim</DialogTitle>
            <DialogDescription>
              {actionType === 'approve' 
                ? "Approving this claim will match the item with this user."
                : "Rejecting this claim will notify the user that their evidence was insufficient."}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <label className="text-sm font-medium block mb-2">Note for Claimant (Required for rejection)</label>
            <Textarea 
              value={note} 
              onChange={(e) => setNote(e.target.value)} 
              placeholder={actionType === 'reject' ? "Explain why the claim was rejected (e.g., serial number mismatch)" : "Optional notes for the claimant"}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedClaim(null)}>Cancel</Button>
            <Button 
              variant={actionType === 'approve' ? 'default' : 'destructive'} 
              className={actionType === 'approve' ? "bg-green-600 hover:bg-green-700" : ""}
              onClick={handleAction}
              disabled={approveClaim.isPending || rejectClaim.isPending || (actionType === 'reject' && !note.trim())}
            >
              Confirm {actionType === 'approve' ? 'Approval' : 'Rejection'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}