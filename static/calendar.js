new FullCalendar.Calendar(document.querySelector('#calendar'), {
  initialView: 'dayGridMonth', locale: 'vi', timeZone: 'local',
  events: '/maintenance/events/', editable: false, nextDayThreshold: '00:00:00',
  headerToolbar: {left: 'title', center: '', right: 'today prev,next'}
}).render();
