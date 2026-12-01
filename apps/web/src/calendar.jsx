import React from "react";
import {useNavigate} from "react-router";
import FullCalendar from "@fullcalendar/react";
import dayGrid from "@fullcalendar/daygrid";
import vi from "@fullcalendar/core/locales/vi";
import {Add, Header} from "./shared";

export function Maintenance() {
  const navigate = useNavigate();
  return <><Header title="Lịch bảo trì"><Add>Lên lịch bảo trì</Add></Header>
    <div className="panel"><FullCalendar plugins={[dayGrid]} initialView="dayGridMonth" locale={vi}
      timeZone="local" events="/api/maintenance/events/"
      eventClick={({event, jsEvent}) => {
        if (jsEvent.metaKey || jsEvent.ctrlKey || jsEvent.shiftKey || jsEvent.altKey) return;
        jsEvent.preventDefault();
        navigate(event.url);
      }} nextDayThreshold="00:00:00"
      headerToolbar={{left: "title", center: "", right: "today prev,next"}}/></div></>;
}
