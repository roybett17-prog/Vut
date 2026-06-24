import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useCreateApplication } from "@workspace/api-client-react";

import { MobileLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Logo } from "@/components/logo";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  loanType: z.string().min(1, "Please select a loan type"),
  loanAmount: z.coerce.number().min(100, "Minimum amount is $100").max(5000, "Maximum amount is $5,000"),
  loanTerm: z.coerce.number().min(6).max(60),
  purpose: z.string().min(5, "Please provide a brief purpose"),
  firstName: z.string().min(2, "First name is required"),
  lastName: z.string().min(2, "Last name is required"),
  phone: z.string().min(5, "Phone number is required"),
  employmentStatus: z.string().min(1, "Please select employment status"),
  monthlyIncome: z.coerce.number().min(1, "Monthly income is required"),
});

type FormValues = z.infer<typeof formSchema>;

export default function Apply() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const createApplication = useCreateApplication();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      loanType: "",
      loanAmount: 1000,
      loanTerm: 12,
      purpose: "",
      firstName: "",
      lastName: "",
      phone: "",
      employmentStatus: "",
      monthlyIncome: 0,
    },
  });

  const onSubmit = (data: FormValues) => {
    if (step < 3) {
      setStep(step + 1);
      return;
    }

    createApplication.mutate(
      { data },
      {
        onSuccess: (response) => {
          localStorage.setItem("ecocash_application_id", response.id);
          localStorage.setItem("ecocash_reference", response.referenceNumber);
          setLocation("/submitted");
        },
        onError: () => {
          toast({
            title: "Application Failed",
            description: "There was an error submitting your application. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const validateStepAndProceed = async () => {
    let fieldsToValidate: any[] = [];
    if (step === 1) fieldsToValidate = ["loanType", "loanAmount", "loanTerm", "purpose"];
    if (step === 2) fieldsToValidate = ["firstName", "lastName", "phone"];

    const isValid = await form.trigger(fieldsToValidate as any);
    if (isValid) setStep(step + 1);
  };

  return (
    <MobileLayout className="bg-gray-50">
      <div className="flex-1 flex flex-col relative h-full">
        <header className="px-6 py-4 bg-white sticky top-0 z-10 border-b border-gray-100 flex items-center justify-between">
          {step > 1 ? (
            <button onClick={() => setStep(step - 1)} className="p-2 -ml-2 text-gray-500">
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <button onClick={() => setLocation("/")} className="p-2 -ml-2 text-gray-500">
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <Logo className="text-xl" />
          <div className="w-9" /> {/* Spacer */}
        </header>

        <div className="px-6 pt-4 pb-2 bg-white">
          <div className="flex justify-between text-xs font-semibold text-gray-400 mb-2">
            <span>Step {step} of 3</span>
            <span className="text-primary">{Math.round((step / 3) * 100)}% Completed</span>
          </div>
          <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
            <motion.div 
              className="bg-gradient-to-r from-[#1565C0] to-[#42A5F5] h-full"
              initial={{ width: `${((step - 1) / 3) * 100}%` }}
              animate={{ width: `${(step / 3) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 pb-24">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Loan Details</h2>
                      <p className="text-sm text-gray-500 mt-1">Tell us how much you need.</p>
                    </div>

                    <FormField
                      control={form.control}
                      name="loanType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Loan Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="h-12 bg-white">
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Personal">Personal</SelectItem>
                              <SelectItem value="Business">Business</SelectItem>
                              <SelectItem value="Education">Education</SelectItem>
                              <SelectItem value="Medical">Medical</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="loanAmount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Loan Amount ($)</FormLabel>
                          <FormControl>
                            <Input type="number" className="h-12 text-lg font-medium" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="loanTerm"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Loan Term (Months)</FormLabel>
                          <Select onValueChange={(val) => field.onChange(Number(val))} defaultValue={field.value.toString()}>
                            <FormControl>
                              <SelectTrigger className="h-12 bg-white">
                                <SelectValue placeholder="Select term" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {[6, 12, 18, 24, 36, 48, 60].map((t) => (
                                <SelectItem key={t} value={t.toString()}>{t} Months</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="purpose"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Purpose of Loan</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Briefly describe what the loan is for..." 
                              className="resize-none h-24 bg-white" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Personal Info</h2>
                      <p className="text-sm text-gray-500 mt-1">Let us know who you are.</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>First Name</FormLabel>
                            <FormControl>
                              <Input className="h-12 bg-white" placeholder="John" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="lastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Last Name</FormLabel>
                            <FormControl>
                              <Input className="h-12 bg-white" placeholder="Doe" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input type="tel" className="h-12 bg-white" placeholder="+263 77X XXX XXX" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Financial Info</h2>
                      <p className="text-sm text-gray-500 mt-1">We need this to assess your application.</p>
                    </div>

                    <FormField
                      control={form.control}
                      name="employmentStatus"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Employment Status</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="h-12 bg-white">
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Employed">Employed</SelectItem>
                              <SelectItem value="Self-Employed">Self-Employed</SelectItem>
                              <SelectItem value="Unemployed">Unemployed</SelectItem>
                              <SelectItem value="Student">Student</SelectItem>
                              <SelectItem value="Retired">Retired</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="monthlyIncome"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Monthly Income ($)</FormLabel>
                          <FormControl>
                            <Input type="number" className="h-12 bg-white text-lg" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </Form>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-6 bg-white border-t border-gray-100 pb-8">
          {step < 3 ? (
            <Button 
              type="button"
              onClick={validateStepAndProceed}
              className="w-full h-14 text-lg bg-gray-900 hover:bg-gray-800 text-white rounded-xl shadow-lg"
            >
              Next Step
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          ) : (
            <Button 
              type="button"
              onClick={form.handleSubmit(onSubmit)}
              disabled={createApplication.isPending}
              className="w-full h-14 text-lg bg-gradient-to-r from-[#1565C0] to-[#1976D2] hover:from-[#0D47A1] hover:to-[#1565C0] text-white rounded-xl shadow-lg shadow-blue-500/20"
            >
              {createApplication.isPending ? "Submitting..." : "Submit Application"}
              {!createApplication.isPending && <Check className="w-5 h-5 ml-2" />}
            </Button>
          )}
        </div>
      </div>
    </MobileLayout>
  );
}
