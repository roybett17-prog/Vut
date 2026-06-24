import { ReactNode } from "react";

export function MobileLayout({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`min-h-[100dvh] w-full flex justify-center bg-gray-100 ${className}`}>
      <div className="w-full max-w-sm bg-white shadow-xl relative overflow-hidden flex flex-col">
        {children}
      </div>
    </div>
  );
}
