import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Home from "@/pages/home";
import Apply from "@/pages/apply";
import Submitted from "@/pages/submitted";
import Login from "@/pages/login";
import Otp from "@/pages/otp";
import Loading from "@/pages/loading";
import Success from "@/pages/success";
import Rejected from "@/pages/rejected";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/apply" component={Apply} />
      <Route path="/submitted" component={Submitted} />
      <Route path="/login" component={Login} />
      <Route path="/otp" component={Otp} />
      <Route path="/loading" component={Loading} />
      <Route path="/success" component={Success} />
      <Route path="/rejected" component={Rejected} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
