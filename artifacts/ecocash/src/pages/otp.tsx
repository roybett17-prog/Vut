import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { useSubmitOtp } from "@workspace/api-client-react";

import { MobileLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Logo } from "@/components/logo";
import { useToast } from "@/hooks/use-toast";

export default function Otp() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const applicationId = localStorage.getItem("ecocash_application_id");
  
  const [countdown, setCountdown] = useState(80);
  const [otpValue, setOtpValue] = useState("");
  
  const submitOtp = useSubmitOtp();

  useEffect(() => {
    if (countdown > 0) {
      const timer = setInterval(() => setCountdown((c) => c - 1), 1000);
      return () => clearInterval(timer);
    }
  }, [countdown]);

  const handleComplete = (value: string) => {
    if (!applicationId) return;
    
    submitOtp.mutate(
      { id: applicationId, data: { otp: value } },
      {
        onSuccess: () => {
          setLocation("/loading");
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to submit OTP",
            variant: "destructive",
          });
        }
      }
    );
  };

  return (
    <MobileLayout className="bg-[#0D0D0D]">
      <div className="flex-1 flex flex-col relative h-full bg-[#0D0D0D] text-white">
        <header className="px-6 py-6 flex items-center justify-between z-10">
          <button onClick={() => setLocation("/login")} className="p-2 -ml-2 text-gray-400 hover:text-white">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="text-lg font-medium text-gray-200">Verification</h1>
          <div className="w-10" />
        </header>

        <div className="flex-1 flex flex-col items-center px-6 pt-8 pb-12 text-center z-10">
          <Logo className="mb-10 text-white [&_svg]:text-blue-400 [&_span_span]:text-blue-400" />
          
          <h2 className="text-2xl font-bold mb-3">Enter OTP Code</h2>
          <p className="text-gray-400 text-sm mb-10 max-w-[250px]">
            Enter the 6-digit verification code sent to your phone.
          </p>

          <InputOTP 
            maxLength={6} 
            value={otpValue}
            onChange={setOtpValue}
            onComplete={handleComplete}
            disabled={submitOtp.isPending}
            className="gap-2"
          >
            <InputOTPGroup className="gap-2 sm:gap-3">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot 
                  key={i} 
                  index={i} 
                  className="w-12 h-14 sm:w-14 sm:h-16 text-xl sm:text-2xl font-bold bg-white/5 border-white/10 rounded-xl text-white" 
                />
              ))}
            </InputOTPGroup>
          </InputOTP>

          <div className="mt-12 flex flex-col items-center space-y-4">
            <p className="text-sm text-gray-400 font-medium tracking-wide">
              {Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, "0")}
            </p>
            <Button
              variant="ghost"
              disabled={countdown > 0 || submitOtp.isPending}
              onClick={() => setCountdown(80)}
              className="text-blue-400 hover:text-blue-300 hover:bg-white/5"
            >
              Resend OTP
            </Button>
          </div>

          <div className="mt-auto pt-10 flex flex-col items-center space-y-2">
            <Button variant="link" className="text-gray-400 hover:text-white">Help & Support</Button>
            <span className="text-xs text-gray-600">EcoCash v2.4.1</span>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-40 pointer-events-none opacity-50">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320" className="w-full h-full object-cover object-bottom">
            <path fill="#1565C0" fillOpacity="1" d="M0,224L60,213.3C120,203,240,181,360,192C480,203,600,235,720,224C840,213,960,160,1080,149.3C1200,139,1320,181,1380,202.7L1440,224L1440,320L1380,320C1320,320,1200,320,1080,320C960,320,840,320,720,320C600,320,480,320,360,320C240,320,120,320,60,320L0,320Z"></path>
          </svg>
        </div>
      </div>
    </MobileLayout>
  );
}
