import { describe, expect, it } from 'vitest';
import type { StaffDirectoryEntry } from '@/api/staff';
import { filterStaffDirectory } from './staffDirectoryFilters';

const staff: StaffDirectoryEntry[] = [
  {
    id: '1',
    name: 'Asha Rao',
    department: 'Facilities',
    staffRole: 'Electrician',
    isTeaching: false,
    handlesCategories: ['LIGHT', 'FAN'],
    subjects: [],
    email: 'asha@example.test',
    phoneNumber: null,
  },
  {
    id: '2',
    name: 'Dev Shah',
    department: 'IT',
    staffRole: 'Network technician',
    isTeaching: false,
    handlesCategories: ['NETWORK'],
    subjects: [],
    email: 'dev@example.test',
    phoneNumber: null,
  },
];

describe('filterStaffDirectory', () => {
  it('filters by handled category and combines it with text search', () => {
    expect(filterStaffDirectory(staff, '', 'LIGHT').map((person) => person.id)).toEqual(['1']);
    expect(filterStaffDirectory(staff, 'asha', 'LIGHT').map((person) => person.id)).toEqual(['1']);
    expect(filterStaffDirectory(staff, 'asha', 'NETWORK')).toEqual([]);
  });
});
