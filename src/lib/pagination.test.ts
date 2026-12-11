import { describe, expect, it } from 'vitest';
import { getPageItems } from './pagination';

describe('getPageItems', () => {
  const items = Array.from({ length: 25 }, (_, index) => index + 1);

  it('returns the requested page with the default page size', () => {
    expect(getPageItems(items, 2)).toEqual({
      items: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
      currentPage: 2,
      total: 25,
    });
  });

  it('clamps pages to the available range', () => {
    expect(getPageItems(items, 99).items).toEqual([21, 22, 23, 24, 25]);
  });
});
