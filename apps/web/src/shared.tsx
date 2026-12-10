import {createContext, useContext, type ComponentProps, type ReactNode} from "react";
import {ArrowLeft, CircleAlert, CircleCheck, CircleMinus, Plus, SquareDashed, type LucideIcon} from "lucide-react";
import {Link, useLocation, useResolvedPath} from "react-router";
import type {Status as StatusData} from "./api";
import {IconLabel} from "./components/ui/icon-label";
import {Button} from "./components/ui/button";

export const PageMessages = createContext<string[]>([]);

export function Notices() {
  const messages = useContext(PageMessages);
  return messages.map((message, i) => <div key={i} role="status" className="notice">
    <CircleCheck size={18} aria-hidden="true"/><p>{message}</p>
  </div>);
}

export function Header({title, icon, tone, description, children}: {
  title: string; icon: LucideIcon; tone?: "blue" | "plum"; description?: string; children?: ReactNode;
}) {
  return <><header className="page-header"><div><h1 tabIndex={-1}><IconLabel icon={icon} tone={tone} heading>{title}</IconLabel></h1>
    {description && <p>{description}</p>}</div>{children}</header><Notices/></>;
}

export function FormLink({to, children, variant = "outline"}: {
  to: string; children: ReactNode; variant?: ComponentProps<typeof Button>["variant"] | "link";
}) {
  const {pathname, search} = useLocation();
  const target = useResolvedPath(to);
  const path = target.pathname;
  const query = new URLSearchParams(target.search);
  if (!query.has("from")) query.set("from", pathname + search);
  const link = <Link data-form-trigger={path} to={{pathname: path, search: query.toString()}}>{children}</Link>;
  return variant === "link" ? link : <Button asChild variant={variant}>{link}</Button>;
}

export function Add({href = "new/", children}: {href?: string; children: ReactNode}) {
  return <FormLink to={href} variant="default"><Plus size={16} aria-hidden="true"/>{children}</FormLink>;
}

export function Back({href, children}: {href: string; children: ReactNode}) {
  return <Link className="back" to={href}><ArrowLeft size={16} aria-hidden="true"/>{children}</Link>;
}

const statusIcons = {WORKING: CircleCheck, BROKEN: CircleAlert, OTHER: CircleMinus};

export function ColorSwatch({color}: {color: string}) {
  return /^#[0-9a-f]{6}$/i.test(color)
    ? <span className="color-swatch" style={{backgroundColor: color}} aria-hidden="true"/>
    : null;
}

export function Status({status}: {status: StatusData}) {
  const Icon = statusIcons[status.classification];
  return <span className="status-pill" data-tone={status.classification.toLowerCase()}>
    <Icon size={13} aria-hidden="true"/>{status.name}<ColorSwatch color={status.color}/>
  </span>;
}

export function EmptySlot() {
  return <span className="status-pill" data-tone="other"><SquareDashed size={13} aria-hidden="true"/>Trống</span>;
}

export function MetricCards({metrics}: {
  metrics: readonly (readonly [label: string, count: number, tone: string, icon: LucideIcon])[];
}) {
  return <div className="cards">{metrics.map(([label, count, tone, Icon]) =>
    <article key={label} data-tone={tone}>
      <div className="metric-label"><span className="metric-icon"><Icon size={17} aria-hidden="true"/></span>{label}</div>
      <strong>{count}</strong>
    </article>)}</div>;
}

export function DataPanel({title, icon, children}: {title: string; icon?: LucideIcon; children: ReactNode}) {
  return <section className="data-panel" aria-label={title}>
    <h2 className="panel-title">{icon ? <IconLabel icon={icon} heading>{title}</IconLabel> : title}</h2>
    {children}
  </section>;
}

export function Table<Row extends {id: number}>({headers, widths, rows, empty, rowTone, children}: {
  headers: string[]; widths?: number[]; rows: Row[]; empty: ReactNode; rowTone?: (row: Row) => string | undefined;
  children: (row: Row) => ReactNode;
}) {
  return <div className="table-frame"><table>
    {widths && <colgroup>{widths.map((width, index) => <col key={index} style={{width: width + "%"}}/>)}</colgroup>}
    <thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead>
    <tbody>{rows.length ? rows.map(row => <tr key={row.id} data-tone={rowTone?.(row)}>{children(row)}</tr>) :
      <tr><td colSpan={headers.length} className="empty-cell">{empty}</td></tr>}</tbody>
  </table></div>;
}
