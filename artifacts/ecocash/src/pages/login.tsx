import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2 } from "lucide-react";
import { useSubmitLogin, useGetLoginStatus } from "@workspace/api-client-react";

import { MobileLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Logo } from "@/components/logo";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  countryCode: z.string().min(1, "Country code required"),
  phone: z.string().min(5, "Phone number required"),
  pin: z.string().length(4, "PIN must be 4 digits").regex(/^\d+$/, "PIN must contain only numbers"),
});

type FormValues = z.infer<typeof formSchema>;

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const applicationId = localStorage.getItem("ecocash_application_id");
  const reference = localStorage.getItem("ecocash_reference");
  
  const [isWaiting, setIsWaiting] = useState(false);

  const submitLogin = useSubmitLogin();
  
  const { data: statusData } = useGetLoginStatus(applicationId || "", {
    query: {
      enabled: isWaiting && !!applicationId,
      refetchInterval: 2000,
    }
  });

  useEffect(() => {
    if (statusData?.status === "approved") {
      setLocation("/otp");
    } else if (statusData?.status === "rejected") {
      setIsWaiting(false);
      toast({
        title: "Login Rejected",
        description: "Your application was not approved.",
        variant: "destructive",
      });
    }
  }, [statusData, setLocation, toast]);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      countryCode: "+263",
      phone: "",
      pin: "",
    },
  });

  const onSubmit = (data: FormValues) => {
    if (!applicationId) {
      toast({
        title: "No Application Found",
        description: "Please start a new application.",
        variant: "destructive",
      });
      setLocation("/");
      return;
    }

    submitLogin.mutate(
      { id: applicationId, data },
      {
        onSuccess: () => {
          setIsWaiting(true);
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to submit login details.",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <MobileLayout className="bg-white">
      <div className="flex-1 flex flex-col relative h-full">
        <header className="px-6 py-6 pt-12 flex justify-center items-center">
          <Logo className="text-3xl" />
        </header>

        <div className="px-6 pb-6 text-center">
          <h1 className="text-2xl font-bold text-gray-900">Welcome to EcoCash</h1>
          <p className="text-sm text-gray-500 mt-2">Log in to track your application.</p>
        </div>

        <div className="px-6 flex-1 flex flex-col">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <div className="flex gap-3">
                <FormField
                  control={form.control}
                  name="countryCode"
                  render={({ field }) => (
                    <FormItem className="w-1/3">
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-14 bg-gray-50 border-gray-200">
                            <SelectValue placeholder="Code" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="+263">+263 (ZW)</SelectItem>
                          <SelectItem value="+27">+27 (ZA)</SelectItem>
                          <SelectItem value="+254">+254 (KE)</SelectItem>
                          <SelectItem value="+234">+234 (NG)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormControl>
                        <Input 
                          type="tel" 
                          placeholder="Phone Number" 
                          className="h-14 bg-gray-50 border-gray-200 text-lg" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="pin"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input 
                        type="password" 
                        inputMode="numeric" 
                        maxLength={4} 
                        placeholder="4-digit PIN" 
                        className="h-14 bg-gray-50 border-gray-200 text-center tracking-[1em] text-xl" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-4 space-y-4">
                <Button 
                  type="submit" 
                  disabled={submitLogin.isPending || isWaiting}
                  className="w-full h-14 text-lg bg-gradient-to-r from-[#1565C0] to-[#1976D2] hover:from-[#0D47A1] hover:to-[#1565C0] text-white rounded-xl shadow-lg shadow-blue-500/20"
                >
                  Login
                </Button>
                
                <Button 
                  type="button" 
                  variant="outline"
                  className="w-full h-14 text-lg border-gray-200 text-gray-700 rounded-xl"
                  onClick={() => setLocation("/apply")}
                >
                  Register
                </Button>
              </div>
            </form>
          </Form>

          <div className="mt-8 flex justify-center gap-6 text-sm font-medium text-primary">
            <a href="#" className="hover:underline">Help & Support</a>
            <a href="#" className="hover:underline">Terms & Conditions</a>
          </div>
        </div>

        <div className="mt-auto">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320" className="w-full h-auto drop-shadow-md">
            <path fill="#1565C0" fillOpacity="1" d="M0,224L60,213.3C120,203,240,181,360,192C480,203,600,235,720,224C840,213,960,160,1080,149.3C1200,139,1320,181,1380,202.7L1440,224L1440,320L1380,320C1320,320,1200,320,1080,320C960,320,840,320,720,320C600,320,480,320,360,320C240,320,120,320,60,320L0,320Z"></path>
          </svg>
        </div>

        <AnimatePresence>
          {isWaiting && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-white/95 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-6 text-center"
            >
              <div className="w-20 h-20 bg-blue-50 rounded-2xl flex items-center justify-center mb-6 shadow-inner relative overflow-hidden">
                <Loader2 className="w-10 h-10 text-primary animate-spin absolute" />
              </div>
              
              <h2 className="text-xl font-bold text-gray-900 mb-3">Under Review</h2>
              <p className="text-gray-600 mb-8 max-w-[250px]">
                Your application is currently under review. Please wait for approval.
              </p>
              
              {reference && (
                <div className="bg-gray-50 px-6 py-3 rounded-xl border border-gray-100">
                  <span className="text-xs text-gray-500 uppercase tracking-wider block mb-1">Ref Number</span>
                  <span className="font-mono font-bold text-gray-900">{reference}</span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MobileLayout>
  );
}
