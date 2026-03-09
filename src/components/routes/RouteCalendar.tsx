"use client";

import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import type { CalendarCounts } from "@/src/hooks/useRouteBuilder";
import { Skeleton } from "@/src/components/ui/skeleton";

interface RouteCalendarProps {
  calendarCounts: CalendarCounts;
  selectedDate: Date | null;
  month: Date;
  loading: boolean;
  onDateSelect: (date: Date) => void;
  onMonthChange: (month: Date) => void;
}

export function RouteCalendar({
  calendarCounts,
  selectedDate,
  month,
  loading,
  onDateSelect,
  onMonthChange,
}: RouteCalendarProps) {
  if (loading) {
    return (
      <div className="space-y-2 p-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const highlightedDates = Object.keys(calendarCounts).map(
    (d) => new Date(d + "T00:00:00")
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div className="route-calendar">
      <DayPicker
        mode="single"
        selected={selectedDate ?? undefined}
        onSelect={(date) => {
          if (date) onDateSelect(date);
        }}
        month={month}
        onMonthChange={onMonthChange}
        modifiers={{
          hasJobs: highlightedDates,
        }}
        modifiersClassNames={{
          hasJobs: "has-jobs",
        }}
        disabled={{ before: today }}
        components={{
          DayButton: ({ day, modifiers, ...buttonProps }) => {
            const dateStr = day.date.toISOString().slice(0, 10);
            const count = calendarCounts[dateStr];
            const isSelected = modifiers.selected;
            const isToday = modifiers.today;
            const isDisabled = modifiers.disabled;
            const hasJobs = count != null && count > 0;

            return (
              <button
                {...buttonProps}
                className={`
                  rc-day-btn
                  ${isSelected ? "rc-day-selected" : ""}
                  ${isToday && !isSelected ? "rc-day-today" : ""}
                  ${hasJobs && !isSelected ? "rc-day-has-jobs" : ""}
                  ${isDisabled ? "rc-day-disabled" : ""}
                `}
              >
                <span className="rc-day-number">{day.date.getDate()}</span>
                {hasJobs && (
                  <span className="rc-day-badge">
                    {count}
                  </span>
                )}
              </button>
            );
          },
        }}
      />

      <style>{`
        .route-calendar .rdp-root {
          --rdp-accent-color: #f97316;
          --rdp-accent-background-color: transparent;
          --rdp-day-height: 36px;
          --rdp-day-width: 36px;
          font-size: 0.875rem;
        }
        .route-calendar .rdp-day {
          position: relative;
          padding: 2px;
        }
        .route-calendar .rdp-selected .rc-day-btn {
          background: transparent;
        }

        .rc-day-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 34px;
          height: 34px;
          border-radius: 9999px;
          border: none;
          background: transparent;
          cursor: pointer;
          position: relative;
          transition: background-color 0.15s, color 0.15s;
          font-size: 0.8125rem;
          color: #1f2937;
        }
        .rc-day-btn:hover:not(.rc-day-disabled) {
          background: #fed7aa;
        }
        .rc-day-btn:focus-visible {
          outline: 2px solid #f97316;
          outline-offset: 1px;
        }

        .rc-day-selected {
          background: #f97316 !important;
          color: white !important;
          font-weight: 600;
        }
        .rc-day-selected .rc-day-number {
          color: white;
        }

        .rc-day-today {
          font-weight: 700;
          color: #f97316;
        }

        .rc-day-has-jobs {
          background: #fff7ed;
          font-weight: 600;
        }

        .rc-day-disabled {
          opacity: 0.3;
          cursor: default;
          pointer-events: none;
        }

        .rc-day-number {
          position: relative;
          z-index: 1;
        }

        .rc-day-badge {
          position: absolute;
          top: -2px;
          right: -2px;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 15px;
          height: 15px;
          padding: 0 3px;
          border-radius: 9999px;
          background: #f97316;
          color: white;
          font-size: 9px;
          font-weight: 700;
          line-height: 1;
          z-index: 2;
        }
        .rc-day-selected .rc-day-badge {
          background: white;
          color: #f97316;
        }

        .route-calendar .rdp-month_caption {
          font-weight: 600;
          font-size: 0.9375rem;
        }
        .route-calendar .rdp-button_next,
        .route-calendar .rdp-button_previous {
          color: #f97316;
        }
        .route-calendar .rdp-weekday {
          font-size: 0.75rem;
          font-weight: 500;
          color: #9ca3af;
        }
      `}</style>
    </div>
  );
}
