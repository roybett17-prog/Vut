import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { MobileLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";

export default function Rejected() {
  const [, setLocation] = useLocation();

  return (
    <MobileLayout className="bg-white">
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
          className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mb-8"
        >
          <svg className="w-12 h-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </motion.div>

        <motion.h1 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-2xl font-bold text-gray-900 mb-4"
        >
          Application Not Approved
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-gray-500 mb-10"
        >
          Unfortunately, your application was not approved at this time.
        </motion.p>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="w-full mt-auto mb-8 space-y-4"
        >
          <Button 
            onClick={() => setLocation("/apply")}
            className="w-full bg-gradient-to-r from-[#1565C0] to-[#1976D2] h-12 rounded-xl text-lg"
          >
            Apply Again
          </Button>
          <Button 
            onClick={() => setLocation("/")}
            variant="ghost"
            className="w-full h-12 rounded-xl text-lg text-gray-500"
          >
            Cancel
          </Button>
        </motion.div>
      </div>
    </MobileLayout>
  );
}
