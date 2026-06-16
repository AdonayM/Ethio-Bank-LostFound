import { Layout } from "@/components/layout";
import { useLocation, useParams } from "wouter";
import { 
  useGetItem, 
  useGetItemMatches, 
  useResolveItem,
  useDeleteItem,
  useUpdateItem
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
import { CategoryIcon } from "@/components/category-icon";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { 
  AlertTriangle, 
  Calendar, 
  CheckCircle, 
  ChevronLeft, 
  Info, 
  MapPin, 
  Search, 
  ShieldCheck, 
  Trash2, 
  User 
} from "lucide-react";
import { ItemCard } from "@/components/item-card";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

export default function ItemDetail() {
  const { id } = useParams<{ id: string }>();
  const itemId = Number(id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [resolveNote, setResolveNote] = useState("");
  const [isResolveDialogOpen, setIsResolveDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const { data: item, isLoading, isError } = useGetItem(itemId, { 
    query: { 
      enabled: !!itemId && !isNaN(itemId),
      queryKey: ["item", itemId]
    } 
  });

  const { data: matches, isLoading: matchesLoading } = useGetItemMatches(itemId, {
    query: {
      enabled: !!itemId && !isNaN(itemId) && item?.status !== "resolved",
      queryKey: ["itemMatches", itemId]
    }
  });

  const resolveMutation = useResolveItem();
  const deleteMutation = useDeleteItem();
  const updateMutation = useUpdateItem();

  const handleStatusChange = (newStatus: "open" | "matched") => {
    updateMutation.mutate({ id: itemId, data: { status: newStatus } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["item", itemId] });
        queryClient.invalidateQueries({ queryKey: ["items"] });
        toast({
          title: "Status Updated",
          description: `Item status changed to ${newStatus}.`
        });
      },
      onError: () => {
        toast({
          variant: "destructive",
          title: "Failed to update status",
          description: "An error occurred while updating the status."
        });
      }
    });
  };

  const handleResolve = () => {
    resolveMutation.mutate({ id: itemId, data: { resolvedNote: resolveNote } }, {
      onSuccess: () => {
        setIsResolveDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: ["item", itemId] });
        queryClient.invalidateQueries({ queryKey: ["items"] });
        queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
        toast({
          title: "Item Resolved",
          description: "The case has been marked as resolved successfully."
        });
      },
      onError: () => {
        toast({
          variant: "destructive",
          title: "Failed to resolve item",
          description: "An error occurred while updating the status."
        });
      }
    });
  };

  const handleDelete = () => {
    deleteMutation.mutate({ id: itemId }, {
      onSuccess: () => {
        setIsDeleteDialogOpen(false);
        toast({
          title: "Item Deleted",
          description: "The record has been permanently removed."
        });
        setLocation("/browse");
      },
      onError: () => {
        toast({
          variant: "destructive",
          title: "Failed to delete item",
          description: "An error occurred while removing the record."
        });
      }
    });
  };

  if (isError) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <AlertTriangle className="w-16 h-16 text-destructive mb-4" />
          <h2 className="text-2xl font-bold mb-2">Item Not Found</h2>
          <p className="text-muted-foreground mb-6">The item you're looking for doesn't exist or has been removed.</p>
          <Button onClick={() => setLocation("/browse")}>Return to Directory</Button>
        </div>
      </Layout>
    );
  }

  if (isLoading || !item) {
    return (
      <Layout>
        <div className="mb-6">
          <Skeleton className="h-10 w-24 mb-4" />
          <Skeleton className="h-12 w-3/4 mb-4" />
          <Skeleton className="h-6 w-1/3" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-6">
        <Button variant="ghost" className="mb-4 -ml-4" onClick={() => window.history.back()}>
          <ChevronLeft className="w-4 h-4 mr-1" /> Back
        </Button>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-2">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <span className={`px-3 py-1 rounded-md text-sm font-bold uppercase tracking-wider ${
                item.type === 'lost' ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'
              }`}>
                {item.type}
              </span>
              <StatusBadge status={item.status} />
              <span className="text-sm text-muted-foreground font-mono bg-muted px-2 py-1 rounded">
                Ref: #{item.id}
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-2">{item.title}</h1>
            <div className="flex items-center text-muted-foreground">
              <CategoryIcon name={item.categoryName} className="w-5 h-5 mr-2" />
              <span className="text-lg">{item.categoryName}</span>
            </div>
          </div>
          
          {/* Admin Actions */}
          {item.status !== 'resolved' && (
            <div className="flex gap-2">
              {item.status === 'open' ? (
                <Button 
                  variant="outline" 
                  className="bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100 hover:text-amber-700"
                  onClick={() => handleStatusChange("matched")}
                  disabled={updateMutation.isPending}
                >
                  Mark as Matched
                </Button>
              ) : (
                <Button 
                  variant="outline" 
                  onClick={() => handleStatusChange("open")}
                  disabled={updateMutation.isPending}
                >
                  Revert to Open
                </Button>
              )}

              <Dialog open={isResolveDialogOpen} onOpenChange={setIsResolveDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Resolve Case
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Resolve Case #{item.id}</DialogTitle>
                    <DialogDescription>
                      Marking this case as resolved indicates the item has been returned to its owner.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Resolution Notes</label>
                      <Textarea 
                        placeholder="Detail how the item was returned, ID verified, etc."
                        value={resolveNote}
                        onChange={(e) => setResolveNote(e.target.value)}
                        rows={4}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsResolveDialogOpen(false)}>Cancel</Button>
                    <Button 
                      className="bg-emerald-600 hover:bg-emerald-700 text-white" 
                      onClick={handleResolve}
                      disabled={resolveMutation.isPending}
                    >
                      Confirm Resolution
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="destructive" size="icon">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Delete Record</DialogTitle>
                    <DialogDescription>
                      Are you sure you want to permanently delete this record? This action cannot be undone.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter className="mt-4">
                    <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>Cancel</Button>
                    <Button 
                      variant="destructive"
                      onClick={handleDelete}
                      disabled={deleteMutation.isPending}
                    >
                      Delete Permanently
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="border-b bg-muted/20">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Info className="w-5 h-5" />
                Item Information
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="prose max-w-none mb-8">
                <h3 className="text-base font-semibold uppercase tracking-wider text-muted-foreground mb-2">Description</h3>
                <p className="text-foreground whitespace-pre-wrap">{item.description}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> Location
                  </h3>
                  <p className="font-medium">{item.branch}</p>
                  <p className="text-sm text-muted-foreground">{item.location}</p>
                </div>
                
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Incident Date
                  </h3>
                  <p className="font-medium">{format(new Date(item.incidentDate), "MMMM d, yyyy")}</p>
                  <p className="text-sm text-muted-foreground">Reported on {format(new Date(item.createdAt), "MMM d, yyyy")}</p>
                </div>

                {item.color && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Color</h3>
                    <p className="font-medium">{item.color}</p>
                  </div>
                )}

                {item.brand && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Brand/Make</h3>
                    <p className="font-medium">{item.brand}</p>
                  </div>
                )}

                {item.serialNumber && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Serial/ID Number</h3>
                    <p className="font-mono bg-muted inline-block px-2 py-0.5 rounded text-sm">{item.serialNumber}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {item.status === 'resolved' && (
            <Card className="border-emerald-200 bg-emerald-50/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-emerald-800 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5" />
                  Resolution Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm font-medium mb-1">Resolved on {item.resolvedAt ? format(new Date(item.resolvedAt), "MMMM d, yyyy h:mm a") : "Unknown Date"}</p>
                {item.resolvedNote && (
                  <div className="bg-white p-4 rounded-md border border-emerald-100 mt-3 text-sm text-emerald-900">
                    <p className="font-medium mb-1">Admin Notes:</p>
                    <p className="whitespace-pre-wrap">{item.resolvedNote}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Potential Matches Section */}
          {item.status !== 'resolved' && (
            <div>
              <h2 className="text-xl font-bold tracking-tight mb-4 flex items-center gap-2">
                <Search className="w-5 h-5 text-primary" />
                Potential Matches
              </h2>
              {matchesLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Skeleton className="h-48 w-full" />
                  <Skeleton className="h-48 w-full" />
                </div>
              ) : matches && matches.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {matches.map(match => (
                    <ItemCard key={match.id} item={match} />
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-dashed p-8 text-center">
                  <p className="text-muted-foreground">No obvious matches found in the system yet.</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="border-b bg-muted/20">
              <CardTitle className="flex items-center gap-2 text-lg">
                <User className="w-5 h-5" />
                Reporter Details
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Full Name</h3>
                <p className="font-medium">{item.reporterName}</p>
              </div>
              
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Phone Number</h3>
                <p className="font-medium">{item.reporterPhone}</p>
              </div>

              {item.reporterEmail && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Email Address</h3>
                  <a href={`mailto:${item.reporterEmail}`} className="font-medium text-primary hover:underline">
                    {item.reporterEmail}
                  </a>
                </div>
              )}

              {item.reporterAccountNumber && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">EthioBank Account</h3>
                  <p className="font-mono bg-muted inline-block px-2 py-0.5 rounded text-sm">
                    {item.reporterAccountNumber}
                  </p>
                </div>
              )}
            </CardContent>
            <CardFooter className="bg-muted/10 border-t p-4 flex flex-col items-stretch gap-2 text-sm text-center text-muted-foreground">
              <p>For internal bank use only.</p>
              <p>Verify identity before returning items.</p>
            </CardFooter>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
