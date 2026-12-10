import {CalendarDays, CircleCheck, CircleX, Clock, type LucideIcon} from "lucide-react";
import {Link, useLocation, useNavigate} from "react-router";
import type {MaintenanceState, PageProps} from "./api";
import {IconLabel} from "./components/ui/icon-label";
import {Button} from "./components/ui/button";
import {OperationDialog} from "./components/ui/dialog";
import {FormLink, Notices} from "./shared";

export const maintenanceStates: Record<MaintenanceState, {label: string; Icon: LucideIcon}> = {
  SCHEDULED: {label: "Đã lên lịch", Icon: CalendarDays},
  IN_PROGRESS: {label: "Đang thực hiện", Icon: Clock},
  DONE: {label: "Hoàn thành", Icon: CircleCheck},
  CANCELLED: {label: "Đã hủy", Icon: CircleX},
};

export function Event({owner, status, statusKey, start, end, towers, description, result, from}: PageProps["event"] & {from?: string}) {
  const navigate = useNavigate();
  const {pathname} = useLocation();
  const close = () => void navigate("/maintenance/", {replace: true, state: {restore: pathname}});
  const origin = from ? "&from=/maintenance/" : "";
  const canComplete = statusKey !== "DONE" && statusKey !== "CANCELLED";
  const {Icon} = maintenanceStates[statusKey];
  const body = <div className="event-card-body">
    <div className="event-card-scroll">
    {from && <Notices/>}
    <span className="event-status" data-state={statusKey}>
      <Icon size={13} aria-hidden="true"/>{status}
    </span>
    <dl className="event-detail">
      <div><dt>Đài radar</dt><dd>{towers.join(", ")}</dd></div>
      <div><dt>Người phụ trách</dt><dd>{owner}</dd></div>
      <div><dt>Thời gian</dt><dd>{start} – {end}</dd></div>
      <div><dt>Mô tả</dt><dd className="whitespace-pre-wrap">{description || "Chưa có mô tả"}</dd></div>
      <div><dt>Kết quả</dt><dd className="whitespace-pre-wrap">{result || "Chưa có kết quả"}</dd></div>
    </dl>
    </div>
    <div className="editor-footer">
      {from ? <Button variant="outline" onClick={close}>Đóng</Button>
        : <Button variant="outline" asChild><Link to="/maintenance/">Đóng</Link></Button>}
      <FormLink to={from ? "edit/?from=/maintenance/" : "edit/"}>Chỉnh sửa / đổi lịch</FormLink>
      {statusKey !== "CANCELLED" && <FormLink to={`status/?mode=cancel${origin}`} variant="danger">Hủy lịch</FormLink>}
      {canComplete && <FormLink to={`edit/?mode=complete${origin}`} variant="default">Hoàn thành</FormLink>}
    </div>
  </div>;

  return from ? <OperationDialog icon={CalendarDays} destructive={false} title="Chi tiết lịch bảo trì" description=""
    width="detail" close={close} saving={false}>{body}</OperationDialog>
    : <section className="panel detail-panel"><h1 tabIndex={-1}><IconLabel icon={CalendarDays} heading>Chi tiết lịch bảo trì</IconLabel></h1><Notices/>{body}</section>;
}
