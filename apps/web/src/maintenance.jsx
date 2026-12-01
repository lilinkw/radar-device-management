import React from "react";
import {Link} from "react-router";
import {Add, Back, Header} from "./shared";

export function Event({owner, status, start, end, towers, description, result}) {
  return <><Back href="/maintenance/">Lịch bảo trì</Back>
    <Header title={"Bảo trì · " + owner}><div className="tools"><Link to="status/">Đổi trạng thái</Link><Add href="edit/">Cập nhật bảo trì</Add></div></Header>
    <dl className="panel"><dt>Trạng thái</dt><dd>{status}</dd><dt>Thời gian</dt><dd>{start} – {end}</dd>
      <dt>Đài radar</dt><dd>{towers.join(", ")}</dd><dt>Nội dung</dt><dd style={{whiteSpace:"pre-line"}}>{description || "—"}</dd>
      <dt>Kết quả</dt><dd style={{whiteSpace:"pre-line"}}>{result || "—"}</dd></dl></>;
}
