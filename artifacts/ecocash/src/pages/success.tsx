import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { MobileLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";

export default function Success() {
  const [, setLocation] = useLocation();
  const reference = localStorage.getItem("ecocash_reference") || "ECO-XXXXX";

  return (
    <MobileLayout className="bg-white">
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
          className="w-32 h-32 bg-green-50 rounded-full flex items-center justify-center mb-8 relative"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="absolute inset-0 rounded-full border-4 border-green-200"
          />
          <svg className="w-16 h-16 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </motion.div>

        <motion.h1 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-3xl font-bold text-gray-900 mb-4"
        >
          Verification Successful
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="space-y-4 mb-10"
        >
          <p className="text-gray-900 font-medium">
            Congratulations! Your submission has been approved.
          </p>
          <p className="text-gray-500">
            Your loan application has been successfully verified and approved.
          </p>
          
          <div className="mt-6 p-4 bg-gray-50 rounded-xl border border-gray-100">
            <p className="text-sm text-gray-500 mb-1">Reference Number</p>
            <p className="font-mono font-bold text-lg text-primary">{reference}</p>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="w-full mt-auto mb-8"
        >
          <Button 
            onClick={() => setLocation("/")}
            variant="outline"
            className="w-full h-12 rounded-xl text-lg border-gray-200 text-gray-700"
          >
            Back to Home
          </Button>
        </motion.div>
      </div>
    </MobileLayout>
  );
}
