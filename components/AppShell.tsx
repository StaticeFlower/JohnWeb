import type { ReactNode } from "react";
import { MobileBottomNav } from "./MobileBottomNav";
import { TopNav } from "./TopNav";

interface AppShellProps {
  children: ReactNode;
  hideTopNavOnMobile?: boolean;
  mainClassName?: string;
}

export function AppShell({
  children,
  hideTopNavOnMobile = false,
  mainClassName = "",
}: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <div className={hideTopNavOnMobile ? "hidden md:block" : "block"}>
        <TopNav />
      </div>
      <main className={`flex-1 pb-[62px] md:pb-0 ${mainClassName}`}>
        {children}
      </main>
      <MobileBottomNav />
    </div>
  );
}
