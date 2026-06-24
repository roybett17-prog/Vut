import { useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Zap, Clock, ShieldCheck, Percent } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { MobileLayout } from "@/components/layout";
import { Logo } from "@/components/logo";
import { Card, CardContent } from "@/components/ui/card";

export default function Home() {
  const [amount, setAmount] = useState(1000);
  const [term, setTerm] = useState(12);

  const monthlyRepayment = (amount * 1.15) / term;

  return (
    <MobileLayout>
      <div className="flex-1 overflow-y-auto pb-8">
        <header className="px-6 py-4 flex justify-between items-center bg-white sticky top-0 z-10">
          <Logo />
        </header>

        <section className="px-6 py-8 bg-gradient-to-br from-[#1565C0] via-[#1976D2] to-[#42A5F5] text-white">
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-bold mb-2"
          >
            Get Your Loan Approved Fast
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-blue-100 text-sm"
          >
            Quick approval • Competitive rates • Flexible terms
          </motion.p>
        </section>

        <section className="px-6 -mt-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="shadow-lg border-0">
              <CardContent className="p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">Loan Calculator</h2>
                
                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium text-gray-600">Loan Amount</span>
                      <span className="text-lg font-bold text-primary">${amount.toLocaleString()}</span>
                    </div>
                    <Slider
                      value={[amount]}
                      min={100}
                      max={5000}
                      step={100}
                      onValueChange={([val]) => setAmount(val)}
                      className="[&_[role=slider]]:h-5 [&_[role=slider]]:w-5"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium text-gray-600">Loan Term</span>
                      <span className="text-lg font-bold text-primary">{term} Months</span>
                    </div>
                    <Slider
                      value={[term]}
                      min={6}
                      max={60}
                      step={6}
                      onValueChange={([val]) => setTerm(val)}
                      className="[&_[role=slider]]:h-5 [&_[role=slider]]:w-5"
                    />
                  </div>

                  <div className="pt-4 border-t border-gray-100">
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-sm text-gray-500">Estimated Repayment</span>
                      <div className="text-right">
                        <span className="text-2xl font-bold text-gray-900">${monthlyRepayment.toFixed(2)}</span>
                        <span className="text-xs text-gray-500 block">/month</span>
                      </div>
                    </div>
                    
                    <Link href="/apply" className="block w-full">
                      <Button className="w-full bg-gradient-to-r from-[#1565C0] to-[#1976D2] hover:from-[#0D47A1] hover:to-[#1565C0] text-white h-12 text-lg rounded-xl shadow-md transition-all">
                        Apply Now
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </section>

        <section className="px-6 py-8 mt-4 space-y-4">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Why choose EcoCash?</h3>
          
          <div className="flex items-start gap-4 p-4 rounded-2xl bg-blue-50/50">
            <div className="bg-white p-2 rounded-xl shadow-sm">
              <Clock className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">Fast Approval</h4>
              <p className="text-sm text-gray-500">Get decisions in minutes, not days.</p>
            </div>
          </div>

          <div className="flex items-start gap-4 p-4 rounded-2xl bg-blue-50/50">
            <div className="bg-white p-2 rounded-xl shadow-sm">
              <Percent className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">Low Interest Rates</h4>
              <p className="text-sm text-gray-500">Competitive rates that work for you.</p>
            </div>
          </div>

          <div className="flex items-start gap-4 p-4 rounded-2xl bg-blue-50/50">
            <div className="bg-white p-2 rounded-xl shadow-sm">
              <ShieldCheck className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">Secure Processing</h4>
              <p className="text-sm text-gray-500">Bank-grade security for your data.</p>
            </div>
          </div>
        </section>
      </div>
    </MobileLayout>
  );
}
