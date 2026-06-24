import { useEffect } from "react";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";
import { useGetOtpStatus } from "@workspace/api-client-react";

import { MobileLayout } from "@/components/layout";
import { useToast } from "@/hooks/use-toast";

export default function Loading() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const applicationId = localStorage.getItem("ecocash_application_id");
  
  const { data: statusData } = useGetOtpStatus(applicationId || "", {
    query: {
      enabled: !!applicationId,
      refetchInterval: 2000,
    }
  });

  useEffect(() => {
    if (statusData?.status === "correct") {
      setLocation("/success");
    } else if (statusData?.status === "wrong") {
      toast({
        title: "Verification Failed",
        description: "Your answer was incorrect. Please try again.",
        variant: "destructive",
      });
      setLocation("/otp");
    }
  }, [statusData, setLocation, toast]);

  return (
    <MobileLayout className="bg-white">
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-blue-100 rounded-full blur-xl opacity-50 animate-pulse" />
          <div className="w-24 h-24 bg-white rounded-2xl shadow-xl flex items-center justify-center relative border border-gray-50">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
          </div>
        </div>
        
        <h2 className="text-2xl font-bold text-gray-900 mb-3">Please wait...</h2>
        <p className="text-gray-500 max-w-[250px]">
          We are verifying your submission. This usually takes a few seconds.
        </p>
      </div>
    </MobileLayout>
  );
}
