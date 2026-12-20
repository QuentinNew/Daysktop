import { YearGroup } from '../ui/organisms/entries-month-selector/entries-month-selector';

/** Groups a newest-first list of entry dates by year then month, skipping months and years without entries. */
export function groupEntryMonths(dates: Date[]): YearGroup[] {
  const groups: YearGroup[] = [];
  dates.forEach((date, index) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    let group = groups.find((candidate) => candidate.year === year);
    if (!group) {
      group = { year, months: [] };
      groups.push(group);
    }
    if (!group.months.some((candidate) => candidate.month === month)) {
      group.months.push({ month, firstIndex: index });
    }
  });
  return groups;
}
