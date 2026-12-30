import { resetUserTwoFactor } from '@/api/twoFactor';
import { useAuth } from '@/context/AuthContext';
import { getAllUsers, toggleUserActiveStatus, updateUserApprovalStatus } from '@/api/admin';
import PageTransition from '@/components/animated/PageTransition';
import { PageHeader, PageShell } from "@/components/app/PageShell";
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { User } from '@/types';
import {
    CloseOutlined,
    SearchOutlined,
    TeamOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { Modal, Switch, message } from 'antd';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import PaginationControls from '@/components/app/PaginationControls';
import { useClientPagination } from '@/hooks/useClientPagination';

const ROLE_STYLES: Record<string, { bg: string; text: string }> = {
  STUDENT: { bg: 'bg-cyan-100 dark:bg-cyan-900/40',   text: 'text-primary dark:text-primary' },
  FACULTY: { bg: 'bg-green-100 dark:bg-green-900/40', text: 'text-green-700 dark:text-green-300' },
  STAFF: { bg: 'bg-amber-100 dark:bg-amber-900/40', text: 'text-amber-700 dark:text-amber-300' },
  ADMIN:   { bg: 'bg-violet-100 dark:bg-violet-900/40', text: 'text-violet-700 dark:text-violet-300' },
};
const APPROVAL_STYLES: Record<string, { bg: string; text: string }> = {
  APPROVED: { bg: 'bg-green-100 dark:bg-green-900/40', text: 'text-green-700 dark:text-green-300' },
  PENDING:  { bg: 'bg-orange-100 dark:bg-orange-900/40', text: 'text-orange-700 dark:text-orange-300' },
  REJECTED: { bg: 'bg-red-100 dark:bg-red-900/40',   text: 'text-red-700 dark:text-red-300' },
};

const isSuperAdminUser = (user: User) => user.role === 'SUPER_ADMIN';

const AdminUsers = () => {
  const { t } = useTranslation();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string | null>(null);
  const [panelUser, setPanelUser] = useState<User | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [newApprovalStatus, setNewApprovalStatus] = useState<string>('');
  const [updating, setUpdating] = useState(false);

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      const data = await getAllUsers();
      setUsers(data);
    } catch (e: unknown) {
      console.error("Error fetching users:", e);
      message.error(e instanceof Error ? e.message : t('adminUsers.fetchError'));
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    void fetchUsers();
  }, []);

  const handleToggleActive = async (userId: string, currentStatus: boolean) => {
    try {
      await toggleUserActiveStatus(userId, !currentStatus);
      message.success(!currentStatus ? t('adminUsers.activated') : t('adminUsers.deactivated'));
      // Refresh user list
      await fetchUsers();
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : t('adminUsers.statusError'));
    }
  };

  const handleResetTwoFactor = (target: User) => {
    Modal.confirm({
      title: t('adminUsers.reset2faTitle', { name: target.name || target.userID }),
      content: t('adminUsers.reset2faContent'),
      okText: t('adminUsers.reset2faOk'),
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await resetUserTwoFactor(target.id);
          message.success(t('adminUsers.reset2faSuccess'));
        } catch (e: unknown) {
          message.error(e instanceof Error ? e.message : t('adminUsers.reset2faError'));
        }
      },
    });
  };

  const handleApprovalStatusUpdate = async () => {
    if (!selectedUser || !newApprovalStatus) {
      message.error(t('adminUsers.selectApproval'));
      return;
    }

    setUpdating(true);
    try {
      await updateUserApprovalStatus(selectedUser.id, newApprovalStatus);
      message.success(t('adminUsers.approvalUpdated'));
      setApprovalModalOpen(false);
      setNewApprovalStatus('');
      // Refresh user list
      await fetchUsers();
    } catch (e: unknown) {
      message.error(e instanceof Error ? e.message : t('adminUsers.approvalError'));
    } finally {
      setUpdating(false);
    }
  };

  const openApprovalModal = (user: User) => {
    if (isSuperAdminUser(user)) {
      message.info(t('adminUsers.superAdminHidden'));
      return;
    }

    setSelectedUser(user);
    setNewApprovalStatus(user.approvalStatus || 'PENDING');
    setApprovalModalOpen(true);
  };

  const visibleUsers = users.filter((u) => !isSuperAdminUser(u));

  const filtered = visibleUsers.filter((u) => {
    const q = search.toLowerCase();
    const matchSearch = !search || u.name?.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.userID.toLowerCase().includes(q);
    const matchRole = !roleFilter || u.role === roleFilter;
    return matchSearch && matchRole;
  });
  const pagination = useClientPagination(filtered, `${search}:${roleFilter ?? ''}`);

  const roleCounts = ['STUDENT', 'FACULTY', 'STAFF', 'ADMIN'].reduce((acc, r) => {
    acc[r] = visibleUsers.filter((u) => u.role === r).length;
    return acc;
  }, {} as Record<string, number>);

  return (
    <PageTransition>
      <PageShell>
        <PageHeader
          variant="hero"
          icon={<TeamOutlined />}
          title={t('adminUsers.title')}
          description={t('adminUsers.accountCount', { count: visibleUsers.length })}
        />

        {/* Role strip + search row */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-wrap gap-2">
            <button
              onClick={() => setRoleFilter(null)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                !roleFilter ? 'bg-foreground text-background border-foreground shadow-sm' : 'bg-card text-muted-foreground border-border hover:border-foreground/30'
              }`}
            >
              {t('adminUsers.allCount', { count: visibleUsers.length })}
            </button>
            {['STUDENT', 'FACULTY', 'STAFF', 'ADMIN'].map((role) => {
              const rs = ROLE_STYLES[role] ?? ROLE_STYLES.STUDENT;
              const active = roleFilter === role;
              const roleLabel =
                role === 'STUDENT'
                  ? t('adminUsers.roleStudent')
                  : role === 'FACULTY'
                    ? t('adminUsers.roleFaculty')
                    : role === 'STAFF'
                      ? t('adminUsers.roleStaff')
                      : t('adminUsers.roleAdmin');
              return (
                <button
                  key={role}
                  onClick={() => setRoleFilter(active ? null : role)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                    active ? `${rs.bg} ${rs.text} border-current shadow-sm` : 'bg-card text-muted-foreground border-border hover:border-foreground/30'
                  }`}
                >
                  {roleLabel} ({roleCounts[role] ?? 0})
                </button>
              );
            })}
          </div>
          <div className="relative w-full shrink-0 sm:ml-auto sm:w-64">
            <SearchOutlined className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('adminUsers.searchPlaceholder')}
              className="w-full rounded-xl border border-border bg-card pl-9 pr-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-3 focus:ring-brand-500/16 focus:border-brand-500"
            />
          </div>
        </div>

        {/* User list */}
        {loadingUsers ? (
          <div className="space-y-2">
            {Array.from({ length: 7 }).map((_, idx) => (
              <div key={idx} className="rounded-2xl border-2 bg-card p-4 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Skeleton className="h-9 w-9 rounded-full" />
                    <div className="space-y-2 min-w-0">
                      <Skeleton className="h-4 w-36" />
                      <Skeleton className="h-3 w-52" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Skeleton className="h-6 w-16 rounded-full" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton className="h-6 w-16 rounded-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center rounded-2xl border bg-card">
            <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mb-3">
              <UserOutlined className="text-2xl text-muted-foreground" />
            </div>
            <p className="text-sm font-semibold text-foreground">{t('adminUsers.empty')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {pagination.items.map((u, i) => {
              const rs = ROLE_STYLES[u.role] ?? ROLE_STYLES.STUDENT;
              const as_ = APPROVAL_STYLES[u.approvalStatus ?? 'PENDING'] ?? APPROVAL_STYLES.PENDING;
              const initial = (u.name || u.userID || 'U')[0].toUpperCase();
              return (
                <motion.div
                  key={u.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02 }}
                  whileHover={{ x: 3 }}
                  onClick={() => {
                    if (isSuperAdminUser(u)) {
                      message.info(t('adminUsers.superAdminHidden'));
                      return;
                    }
                    setPanelUser(u);
                  }}
                  className="flex flex-col gap-3 rounded-2xl border-2 bg-card p-4 shadow-sm cursor-pointer hover:border-brand-500/40 transition-all sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="flex items-center gap-3 w-full min-w-0 sm:w-auto sm:flex-1">
                    <div className="h-9 w-9 rounded-full cc-fill-brand flex items-center justify-center text-white text-sm font-bold shrink-0">
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">{u.name || u.userID}</p>
                      <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                    </div>
                  </div>
                  <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:ml-auto sm:justify-end">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${rs.bg} ${rs.text}`}>{u.role}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${as_.bg} ${as_.text}`}>{u.approvalStatus}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${u.isActive ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : 'bg-muted text-muted-foreground dark:bg-slate-500 dark:text-white'}`}>
                      {u.isActive ? t('adminUsers.active') : t('adminUsers.inactive')}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
        {!loadingUsers && filtered.length > 0 && (
          <PaginationControls
            currentPage={pagination.currentPage}
            total={pagination.total}
            onChange={pagination.setPage}
          />
        )}

        {/* Slide-in Detail Panel */}
        <AnimatePresence>
          {panelUser && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 h-screen"
                onClick={() => setPanelUser(null)}
              />
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                className="fixed bg-card right-0 top-0 h-full w-full max-w-md border-l border-border shadow-2xl z-50 overflow-y-auto"
              >
                <div className="sticky top-0 bg-card/90 backdrop-blur-sm border-b border-border px-6 py-4 flex items-center justify-between">
                  <h2 className="font-bold text-foreground text-base">{t('adminUsers.detailsTitle')}</h2>
                  <button
                    onClick={() => setPanelUser(null)}
                    className="h-8 w-8 rounded-xl bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                  >
                    <CloseOutlined style={{ fontSize: 14 }} />
                  </button>
                </div>
                <div className="p-6 space-y-5">
                  {/* Avatar + name */}
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-2xl cc-fill-brand flex items-center justify-center text-white text-xl font-bold shrink-0">
                      {(panelUser.name || panelUser.userID || 'U')[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-foreground text-lg">{panelUser.name}</p>
                      <p className="text-xs text-muted-foreground">{panelUser.userID}</p>
                    </div>
                  </div>

                  {/* Pills */}
                  <div className="flex min-w-0 flex-wrap gap-2">
                    {(() => { const rs = ROLE_STYLES[panelUser.role] ?? ROLE_STYLES.STUDENT; return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${rs.bg} ${rs.text}`}>{panelUser.role}</span>; })()}
                    {(() => { const as_ = APPROVAL_STYLES[panelUser.approvalStatus ?? 'PENDING']; return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${as_.bg} ${as_.text}`}>{panelUser.approvalStatus}</span>; })()}
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${panelUser.isActive ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : 'bg-muted text-muted-foreground dark:bg-slate-800 dark:text-muted-foreground'}`}>
                      {panelUser.isActive ? t('adminUsers.active') : t('adminUsers.inactive')}
                    </span>
                  </div>

                  {/* Info grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-border bg-muted/30 p-3">
                      <p className="text-xs text-muted-foreground mb-1">{t('adminUsers.email')}</p>
                      <p className="text-sm font-medium text-foreground break-all">{panelUser.email}</p>
                    </div>
                    <div className="rounded-xl border border-border bg-muted/30 p-3">
                      <p className="text-xs text-muted-foreground mb-1">{t('adminUsers.created')}</p>
                      <p className="text-sm font-medium text-foreground">{panelUser.createdAt ? new Date(panelUser.createdAt).toLocaleDateString() : 'N/A'}</p>
                    </div>
                  </div>

                  {/* Toggle active */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-border bg-muted/30 p-4">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{t('adminUsers.accountActive')}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{t('adminUsers.accountActiveDesc')}</p>
                    </div>
                    <Switch
                      checked={panelUser.isActive || false}
                      onChange={async () => {
                        await handleToggleActive(panelUser.id, panelUser.isActive || false);
                        setPanelUser(null);
                      }}
                      checkedChildren={t('adminUsers.on')}
                      unCheckedChildren={t('adminUsers.off')}
                    />
                  </div>

                  {/* Actions */}
                  <button
                    onClick={() => { openApprovalModal(panelUser); }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl cc-fill-brand text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    {t('adminUsers.changeApproval')}
                  </button>

                  {/* CC-62: lockout recovery, SUPER_ADMIN only (the server
                      enforces it; this only hides a button that would 403). */}
                  {currentUser?.role === 'SUPER_ADMIN' && (
                    <button
                      onClick={() => handleResetTwoFactor(panelUser)}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-destructive/40 text-destructive text-sm font-semibold hover:bg-destructive/10 transition-colors cursor-pointer"
                    >
                      {t('adminUsers.reset2faButton')}
                    </button>
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Change Approval Status Modal */}
        <Modal
          centered
          title={t('adminUsers.changeApproval')}
          open={approvalModalOpen}
          onCancel={() => { setApprovalModalOpen(false); setNewApprovalStatus(''); }}
          onOk={handleApprovalStatusUpdate}
          okText={t('adminUsers.updateStatus')}
          confirmLoading={updating}
          okButtonProps={{ className: 'rounded-lg' }}
        >
          {selectedUser && (
            <div className="space-y-4 pt-2">
              <p className="text-sm text-muted-foreground">
                {t('adminUsers.updatingFor')} <span className="font-semibold text-foreground">{selectedUser.name}</span>
              </p>
              <div>
                <label className="block text-sm font-medium mb-2">{t('adminUsers.newApprovalLabel')}</label>
                <Select
                  value={newApprovalStatus}
                  onValueChange={setNewApprovalStatus}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t('adminUsers.approvalPlaceholder')} />
                  </SelectTrigger>
                  <SelectContent className="z-1100">
                    <SelectItem value="PENDING">{t('adminUsers.approvalPending')}</SelectItem>
                    <SelectItem value="APPROVED">{t('adminUsers.approvalApproved')}</SelectItem>
                    <SelectItem value="REJECTED">{t('adminUsers.approvalRejected')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </Modal>
      </PageShell>
    </PageTransition>
  );
};

export default AdminUsers;