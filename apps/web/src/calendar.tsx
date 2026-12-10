import {useRef, useState} from "react";
import {useNavigate} from "react-router";
import FullCalendar from "@fullcalendar/react";
import dayGrid from "@fullcalendar/daygrid";
import vi from "@fullcalendar/core/locales/vi";
import {CalendarDays, ChevronLeft, ChevronRight} from "lucide-react";
import {Button} from "./components/ui/button";
import {Add, Header} from "./shared";
import {maintenanceStates} from "./maintenance";

const weekdays = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
let visibleMonth: Date | undefined;

export function Maintenance() {
  const navigate = useNavigate();
  const ref = useRef<FullCalendar>(null);
  const initialDate = useRef(visibleMonth);
  const [month, setMonth] = useState(initialDate.current ?? new Date());
  const [failed, setFailed] = useState(false);
  return <><Header icon={CalendarDays} title="Lịch bảo trì" description="Theo dõi lịch theo tháng và mở lịch để xem chi tiết những đài liên quan.">
    <Add href="/maintenance/new/?from=/maintenance/">Tạo lịch bảo trì</Add>
  </Header>
    {failed && <div role="alert" className="errorlist calendar-error page-actions">
      <span>Không tải được lịch bảo trì.</span>
      <Button type="button" variant="outline" onClick={() => ref.current?.getApi().refetchEvents()}>Tải lại lịch</Button>
    </div>}
    <div className="calendar-panel">
    <div className="calendar-toolbar">
      <div className="page-actions">
        <Button type="button" variant="outline" className="w-11 px-0" aria-label="Tháng trước" onClick={() => ref.current?.getApi().prev()}>
          <ChevronLeft size={16} aria-hidden="true"/>
        </Button>
        <Button type="button" variant="outline" className="w-11 px-0" aria-label="Tháng sau" onClick={() => ref.current?.getApi().next()}>
          <ChevronRight size={16} aria-hidden="true"/>
        </Button>
        <Button type="button" variant="outline" onClick={() => ref.current?.getApi().today()}>Hôm nay</Button>
        <h2 className="calendar-month" aria-live="polite">Tháng {month.getMonth() + 1} năm {month.getFullYear()}</h2>
      </div>
      <ul className="calendar-legend" aria-label="Trạng thái lịch">
        {Object.entries(maintenanceStates).map(([key, {label, Icon}]) =>
          <li className="event-status" key={key} data-state={key}><Icon size={13} aria-hidden="true"/>{label}</li>)}
      </ul>
    </div>
    <div className="calendar-scroll">
      <FullCalendar ref={ref} plugins={[dayGrid]} initialView="dayGridMonth" locale={vi} initialDate={initialDate.current}
        timeZone="local" events="/api/maintenance/events/" nextDayThreshold="00:00:00" headerToolbar={false}
        fixedWeekCount={false} height="auto" eventDisplay="block" dayHeaderContent={({date}) => weekdays[date.getDay()]}
        datesSet={({view}) => {
          visibleMonth = view.currentStart;
          setMonth(visibleMonth);
        }}
        eventSourceFailure={() => setFailed(true)} eventSourceSuccess={() => { setFailed(false); }}
        eventClick={({event, jsEvent}) => {
          if (jsEvent.metaKey || jsEvent.ctrlKey || jsEvent.shiftKey || jsEvent.altKey) return;
          jsEvent.preventDefault();
          if (event.url) void navigate(event.url + "?from=/maintenance/");
        }}
        eventDidMount={({el, event, timeText}) => {
          el.dataset.formTrigger = event.url;
          const label = [event.extendedProps.statusLabel, timeText, event.title].filter(Boolean).join(" · ");
          el.setAttribute("aria-label", label);
          el.title = label;
        }}
        eventContent={({event, timeText}) => <span className="calendar-event" data-state={event.extendedProps.statusKey}>
          <span className="calendar-event-meta">{[timeText, event.extendedProps.statusLabel].filter(Boolean).join(" · ")}</span>
          <span className="calendar-event-title">{event.title}</span>
        </span>}
        eventTimeFormat={{hour: "2-digit", minute: "2-digit", hour12: false}}/>
    </div></div>
  </>;
}
