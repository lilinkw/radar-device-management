import {useRef, useState} from "react";
import {useNavigate} from "react-router";
import FullCalendar from "@fullcalendar/react";
import dayGrid from "@fullcalendar/daygrid";
import vi from "@fullcalendar/core/locales/vi";
import {Button} from "./components/ui/button";
import {Add, Header} from "./shared";

export function Maintenance() {
  const navigate = useNavigate();
  const ref = useRef<FullCalendar>(null);
  const [failed, setFailed] = useState(false);
  return <><Header title="Lịch bảo trì"><Add>Tạo lịch bảo trì</Add></Header>
    {failed && <div role="alert" className="errorlist page-actions">
      <span>Không tải được lịch bảo trì.</span>
      <Button type="button" variant="outline" onClick={() => ref.current?.getApi().refetchEvents()}>Tải lại lịch</Button>
    </div>}
    <div className="panel calendar-panel">
      <FullCalendar ref={ref} plugins={[dayGrid]} initialView="dayGridMonth" locale={vi}
        timeZone="local" events="/api/maintenance/events/" nextDayThreshold="00:00:00"
        eventSourceFailure={() => setFailed(true)} eventSourceSuccess={() => { setFailed(false); }}
        eventClick={({event, jsEvent}) => {
          if (jsEvent.metaKey || jsEvent.ctrlKey || jsEvent.shiftKey || jsEvent.altKey) return;
          jsEvent.preventDefault();
          if (event.url) void navigate(event.url);
        }}
        eventContent={({event, timeText}) => <span className="calendar-event" data-state={event.extendedProps.statusKey}>
          {timeText && <span className="tabular-nums">{timeText} · </span>}
          {event.extendedProps.statusLabel} · {event.title}
        </span>}
        eventTimeFormat={{hour: "2-digit", minute: "2-digit", hour12: false}}
        headerToolbar={{left: "title", center: "", right: "today prev,next"}}/>
    </div>
  </>;
}
