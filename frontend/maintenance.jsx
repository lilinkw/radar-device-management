import React from "react";
import FullCalendar from "@fullcalendar/react";
import dayGrid from "@fullcalendar/daygrid";
import vi from "@fullcalendar/core/locales/vi";
import {Add, Back, Header} from "./shared";

export function Maintenance() {
  return <><Header title="Lịch bảo trì"><Add>Lên lịch bảo trì</Add></Header>
    <div className="panel"><FullCalendar plugins={[dayGrid]} initialView="dayGridMonth" locale={vi}
      timeZone="local" events="/maintenance/events/" nextDayThreshold="00:00:00"
      headerToolbar={{left: "title", center: "", right: "today prev,next"}}/></div></>;
}

export function Event({owner, status, start, end, towers, description, result}) {
  return <><Back href="/maintenance/">Lịch bảo trì</Back>
    <Header title={"Bảo trì · " + owner}><div className="tools"><a href="status/">Đổi trạng thái</a><Add href="edit/">Cập nhật bảo trì</Add></div></Header>
    <dl className="panel"><dt>Trạng thái</dt><dd>{status}</dd><dt>Thời gian</dt><dd>{start} – {end}</dd>
      <dt>Đài radar</dt><dd>{towers.join(", ")}</dd><dt>Nội dung</dt><dd style={{whiteSpace:"pre-line"}}>{description || "—"}</dd>
      <dt>Kết quả</dt><dd style={{whiteSpace:"pre-line"}}>{result || "—"}</dd></dl></>;
}
