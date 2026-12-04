import {createContext, useContext, type ComponentProps, type ReactNode} from "react";
import {ArrowLeft, type LucideIcon} from "lucide-react";
import {Link, useLocation, useResolvedPath} from "react-router";
import type {Status as StatusData} from "./api";
import {IconLabel} from "./components/ui/icon-label";
import {Button} from "./components/ui/button";

export const PageMessages = createContext<string[]>([]);

export function Notices() {
  const messages = useContext(PageMessages);
  return messages.map((message, i) => <p key={i} role="status" className="notice">{message}</p>);
}

export function Header({title, icon, description, children}: {title: string; icon: LucideIcon; description?: string; children?: ReactNode}) {
  return <><header className="page-header"><div><h1 tabIndex={-1}><IconLabel icon={icon} heading>{title}</IconLabel></h1>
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
  return <FormLink to={href} variant="default"><span aria-hidden="true">+</span>{children}</FormLink>;
}

export function Back({href, children}: {href: string; children: ReactNode}) {
  return <Link className="back" to={href}><ArrowLeft size={16} aria-hidden="true"/>{children}</Link>;
}

export function Status({status}: {status: StatusData}) {
  return <span className={"status-pill " + status.classification.toLowerCase()}>
    {status.name}
  </span>;
}

export function Table<Row extends {id: number}>({headers, widths, rows, empty, children}: {
  headers: string[]; widths?: number[]; rows: Row[]; empty: string; children: (row: Row) => ReactNode;
}) {
  return <div className="table-frame"><table>
    {widths && <colgroup>{widths.map((width, index) => <col key={index} style={{width: width + "%"}}/>)}</colgroup>}
    <thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead>
    <tbody>{rows.length ? rows.map(row => <tr key={row.id}>{children(row)}</tr>) :
      <tr><td colSpan={headers.length} className="empty-cell">{empty}</td></tr>}</tbody>
  </table></div>;
}
