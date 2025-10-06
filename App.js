import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}
function pad(n) {
  return n < 10 ? `0${n}` : `${n}`;
}
function ymd(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function sameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default function Mycalender() {
  const today = useMemo(() => new Date(), []);
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(today));
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);

  useEffect(() => {
    fetch("/events.json")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load events.json");
        return res.json();
      })
      .then((data) => {
        setEvents(data || []);
      })
      .catch((err) => {
        console.error(err);
        setEvents([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const monthStart = startOfMonth(currentMonth);
  const startDayIndex = monthStart.getDay();

  const calendarDays = useMemo(() => {
    const days = [];
    const firstToShow = new Date(monthStart);
    firstToShow.setDate(firstToShow.getDate() - startDayIndex);
    for (let i = 0; i < 42; i++) {
      const d = new Date(firstToShow);
      d.setDate(firstToShow.getDate() + i);
      days.push(d);
    }
    return days;
  }, [currentMonth]);

  const eventsByDate = useMemo(() => {
    const map = {};
    for (const ev of events) {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    // sort by time if present
    for (const k of Object.keys(map)) {
      map[k].sort((a,b) => (a.time||"").localeCompare(b.time||""));
    }
    return map;
  }, [events]);

  const goPrev = () =>
    setCurrentMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1));
  const goNext = () =>
    setCurrentMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1));

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>📅 Mycalender</h1>
      </header>

      <div className="controls">
        <button onClick={goPrev} className="nav-btn">◀ Prev</button>
        <div className="month-label">
          {currentMonth.toLocaleString("default", { month: "long" })}{" "}
          {currentMonth.getFullYear()}
        </div>
        <button onClick={goNext} className="nav-btn">Next ▶</button>
      </div>

      <div className="weekdays">
        {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d => (
          <div key={d} className="weekday">{d}</div>
        ))}
      </div>

      <div className="grid">
        {calendarDays.map(day => {
          const key = ymd(day);
          const dayEvents = eventsByDate[key] || [];
          const isToday = sameDay(day, today);
          const inMonth = day.getMonth() === currentMonth.getMonth() && day.getFullYear() === currentMonth.getFullYear();

          return (
            <div
              key={key}
              className={"cell " + (inMonth ? "" : "muted") + (isToday ? " today" : "")}
            >
              <div className="date-num">{day.getDate()}</div>
              <div className="events">
                {dayEvents.slice(0,3).map(ev => (
                  <button
                    key={ev.id}
                    className="event-item"
                    style={{ background: ev.color || "#90caf9" }}
                    onClick={() => setSelectedEvent(ev)}
                    title={`${ev.title} ${ev.time ? `@ ${ev.time}` : ""}`}
                  >
                    <span className="ev-time">{ev.time || ""}</span>
                    <span className="ev-title">{ev.title}</span>
                  </button>
                ))}
                {dayEvents.length > 3 && <div className="more">+{dayEvents.length - 3} more</div>}
              </div>
            </div>
          );
        })}
      </div>

      {loading && <div className="loading">Loading events...</div>}

      {selectedEvent && (
        <div className="modal-backdrop" onClick={() => setSelectedEvent(null)}>
          <div className="modal" onClick={(e)=>e.stopPropagation()}>
            <h3>{selectedEvent.title}</h3>
            <p><strong>Date:</strong> {selectedEvent.date}</p>
            {selectedEvent.time && <p><strong>Time:</strong> {selectedEvent.time}</p>}
            {selectedEvent.durationMinutes !== undefined && <p><strong>Duration:</strong> {selectedEvent.durationMinutes} minutes</p>}
            <div className="modal-actions">
              <button onClick={() => setSelectedEvent(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
