import { eachDayOfInterval, format, parse, startOfWeek } from 'date-fns';
 
export type StudyDays = {
  sun: boolean;
  mon: boolean;
  tue: boolean;
  wed: boolean;
  thu: boolean;
  fri: boolean;
  sat: boolean;
};
 
export type PlannerConfig = {
  startDateIso: string; // yyyy-MM-dd
  endDateIso: string;   // yyyy-MM-dd
  studyDays: StudyDays;
  unavailableDates: string[]; // yyyy-MM-dd
  subjects?: string[]; // ids of selected subjects
};
 
export type ScheduledDay = {
  iso: string; // yyyy-MM-dd
  dateLabel: string; // e.g., 27
  dayName: string; // e.g., Wednesday
  isStudyDay: boolean;
  isUnavailable: boolean;
};
 
export type ScheduledWeek = {
  weekKey: string; // yyyy-MM-dd (start of week)
  monthLabel: string; // e.g., August, 2025
  days: ScheduledDay[];
};
 
export function generateScheduleWeeks(config: PlannerConfig): ScheduledWeek[] {
  const start = parse(config.startDateIso, 'yyyy-MM-dd', new Date());
  const end = parse(config.endDateIso, 'yyyy-MM-dd', new Date());
 
  const allDays = eachDayOfInterval({ start, end });
 
  const isAllowedDow = (d: Date) => {
    const map: Record<number, boolean> = {
      0: config.studyDays.sun,
      1: config.studyDays.mon,
      2: config.studyDays.tue,
      3: config.studyDays.wed,
      4: config.studyDays.thu,
      5: config.studyDays.fri,
      6: config.studyDays.sat,
    };
    return map[d.getDay()] === true;
  };
 
  const isUnavailable = new Set(config.unavailableDates || []);
 
  const groups: Record<string, ScheduledWeek> = {};
 
  for (const d of allDays) {
    const weekStart = startOfWeek(d, { weekStartsOn: 0 });
    const weekKey = format(weekStart, 'yyyy-MM-dd');
    if (!groups[weekKey]) {
      groups[weekKey] = {
        weekKey,
        monthLabel: format(d, 'MMMM, yyyy'),
        days: [],
      };
    }
    const iso = format(d, 'yyyy-MM-dd');
    groups[weekKey].days.push({
      iso,
      dateLabel: format(d, 'd'),
      dayName: format(d, 'EEEE'),
      isStudyDay: isAllowedDow(d),
      isUnavailable: isUnavailable.has(iso),
    });
  }
 
  return Object.values(groups).sort((a, b) => (a.weekKey < b.weekKey ? -1 : 1));
}
 
export function savePlannerConfig(config: PlannerConfig) {
  localStorage.setItem('plannerConfig', JSON.stringify(config));
}
 
export function loadPlannerConfig(): PlannerConfig | null {
  const raw = localStorage.getItem('plannerConfig');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PlannerConfig;
  } catch {
    return null;
  }
}
 
 
 
 