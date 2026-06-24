import { Zap } from "lucide-react";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-1 font-bold text-2xl text-primary ${className}`}>
      <Zap className="w-6 h-6 fill-current" />
      <span>
        Eco<span className="font-extrabold text-blue-900">Cash</span>
      </span>
    </div>
  );
}
