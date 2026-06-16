import { Badge } from "@/components/ui/badge";
import { ItemStatus } from "@workspace/api-client-react/src/generated/api.schemas";

interface StatusBadgeProps {
  status: ItemStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  switch (status) {
    case "open":
      return <Badge variant="secondary" className="bg-blue-100 text-blue-800 hover:bg-blue-200 border-blue-200">Open</Badge>;
    case "matched":
      return <Badge variant="secondary" className="bg-amber-100 text-amber-800 hover:bg-amber-200 border-amber-200">Matched</Badge>;
    case "resolved":
      return <Badge variant="secondary" className="bg-green-100 text-green-800 hover:bg-green-200 border-green-200">Resolved</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}
