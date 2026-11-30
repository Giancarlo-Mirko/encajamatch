import type { ReactNode } from "react";
import { Logo } from "@/components/logo";

export default function LayoutAuth({ children }: { children: ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center px-4 py-10">
      <Logo className="mb-8" />
      <div className="w-full max-w-md">{children}</div>
    </main>
  );
}
