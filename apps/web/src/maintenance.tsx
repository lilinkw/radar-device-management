import {CalendarDays} from "lucide-react";
import {Link, useLocation, useNavigate} from "react-router";
import type {MaintenanceState, PageProps} from "./api";
import {IconLabel} from "./components/ui/icon-label";
import {Button} from "./components/ui/button";
import {OperationDialog} from "./components/ui/dialog";
import {FormLink, Notices} from "./shared";

export const maintenanceStates: Record<MaintenanceState, string> = {
  SCHEDULED: "Đã lên lịch", IN_PROGRESS: "Đang thực hiện", DONE: "Hoàn thành", CANCELLED: "Đã hủy",
};

export function Event({owner, status, statusKey, start, end, towers, description, result, from}: PageProps["event"] & {from?: string}) {
  const navigate = useNavigate();
  const {pathname} = useLocation();
  const close = () => void navigate("/maintenance/", {replace: true, state: {restore: pathname}});
  const origin = from ? "&from=/maintenance/" : "";
  const canComplete = statusKey !== "DONE" && statusKey !== "CANCELLED";
  const body = <div className="event-card-body">
    {from && <Notices/>}
    <span className="event-status" data-state={statusKey}>{status}</span>
    <dl className="event-detail">
      <div><dt>Đài radar</dt><dd>{towers.join(", ")}</dd></div>
      <div><dt>Người phụ trách</dt><dd>{owner}</dd></div>
      <div><dt>Thời gian</dt><dd>{start} – {end}</dd></div>
      <div><dt>Mô tả</dt><dd className="whitespace-pre-wrap">{description || "Chưa có mô tả"}</dd></div>
      <div><dt>Kết quả</dt><dd className="whitespace-pre-wrap">{result || "Chưa có kết quả"}</dd></div>
    </dl>
    <div className="page-actions">
      <FormLink to={from ? "edit/?from=/maintenance/" : "edit/"}>Chỉnh sửa / đổi lịch</FormLink>
      {statusKey !== "CANCELLED" && <FormLink to={`status/?mode=cancel${origin}`} variant="destructive">Hủy lịch</FormLink>}
    </div>
    <div className="editor-footer">
      {from ? <Button variant="outline" onClick={close}>Đóng</Button>
        : <Button variant="outline" asChild><Link to="/maintenance/">Đóng</Link></Button>}
      {canComplete && <FormLink to={`edit/?mode=complete${origin}`} variant="default">Hoàn thành</FormLink>}
    </div>
  </div>;

  return from ? <OperationDialog icon={CalendarDays} destructive={false} title="Chi tiết lịch bảo trì" description=""
    width="detail" close={close} saving={false}>{body}</OperationDialog>
    : <section className="panel detail-panel"><h1 tabIndex={-1}><IconLabel icon={CalendarDays} heading>Chi tiết lịch bảo trì</IconLabel></h1><Notices/>{body}</section>;
}
