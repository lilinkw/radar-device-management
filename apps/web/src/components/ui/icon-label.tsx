import type {LucideIcon} from "lucide-react";
import type {ReactNode} from "react";

export function IconLabel({icon: Icon, heading = false, tone, children}: {
  icon: LucideIcon; heading?: boolean; tone?: "blue" | "plum" | "red" | "amber"; children: ReactNode;
}) {
  return <span className={heading ? "icon-label icon-heading" : "icon-label"} data-tone={tone}>
    <span className="label-icon" aria-hidden="true"><Icon size={heading ? 20 : 16}/></span>
    <span>{children}</span>
  </span>;
}
