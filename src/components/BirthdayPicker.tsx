"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/vendor/glisse";

const MONTHS = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
];
const WEEK = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function toIso(y: number, m: number, d: number) {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}

function parseIso(iso: string | null | undefined): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return dt;
}

type Props = {
  value: string;
  onChange: (iso: string) => void;
  onSave: () => void;
  onClear: () => void;
  busy?: boolean;
};

export default function BirthdayPicker({ value, onChange, onSave, onClear, busy }: Props) {
  const today = useMemo(() => {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate());
  }, []);
  const initial = parseIso(value) ?? today;
  const [viewY, setViewY] = useState(initial.getFullYear());
  const [viewM, setViewM] = useState(initial.getMonth());
  const selected = parseIso(value);

  const cells = useMemo(() => {
    const first = new Date(viewY, viewM, 1);
    // Monday-first: getDay() Sun=0 → 6, Mon=1 → 0
    const start = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(viewY, viewM + 1, 0).getDate();
    const prevDays = new Date(viewY, viewM, 0).getDate();
    const out: { d: number; m: number; y: number; inMonth: boolean }[] = [];
    for (let i = 0; i < start; i++) {
      const d = prevDays - start + 1 + i;
      const m = viewM === 0 ? 11 : viewM - 1;
      const y = viewM === 0 ? viewY - 1 : viewY;
      out.push({ d, m, y, inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) out.push({ d, m: viewM, y: viewY, inMonth: true });
    while (out.length % 7 !== 0 || out.length < 42) {
      const i = out.length - (start + daysInMonth);
      const d = i + 1;
      const m = viewM === 11 ? 0 : viewM + 1;
      const y = viewM === 11 ? viewY + 1 : viewY;
      out.push({ d, m, y, inMonth: false });
    }
    return out;
  }, [viewY, viewM]);

  const prevMonth = () => {
    if (viewM === 0) {
      setViewM(11);
      setViewY((y) => y - 1);
    } else setViewM((m) => m - 1);
  };
  const nextMonth = () => {
    if (viewM === 11) {
      setViewM(0);
      setViewY((y) => y + 1);
    } else setViewM((m) => m + 1);
  };

  const maxIso = toIso(today.getFullYear(), today.getMonth(), today.getDate());

  return (
    <div className="bday-picker">
      <div className="bday-head">
        <button type="button" className="bday-nav" onClick={prevMonth} aria-label="Предыдущий месяц">
          <ChevronLeft size={20} strokeWidth={1.5} />
        </button>
        <div className="bday-title">
          {MONTHS[viewM]} {viewY}
        </div>
        <button type="button" className="bday-nav" onClick={nextMonth} aria-label="Следующий месяц">
          <ChevronRight size={20} strokeWidth={1.5} />
        </button>
      </div>
      <div className="bday-week">
        {WEEK.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <div className="bday-grid">
        {cells.map((c, i) => {
          const iso = toIso(c.y, c.m, c.d);
          const isSel = selected && selected.getFullYear() === c.y && selected.getMonth() === c.m && selected.getDate() === c.d;
          const isToday = today.getFullYear() === c.y && today.getMonth() === c.m && today.getDate() === c.d;
          const disabled = iso > maxIso || c.y < 1900;
          return (
            <button
              key={i}
              type="button"
              className={`bday-day${c.inMonth ? "" : " muted"}${isSel ? " selected" : ""}${isToday ? " today" : ""}`}
              disabled={disabled}
              onClick={() => onChange(iso)}
            >
              {c.d}
            </button>
          );
        })}
      </div>
      <div className="bday-actions">
        <Button variant="filled" disabled={busy || !value} onClick={onSave} style={{ width: "100%" }}>
          Сохранить
        </Button>
        {value ? (
          <button type="button" className="bday-clear" disabled={busy} onClick={onClear}>
            Удалить дату
          </button>
        ) : null}
      </div>
    </div>
  );
}
