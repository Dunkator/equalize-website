// Stable public surface; other exports are implementation details.
export { VERSION } from './result.mjs';
export { getCatalogue, getSupplementarySuggestions, getPreset, createCleaningTemplate, createChoreStarterTasks } from './catalogue.mjs';
export { createIdentityState, allocateIdentity, validateTasks, validateMembers, groupTasks } from './tasks.mjs';
export { createChecklist, applyChecklistPreset, setChecklistCompletion, resetChecklistCompletion, regroupChecklist, updateChecklist, getChecklistPrintModel } from './checklist.mjs';
export { parseDate, isLeapYear, daysInMonth, addDays, weekday, startOfWeek, datesInMonth } from './calendar.mjs';
export { generateCleaningSchedule } from './cleaning.mjs';
export { generateChoreChart } from './chores.mjs';
export { calculateWorkload } from './workload.mjs';
