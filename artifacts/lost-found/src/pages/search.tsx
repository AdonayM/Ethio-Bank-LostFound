import { Layout } from "@/components/layout";
import { useListItems, useListCategories } from "@workspace/api-client-react";
import { ItemCard } from "@/components/item-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { Search, Filter, RefreshCcw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SearchPage() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState<string>("all");
  const [categoryId, setCategoryId] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [location, setLocation] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  
  const [activeFilters, setActiveFilters] = useState({});

  const { data: categories } = useListCategories({ query: { queryKey: ["categories"] } });
  
  const { data: items, isLoading, refetch, isFetching } = useListItems(
    activeFilters, 
    { query: { queryKey: ["items", activeFilters], enabled: Object.keys(activeFilters).length > 0 } }
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveFilters({
      ...(search ? { search } : {}),
      ...(type !== "all" ? { type } : {}),
      ...(categoryId !== "all" ? { categoryId: Number(categoryId) } : {}),
      ...(status !== "all" ? { status } : {}),
      ...(location ? { location } : {}),
      ...(dateFrom ? { dateFrom } : {}),
      ...(dateTo ? { dateTo } : {}),
    });
  };

  const handleClear = () => {
    setSearch("");
    setType("all");
    setCategoryId("all");
    setStatus("all");
    setLocation("");
    setDateFrom("");
    setDateTo("");
    setActiveFilters({});
  };

  return (
    <Layout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Advanced Search</h1>
          <p className="text-muted-foreground">Detailed querying across the entire Lost & Found database.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <Card className="lg:col-span-1 h-fit">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="w-5 h-5" />
                Search Filters
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSearch} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="search">Keyword Search</Label>
                  <Input
                    id="search"
                    placeholder="Reference, name, brand..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Item Type</Label>
                  <Select value={type} onValueChange={setType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Any Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Any Type</SelectItem>
                      <SelectItem value="lost">Lost</SelectItem>
                      <SelectItem value="found">Found</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={categoryId} onValueChange={setCategoryId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Any Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Any Category</SelectItem>
                      {categories?.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder="Any Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Any Status</SelectItem>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="matched">Matched</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Branch / Location</Label>
                  <Input
                    id="location"
                    placeholder="e.g. Bole Branch"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Date Range</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="text-xs"
                    />
                    <Input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="text-xs"
                    />
                  </div>
                </div>

                <div className="pt-4 flex flex-col gap-2">
                  <Button type="submit" className="w-full gap-2" disabled={isFetching}>
                    {isFetching ? <RefreshCcw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    Search
                  </Button>
                  <Button type="button" variant="outline" className="w-full" onClick={handleClear}>
                    Clear Filters
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="lg:col-span-3">
            {Object.keys(activeFilters).length === 0 ? (
              <div className="text-center py-24 bg-white rounded-xl border border-dashed flex flex-col items-center justify-center h-full">
                <Search className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
                <h3 className="text-xl font-semibold mb-2">Ready to Search</h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  Enter your search criteria on the left to find specific items in the database.
                </p>
              </div>
            ) : isLoading || isFetching ? (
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
            ) : items && items.length > 0 ? (
              <div>
                <p className="text-sm text-muted-foreground mb-4">Found {items.length} results</p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {items.map((item) => (
                    <ItemCard key={item.id} item={item} />
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-24 bg-white rounded-xl border border-dashed flex flex-col items-center justify-center">
                <Filter className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
                <h3 className="text-xl font-semibold mb-2">No results</h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  We couldn't find any items matching your detailed search criteria.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
