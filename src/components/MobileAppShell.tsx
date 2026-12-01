import type { HTMLAttributes } from "react";

export default function MobileAppShell({ children, className = "" }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`mobile-app-shell ${className}`}>{children}</div>;
}
