import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import { AuthProvider } from "@/contexts/auth-context";

import Home from "@/pages/home";
import Report from "@/pages/report";
import Browse from "@/pages/browse";
import Search from "@/pages/search";
import Admin from "@/pages/admin";
import ItemDetail from "@/pages/item-detail";
import NotFound from "@/pages/not-found";
import Login from "@/pages/login";
import Register from "@/pages/register";
import MyClaims from "@/pages/my-claims";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/my-claims" component={MyClaims} />
      <Route path="/report" component={Report} />
      <Route path="/browse" component={Browse} />
      <Route path="/search" component={Search} />
      <Route path="/admin" component={Admin} />
      <Route path="/items/:id" component={ItemDetail} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;