import { Item } from "@workspace/api-client-react/src/generated/api.schemas";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Calendar, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "./status-badge";
import { CategoryIcon } from "./category-icon";
import { format } from "date-fns";

interface ItemCardProps {
  item: Item;
}

export function ItemCard({ item }: ItemCardProps) {
  return (
    <Card className="flex flex-col h-full overflow-hidden hover:shadow-md transition-shadow">
      <CardHeader className="p-4 pb-2">
        <div className="flex justify-between items-start mb-2 gap-2">
          <Badge variant={item.type === "lost" ? "destructive" : "default"} className={item.type === "lost" ? "bg-red-100 text-red-800 hover:bg-red-200 border-none" : "bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border-none"}>
            {item.type.toUpperCase()}
          </Badge>
          <StatusBadge status={item.status} />
        </div>
        <h3 className="font-semibold text-lg line-clamp-1" title={item.title}>
          {item.title}
        </h3>
        <div className="flex items-center text-sm text-muted-foreground mt-1">
          <CategoryIcon name={item.categoryName} className="w-3.5 h-3.5 mr-1.5" />
          <span>{item.categoryName}</span>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-2 flex-1 flex flex-col gap-3">
        <p className="text-sm text-muted-foreground line-clamp-2">
          {item.description}
        </p>
        <div className="mt-auto space-y-1.5 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            <span className="truncate">{item.branch} - {item.location}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>{format(new Date(item.incidentDate), "MMM d, yyyy")}</span>
          </div>
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Link href={`/items/${item.id}`} className="w-full">
          <Button variant="outline" className="w-full group">
            View Details
            <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}
