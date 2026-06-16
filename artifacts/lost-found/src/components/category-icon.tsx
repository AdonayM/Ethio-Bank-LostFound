import { 
  CreditCard, 
  Smartphone, 
  Briefcase, 
  Wallet, 
  Glasses, 
  FileText, 
  Key, 
  Laptop, 
  Umbrella, 
  HelpCircle 
} from "lucide-react";

interface CategoryIconProps {
  name: string;
  className?: string;
}

export function CategoryIcon({ name, className = "w-4 h-4" }: CategoryIconProps) {
  const n = name.toLowerCase();
  
  if (n.includes("card") || n.includes("atm")) return <CreditCard className={className} />;
  if (n.includes("phone") || n.includes("mobile")) return <Smartphone className={className} />;
  if (n.includes("bag") || n.includes("briefcase")) return <Briefcase className={className} />;
  if (n.includes("wallet") || n.includes("purse")) return <Wallet className={className} />;
  if (n.includes("glass")) return <Glasses className={className} />;
  if (n.includes("document") || n.includes("file") || n.includes("id")) return <FileText className={className} />;
  if (n.includes("key")) return <Key className={className} />;
  if (n.includes("laptop") || n.includes("computer")) return <Laptop className={className} />;
  if (n.includes("umbrella")) return <Umbrella className={className} />;
  
  return <HelpCircle className={className} />;
}
