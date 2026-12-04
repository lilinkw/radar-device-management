import {Link} from "react-router";
import type {PageProps} from "./api";
import {Button} from "./components/ui/button";
import {Add, Back, FormLink, Header} from "./shared";

export function Event({owner, status, statusKey, start, end, towers, description, result}: PageProps["event"]) {
  return <><Back href="/maintenance/">Lịch bảo trì</Back>
    <Header title={"Bảo trì · " + owner}><div className="page-actions">
      <Link to="status/">Đổi trạng thái</Link>
      {statusKey !== "CANCELLED" && <FormLink to="status/?mode=cancel">Hủy lịch</FormLink>}
      {statusKey !== "DONE" && <Button asChild variant="outline"><Link to="edit/?mode=complete">Hoàn thành</Link></Button>}
      <Add href="edit/">Chỉnh sửa lịch</Add>
    </div></Header>
    <dl className="panel event-detail">
      <dt>Trạng thái</dt><dd><span className="event-status" data-state={statusKey}>{status}</span></dd>
      <dt>Thời gian</dt><dd>{start} – {end}</dd>
      <dt>Đài radar</dt><dd>{towers.join(", ")}</dd>
      <dt>Nội dung</dt><dd className="whitespace-pre-wrap">{description || "—"}</dd>
      <dt>Kết quả</dt><dd className="whitespace-pre-wrap">{result || "—"}</dd>
    </dl></>;
}
