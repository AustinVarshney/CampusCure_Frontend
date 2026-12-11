import type { StaffDirectoryEntry } from '@/api/staff';

export const filterStaffDirectory = (
  staff: StaffDirectoryEntry[],
  query: string,
  category?: string,
): StaffDirectoryEntry[] => {
  const normalizedQuery = query.trim().toLowerCase();

  return staff.filter(
    (person) =>
      (!category || person.handlesCategories.includes(category)) &&
      (!normalizedQuery ||
        person.name.toLowerCase().includes(normalizedQuery) ||
        (person.staffRole ?? '').toLowerCase().includes(normalizedQuery) ||
        person.department.toLowerCase().includes(normalizedQuery)),
  );
};
