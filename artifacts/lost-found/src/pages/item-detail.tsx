import { Layout } from "@/components/layout";
import { useLocation, useParams } from "wouter";
import { 
  useGetItem, 
  useGetItemMatches, 
  useResolveItem,
  useDeleteItem,
  useUpdateItem,
  useGetItemClaims,
  useSubmitClaim,
  useRequestUploadUrl
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/status-badge";
import { CategoryIcon } from "@/components/category-icon";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { 
  AlertTriangle, Calendar, CheckCircle, ChevronLeft, Info, MapPin, 
  Search, ShieldCheck, Trash2, User, FileText, UploadCloud, Loader2
} from "lucide-react";
import { ItemCard } from "@/components/item-card";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";

export default function ItemDetail() {
  const { id } = useParams<{ id: string }>();
  const itemId = Number(id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user, isApproved, isAdmin } = useAuth();

  const [resolveNote, setResolveNote] = useState("");
  const [isResolveDialogOpen, setIsResolveDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  
  // Claim Form State
  const [claimDescription, setClaimDescription] = useState("");
  const [claimEvidenceText, setClaimEvidenceText] = useState("");
  const [claimFile, setClaimFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: item, isLoading, isError } = useGetItem(itemId, { 
    query: { enabled: !!itemId && !isNaN(itemId), queryKey: ["item", itemId] } 
  });

  const { data: matches, isLoading: matchesLoading } = useGetItemMatches(itemId, {
    query: { enabled: !!itemId && !isNaN(itemId) && item?.status !== "resolved", queryKey: ["itemMatches", itemId] }
  });

  const { data: claims, isLoading: claimsLoading } = useGetItemClaims(itemId, {
    query: { enabled: !!itemId && !isNaN(itemId) && !!user, queryKey: ["itemClaims", itemId] }
  });

  const resolveMutation = useResolveItem();
  const deleteMutation = useDeleteItem();
  const updateMutation = useUpdateItem();
  const submitClaimMutation = useSubmitClaim();
  const requestUploadMutation = useRequestUploadUrl();

  const handleStatusChange = (newStatus: "open" | "matched") => {
    updateMutation.mutate({ id: itemId, data: { status: newStatus } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["item", itemId] });
        queryClient.invalidateQueries({ queryKey: ["items"] });
        toast({ title: "Status Updated", description: `Item status changed to ${newStatus}.` });
      },
      onError: () => toast({ variant: "destructive", title: "Update Failed", description: "An error occurred." })
    });
  };

  const handleResolve = () => {
    resolveMutation.mutate({ id: itemId, data: { resolvedNote: resolveNote } }, {
      onSuccess: () => {
        setIsResolveDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: ["item", itemId] });
        queryClient.invalidateQueries({ queryKey: ["items"] });
        queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
        toast({ title: "Item Resolved", description: "Case has been marked as resolved." });
      },
      onError: () => toast({ variant: "destructive", title: "Resolution Failed", description: "An error occurred." })
    });
  };

  const handleDelete = () => {
    deleteMutation.mutate({ id: itemId }, {
      onSuccess: () => {
        setIsDeleteDialogOpen(false);
        toast({ title: "Item Deleted", description: "Record has been permanently removed." });
        setLocation("/browse");
      },
      onError: () => toast({ variant: "destructive", title: "Deletion Failed", description: "An error occurred." })
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
        toast({ variant: "destructive", title: "File too large", description: "Max file size is 5MB." });
        return;
      }
      setClaimFile(file);
    }
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (claimDescription.length < 20) {
      toast({ variant: "destructive", title: "Invalid Input", description: "Description must be at least 20 characters." });
      return;
    }

    try {
      setIsUploading(true);
      let evidenceFileKey = undefined;

      if (claimFile) {
        const uploadRes = await requestUploadMutation.mutateAsync({
          data: { name: claimFile.name, size: claimFile.size, contentType: claimFile.type }
        });

        await fetch(uploadRes.uploadURL, {
          method: 'PUT',
          body: claimFile,
          headers: { 'Content-Type': claimFile.type }
        });
        
        evidenceFileKey = uploadRes.objectPath;
      }

      await submitClaimMutation.mutateAsync({
        id: itemId,
        data: {
          description: claimDescription,
          evidenceText: claimEvidenceText || undefined,
          evidenceFileKey
        }
      });

      toast({ title: "Claim Submitted", description: "Your claim has been submitted for review." });
      setClaimDescription("");
      setClaimEvidenceText("");
      setClaimFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      queryClient.invalidateQueries({ queryKey: ["itemClaims", itemId] });
      queryClient.invalidateQueries({ queryKey: ["myClaims"] });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Submission Failed", description: err.message });
    } finally {
      setIsUploading(false);
    }
  };

  if (isError) return (
    <Layout>
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <AlertTriangle className="w-16 h-16 text-destructive mb-4" />
        <h2 className="text-2xl font-bold mb-2">Item Not Found</h2>
        <Button className="mt-6" onClick={() => setLocation("/browse")}>Return to Directory</Button>
      </div>
    </Layout>
  );

  if (isLoading || !item) return (
    <Layout>
      <div className="mb-6"><Skeleton className="h-10 w-24 mb-4" /><Skeleton className="h-12 w-3/4 mb-4" /></div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6"><Skeleton className="h-64 w-full" /><Skeleton className="h-48 w-full" /></div>
        <div className="space-y-6"><Skeleton className="h-48 w-full" /></div>
      </div>
    </Layout>
  );

  const showClaimForm = user && isApproved && item.type === "lost" && item.status === "open";
  const userClaims = claims?.filter(c => c.userId === user?.id || isAdmin);

  return (
    <Layout>
      <div className="mb-6">
        <Button variant="ghost" className="mb-4 -ml-4" onClick={() => window.history.back()}>
          <ChevronLeft className="w-4 h-4 mr-1" /> Back
        </Button>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-2">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <span className={`px-3 py-1 rounded-md text-sm font-bold uppercase tracking-wider ${item.type === 'lost' ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'}`}>
                {item.type}
              </span>
              <StatusBadge status={item.status} />
              <span className="text-sm text-muted-foreground font-mono bg-muted px-2 py-1 rounded">Ref: #{item.id}</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-2">{item.title}</h1>
            <div className="flex items-center text-muted-foreground">
              <CategoryIcon name={item.categoryName} className="w-5 h-5 mr-2" />
              <span className="text-lg">{item.categoryName}</span>
            </div>
          </div>
          
          {isAdmin && item.status !== 'resolved' && (
            <div className="flex gap-2">
              {item.status === 'open' ? (
                <Button variant="outline" className="bg-amber-50 text-amber-600 border-amber-200" onClick={() => handleStatusChange("matched")}>Mark as Matched</Button>
              ) : (
                <Button variant="outline" onClick={() => handleStatusChange("open")}>Revert to Open</Button>
              )}

              <Dialog open={isResolveDialogOpen} onOpenChange={setIsResolveDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"><CheckCircle className="w-4 h-4" />Resolve Case</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Resolve Case #{item.id}</DialogTitle></DialogHeader>
                  <div className="py-4"><Textarea placeholder="Resolution notes..." value={resolveNote} onChange={(e) => setResolveNote(e.target.value)} rows={4} /></div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsResolveDialogOpen(false)}>Cancel</Button>
                    <Button className="bg-emerald-600 text-white" onClick={handleResolve} disabled={resolveMutation.isPending}>Confirm Resolution</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <DialogTrigger asChild><Button variant="destructive" size="icon"><Trash2 className="w-4 h-4" /></Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Delete Record</DialogTitle></DialogHeader>
                  <DialogFooter className="mt-4">
                    <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>Cancel</Button>
                    <Button variant="destructive" onClick={handleDelete} disabled={deleteMutation.isPending}>Delete Permanently</Button>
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
              <CardTitle className="flex items-center gap-2 text-lg"><Info className="w-5 h-5" />Item Information</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="prose max-w-none mb-8">
                <h3 className="text-base font-semibold uppercase tracking-wider text-muted-foreground mb-2">Description</h3>
                <p className="text-foreground whitespace-pre-wrap">{item.description}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1"><MapPin className="w-3 h-3" /> Location</h3>
                  <p className="font-medium">{item.branch}</p>
                  <p className="text-sm text-muted-foreground">{item.location}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1"><Calendar className="w-3 h-3" /> Incident Date</h3>
                  <p className="font-medium">{format(new Date(item.incidentDate), "MMMM d, yyyy")}</p>
                </div>
                {item.color && (<div><h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Color</h3><p className="font-medium">{item.color}</p></div>)}
                {item.brand && (<div><h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Brand</h3><p className="font-medium">{item.brand}</p></div>)}
                {item.serialNumber && isAdmin && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Serial Number (Admin Only)</h3>
                    <p className="font-mono bg-muted inline-block px-2 py-0.5 rounded text-sm">{item.serialNumber}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Submit Claim Section */}
          {showClaimForm && (
            <Card className="border-t-4 border-t-primary">
              <CardHeader className="bg-primary/5 pb-4">
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-primary" />
                  Is this yours? Submit a Claim
                </CardTitle>
                <CardDescription>Provide evidence to prove ownership of this item.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleSubmitClaim} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="claimDesc">Description of Ownership Proof *</Label>
                    <Textarea 
                      id="claimDesc"
                      placeholder="Describe unique marks, contents, purchase receipt details, or context only the owner would know..."
                      value={claimDescription}
                      onChange={e => setClaimDescription(e.target.value)}
                      className="min-h-[100px]"
                      required
                      minLength={20}
                    />
                    <p className="text-xs text-muted-foreground">Minimum 20 characters.</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="claimEvidence">Additional Evidence Text (Optional)</Label>
                    <Textarea 
                      id="claimEvidence"
                      placeholder="Serial numbers, witness names, specific passwords to unlock devices..."
                      value={claimEvidenceText}
                      onChange={e => setClaimEvidenceText(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="claimFile">Attach Evidence File (Optional)</Label>
                    <div className="flex items-center gap-4">
                      <Input 
                        id="claimFile"
                        type="file" 
                        accept="image/*,application/pdf"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="flex-1"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">Upload a photo of a receipt, the item, or ID. Max 5MB.</p>
                  </div>
                  <Button type="submit" className="w-full mt-4" disabled={isUploading || claimDescription.length < 20}>
                    {isUploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <UploadCloud className="w-4 h-4 mr-2" />}
                    {isUploading ? "Uploading & Submitting..." : "Submit Claim"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {/* User's Existing Claims */}
          {userClaims && userClaims.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <FileText className="w-5 h-5 text-muted-foreground" />
                Claims on this Item
              </h3>
              {userClaims.map(claim => (
                <Card key={claim.id} className="bg-muted/10 border-muted">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-semibold text-sm">Submitted on {format(new Date(claim.createdAt), "MMM d, yyyy")}</span>
                      <StatusBadge status={claim.status as any} />
                    </div>
                    <p className="text-sm text-foreground whitespace-pre-wrap">{claim.description}</p>
                    {claim.adminNote && (
                      <div className="mt-3 p-3 bg-white rounded border border-amber-100 text-sm">
                        <span className="font-semibold block mb-1">Admin Response:</span>
                        {claim.adminNote}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {isAdmin && item.status !== 'resolved' && (
            <div>
              <h2 className="text-xl font-bold tracking-tight mb-4 flex items-center gap-2"><Search className="w-5 h-5 text-primary" />Potential Matches</h2>
              {matchesLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4"><Skeleton className="h-48 w-full" /><Skeleton className="h-48 w-full" /></div>
              ) : matches && matches.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{matches.map(match => <ItemCard key={match.id} item={match} />)}</div>
              ) : (
                <div className="bg-white rounded-xl border border-dashed p-8 text-center"><p className="text-muted-foreground">No matches found.</p></div>
              )}
            </div>
          )}
        </div>

        {isAdmin && (
          <div className="space-y-6">
            <Card>
              <CardHeader className="border-b bg-muted/20">
                <CardTitle className="flex items-center gap-2 text-lg"><User className="w-5 h-5" />Reporter Details</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <div><h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Full Name</h3><p className="font-medium">{item.reporterName}</p></div>
                <div><h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Phone</h3><p className="font-medium">{item.reporterPhone}</p></div>
                {item.reporterEmail && (<div><h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Email</h3><p className="font-medium">{item.reporterEmail}</p></div>)}
              </CardContent>
              <CardFooter className="bg-muted/10 border-t p-4 flex flex-col gap-2 text-sm text-center text-muted-foreground">
                <p>For internal bank use only.</p>
              </CardFooter>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}