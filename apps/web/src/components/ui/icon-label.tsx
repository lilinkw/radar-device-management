import type {LucideIcon} from "lucide-react";
import type {ReactNode} from "react";

export function IconLabel({icon: Icon, heading = false, children}: {
  icon: LucideIcon; heading?: boolean; children: ReactNode;
}) {
  return <span className={heading ? "icon-label icon-heading" : "icon-label"}>
    <span className="label-icon" aria-hidden="true"><Icon size={heading ? 20 : 16}/></span>
    <span>{children}</span>
  </span>;
}
