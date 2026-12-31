/**
 * Staff directory (CC-27).
 *
 * Open to every authenticated role, deliberately: the point is that a student
 * with a flooded bathroom can find the plumber rather than filing a complaint
 * and waiting to see where it is routed.
 *
 * All approved, active faculty and staff appear automatically. A manual
 * opt-in is no longer required. Home addresses are never returned or rendered.
 */
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Empty, Input, Segmented, Select, Tag, message } from 'antd';
import {
  MailOutlined,
  PhoneOutlined,
  SearchOutlined,
  TeamOutlined,
  WhatsAppOutlined,
} from '@ant-design/icons';
import PageTransition from '@/components/animated/PageTransition';
import { PageHeader, PageShell } from '@/components/app/PageShell';
import PaginationControls from '@/components/app/PaginationControls';
import { Skeleton } from '@/components/ui/skeleton';
import { getStaffDirectory, type StaffDirectoryEntry } from '@/api/staff';
import { COMPLAINT_CATEGORIES } from '@/lib/complaintCategories';
import { filterStaffDirectory } from '@/lib/staffDirectoryFilters';
import { useClientPagination } from '@/hooks/useClientPagination';
import { useLabels } from '@/i18n';

type TeachingFilter = 'all' | 'teaching' | 'support';

const toWhatsAppNumber = (phoneNumber: string) => {
  const digits = phoneNumber.replace(/\D/g, '');
  if (!digits) return null;
  return digits.length === 10 ? `91${digits}` : digits;
};

const StaffDirectory = () => {
  const { t } = useTranslation();
  const labels = useLabels();
  const [staff, setStaff] = useState<StaffDirectoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | undefined>();
  const [teaching, setTeaching] = useState<TeachingFilter>('all');

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const rows = await getStaffDirectory({
          ...(teaching === 'all' ? {} : { teaching: teaching === 'teaching' }),
        });
        // Guards against an earlier, slower request landing after a later one
        // and repainting the list with stale filters.
        if (!cancelled) setStaff(rows);
      } catch {
        if (!cancelled) message.error(t('directory.loadError'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [teaching]);

  // Name search is local: the list is one institution's opted-in staff, so it
  // is small, and filtering here keeps typing instant instead of one request
  // per keystroke.
  const visible = useMemo(
    () => filterStaffDirectory(staff, query, category),
    [staff, query, category],
  );
  const pagination = useClientPagination(
    visible,
    `${teaching}:${category ?? ''}:${query}`,
  );

  return (
    <PageTransition>
      <PageShell>
        <PageHeader
          title={t('directory.title')}
          description={t('directory.description')}
          icon={<TeamOutlined />}
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            prefix={<SearchOutlined />}
            allowClear
            placeholder={t('directory.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="cc-search sm:max-w-xs"
          />

          <Select
            allowClear
            placeholder={t('directory.handlesPlaceholder')}
            className="sm:w-56"
            value={category}
            onChange={setCategory}
            options={COMPLAINT_CATEGORIES.map((c) => ({
              label: labels.category(c),
              value: c,
            }))}
          />

          <Segmented
            value={teaching}
            onChange={(v) => setTeaching(v as TeachingFilter)}
            options={[
              { label: t('directory.everyone'), value: 'all' },
              { label: t('directory.teaching'), value: 'teaching' },
              { label: t('directory.support'), value: 'support' },
            ]}
          />
        </div>

        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <Empty
            description={
              staff.length === 0
                ? t('directory.emptyNone')
                : t('directory.emptyMatch')
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pagination.items.map((person) => (
              <div
                key={person.id}
                className="rounded-xl border border-border bg-card p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">
                      {person.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {person.staffRole ?? (person.isTeaching ? t('directory.teachingStaff') : t('directory.supportStaff'))}
                      {' · '}
                      {person.department}
                    </p>
                  </div>
                  <Tag color={person.isTeaching ? 'blue' : 'green'}>
                    {person.isTeaching ? t('directory.teaching') : t('directory.support')}
                  </Tag>
                </div>

                {person.handlesCategories.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {person.handlesCategories.map((c) => (
                      <Tag key={c} className="text-[11px]">
                        {labels.category(c)}
                      </Tag>
                    ))}
                  </div>
                )}

                <div className="space-y-0.5 text-xs">
                  <a
                    href={`mailto:${person.email}`}
                    className="flex min-w-0 items-center gap-1.5 text-primary hover:underline"
                  >
                    <MailOutlined className="shrink-0" />
                    <span className="truncate">{person.email}</span>
                  </a>
                  {/* Absent rather than blank when unset: the API returns null
                      for the "Not Set" placeholder registration writes. */}
                  {person.phoneNumber && (
                    <>
                      <a
                        href={`tel:${person.phoneNumber}`}
                        className="flex items-center gap-1.5 text-muted-foreground hover:underline"
                      >
                        <PhoneOutlined className="shrink-0" />
                        <span>{person.phoneNumber}</span>
                      </a>
                      {toWhatsAppNumber(person.phoneNumber) && (
                        <a
                          href={`https://wa.me/${toWhatsAppNumber(person.phoneNumber)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-green-500/40 bg-green-500/10 px-3 py-1.5 text-xs font-semibold text-green-600 hover:bg-green-500/20 dark:text-green-400"
                        >
                          <WhatsAppOutlined className="text-sm" />
                          {t('directory.chatWhatsApp')}
                        </a>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {!loading && (
          <PaginationControls
            currentPage={pagination.currentPage}
            total={pagination.total}
            onChange={pagination.setPage}
          />
        )}
      </PageShell>
    </PageTransition>
  );
};

export default StaffDirectory;
