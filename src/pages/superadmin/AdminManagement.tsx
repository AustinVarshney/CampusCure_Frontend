import { getSuperAdminStats, updateAdminPermissions, type SuperAdminStats } from '@/api/admin';
import { registerUser } from '@/api/auth';
import PageTransition from '@/components/animated/PageTransition';
import { PageHeader, PageShell } from "@/components/app/PageShell";
import { useIsMobile } from '@/hooks/use-mobile';
import { PlusOutlined, SafetyCertificateOutlined, ReloadOutlined, UserOutlined } from '@ant-design/icons';
import { Avatar, Button, Form, Input, message, Modal, Spin, Switch, Table, Tag, Tooltip } from 'antd';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import PaginationControls from '@/components/app/PaginationControls';
import { DEFAULT_PAGE_SIZE } from '@/lib/pagination';
import { useClientPagination } from '@/hooks/useClientPagination';

type AdminProfile = SuperAdminStats['adminProfiles'][number];
type PermKey = 'manageUsers' | 'manageComplaints' | 'manageDoubts' | 'viewAnalytics';
type AdminRegistrationValues = {
  name: string;
  email: string;
  password: string;
  userID: string;
};

const permissionFields: Array<{ field: PermKey; label: string }> = [
  { field: 'manageUsers', label: 'Users' },
  { field: 'manageComplaints', label: 'Complaints' },
  { field: 'manageDoubts', label: 'Doubts' },
  { field: 'viewAnalytics', label: 'Analytics' },
];

const AdminManagement = () => {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const permissionLabels: Record<PermKey, string> = {
    manageUsers: t('adminManagement.permUsers'),
    manageComplaints: t('adminManagement.permComplaints'),
    manageDoubts: t('adminManagement.permDoubts'),
    viewAnalytics: t('adminManagement.permAnalytics'),
  };
  const [admins, setAdmins] = useState<AdminProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [registrationForm] = Form.useForm<AdminRegistrationValues>();
  const pagination = useClientPagination(admins);

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      const data = await getSuperAdminStats();
      setAdmins(data.adminProfiles);
    } catch (err) {
      message.error(err instanceof Error ? err.message : t('adminManagement.loadError'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void fetchAdmins(); }, []);

  const handleRegisterAdmin = async (values: AdminRegistrationValues) => {
    setRegistering(true);
    try {
      await registerUser(values.name.trim(), values.email.trim(), values.password, 'ADMIN', values.userID.trim());
      message.success(t('adminManagement.createSuccess'));
      setRegistrationOpen(false);
      registrationForm.resetFields();
      await fetchAdmins();
    } catch (err) {
      message.error(err instanceof Error ? err.message : t('adminManagement.createError'));
    } finally {
      setRegistering(false);
    }
  };

  const handlePermissionToggle = async (adminId: string, field: PermKey, value: boolean) => {
    const savingKey = `${adminId}-${field}`;
    // Optimistic update
    setAdmins((prev) =>
      prev.map((a) => (a.id === adminId ? { ...a, [field]: value } : a)),
    );
    setSaving((prev) => ({ ...prev, [savingKey]: true }));
    try {
      await updateAdminPermissions(adminId, { [field]: value });
      message.success(t('adminManagement.permUpdated'));
    } catch (err) {
      // Revert on error
      setAdmins((prev) =>
        prev.map((a) => (a.id === adminId ? { ...a, [field]: !value } : a)),
      );
      message.error(err instanceof Error ? err.message : t('adminManagement.permError'));
    } finally {
      setSaving((prev) => ({ ...prev, [savingKey]: false }));
    }
  };

  const permSwitch = (field: PermKey, label: string) => ({
    title: label,
    key: field,
    align: 'center' as const,
    render: (_: unknown, record: AdminProfile) => {
      const savingKey = `${record.id}-${field}`;
      const isSuper = record.adminLevel === 'SUPER';
      return (
        <Tooltip title={isSuper ? t('adminManagement.superHasAll') : undefined}>
          <Switch
            checked={record[field]}
            loading={saving[savingKey]}
            disabled={isSuper}
            onChange={(val) => handlePermissionToggle(record.id, field, val)}
            size="small"
          />
        </Tooltip>
      );
    },
  });

  const columns = [
    {
      title: t('adminManagement.colAdmin'),
      key: 'name',
      render: (_: unknown, record: AdminProfile) => (
        <div className="flex items-center gap-2">
          <Avatar size="small" icon={<UserOutlined />} style={{ backgroundColor: record.adminLevel === 'SUPER' ? 'hsl(38 92% 50%)' : 'hsl(217 91% 60%)' }}>
            {record.user.name.charAt(0).toUpperCase()}
          </Avatar>
          <div>
            <div className="font-medium text-sm">{record.user.name}</div>
            <div className="text-xs text-muted-foreground">{record.user.email}</div>
          </div>
        </div>
      ),
    },
    {
      title: t('adminManagement.colLevel'),
      key: 'level',
      render: (_: unknown, record: AdminProfile) => (
        <Tag color={record.adminLevel === 'SUPER' ? 'gold' : 'blue'}>{record.adminLevel}</Tag>
      ),
    },
    {
      title: t('adminManagement.colStatus'),
      key: 'status',
      render: (_: unknown, record: AdminProfile) => (
        <div className="flex flex-col gap-1">
          <Tag color={record.user.isActive ? 'green' : 'red'} className="text-[10px]">
            {record.user.isActive ? t('adminManagement.active') : t('adminManagement.inactive')}
          </Tag>
          <Tag color={record.user.approvalStatus === 'APPROVED' ? 'green' : record.user.approvalStatus === 'PENDING' ? 'orange' : 'red'} className="text-[10px]">
            {record.user.approvalStatus}
          </Tag>
        </div>
      ),
    },
    {
      title: t('adminManagement.colDepts'),
      key: 'depts',
      responsive: ['lg' as const],
      render: (_: unknown, record: AdminProfile) => (
        <span className="text-sm text-muted-foreground">
          {record.assignedDepartments.length > 0 ? record.assignedDepartments.join(', ') : t('adminManagement.allDepts')}
        </span>
      ),
    },
    {
      title: t('adminManagement.colActivity'),
      key: 'activity',
      responsive: ['lg' as const],
      render: (_: unknown, record: AdminProfile) => (
        <div className="text-xs text-muted-foreground space-y-0.5">
          <div>{t('adminManagement.assignedCount', { count: record.complaintsAssigned })}</div>
          <div>{t('adminManagement.closedCount', { count: record.complaintsClosed })}</div>
        </div>
      ),
    },
    ...permissionFields.map(({ field }) => permSwitch(field, permissionLabels[field])),
  ];

  return (
    <PageTransition>
      <PageShell>
        <PageHeader
          icon={<SafetyCertificateOutlined />}
          title={t('adminManagement.title')}
          description={t('adminManagement.description')}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setRegistrationOpen(true)}>
                {t('adminManagement.registerAdmin')}
              </Button>
              <Button icon={<ReloadOutlined />} onClick={fetchAdmins} loading={loading}>
                {t('adminManagement.refresh')}
              </Button>
            </div>
          }
        />

        <Modal
          title={t('adminManagement.modalTitle')}
          open={registrationOpen}
          onCancel={() => {
            if (!registering) {
              setRegistrationOpen(false);
              registrationForm.resetFields();
            }
          }}
          onOk={() => registrationForm.submit()}
          okText={t('adminManagement.modalOk')}
          confirmLoading={registering}
          cancelButtonProps={{ disabled: registering }}
          destroyOnHidden
        >
          <p className="mb-4 text-sm text-muted-foreground">
            {t('adminManagement.modalDesc')}
          </p>
          <Form
            form={registrationForm}
            layout="vertical"
            onFinish={(values) => void handleRegisterAdmin(values)}
            requiredMark={false}
          >
            <Form.Item
              label={t('adminManagement.fullName')}
              name="name"
              rules={[{ required: true, whitespace: true, message: t('adminManagement.fullNameReq') }]}
            >
              <Input autoComplete="name" />
            </Form.Item>
            <Form.Item
              label={t('adminManagement.email')}
              name="email"
              rules={[
                { required: true, whitespace: true, message: t('adminManagement.emailReq') },
                { type: 'email', message: t('adminManagement.emailInvalid') },
              ]}
            >
              <Input type="email" autoComplete="email" />
            </Form.Item>
            <Form.Item
              label={t('adminManagement.adminId')}
              name="userID"
              rules={[{ required: true, whitespace: true, message: t('adminManagement.adminIdReq') }]}
            >
              <Input autoComplete="off" />
            </Form.Item>
            <Form.Item
              label={t('adminManagement.tempPassword')}
              name="password"
              rules={[{ required: true, message: t('adminManagement.tempPasswordReq') }]}
            >
              <Input.Password autoComplete="new-password" />
            </Form.Item>
          </Form>
        </Modal>

        {loading && admins.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <Spin size="large" />
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="bg-card rounded-2xl border shadow-sm overflow-hidden"
          >
            {isMobile ? (
              <div className="space-y-3 p-3">
                {admins.length === 0 ? (
                  <div className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">{t('adminManagement.empty')}</div>
                ) : (
                  pagination.items.map((record) => {
                    const isSuper = record.adminLevel === 'SUPER';
                    return (
                      <div key={record.id} className="rounded-xl border p-3 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <Avatar size="small" icon={<UserOutlined />} style={{ backgroundColor: isSuper ? 'hsl(38 92% 50%)' : 'hsl(217 91% 60%)' }}>
                              {record.user.name.charAt(0).toUpperCase()}
                            </Avatar>
                            <div className="min-w-0">
                              <div className="font-medium text-sm truncate">{record.user.name}</div>
                              <div className="text-xs text-muted-foreground truncate">{record.user.email}</div>
                            </div>
                          </div>
                          <Tag color={isSuper ? 'gold' : 'blue'}>{record.adminLevel}</Tag>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <Tag color={record.user.isActive ? 'green' : 'red'} className="text-[10px]">
                            {record.user.isActive ? t('adminManagement.active') : t('adminManagement.inactive')}
                          </Tag>
                          <Tag color={record.user.approvalStatus === 'APPROVED' ? 'green' : record.user.approvalStatus === 'PENDING' ? 'orange' : 'red'} className="text-[10px]">
                            {record.user.approvalStatus}
                          </Tag>
                        </div>

                        <div className="text-xs text-muted-foreground space-y-1">
                          <p>{t('adminManagement.deptsLabel', { value: record.assignedDepartments.length > 0 ? record.assignedDepartments.join(', ') : t('adminManagement.allDepts') })}</p>
                          <p>{t('adminManagement.activityLabel', { assigned: record.complaintsAssigned, closed: record.complaintsClosed })}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {permissionFields.map(({ field }) => {
                            const savingKey = `${record.id}-${field}`;
                            return (
                              <div key={field} className="flex items-center justify-between rounded-lg border px-2 py-1.5">
                                <span className="text-xs font-medium">{permissionLabels[field]}</span>
                                <Switch
                                  checked={record[field]}
                                  loading={saving[savingKey]}
                                  disabled={isSuper}
                                  onChange={(val) => handlePermissionToggle(record.id, field, val)}
                                  size="small"
                                />
                              </div>
                            );
                          })}
                        </div>

                        {isSuper && <p className="text-[11px] text-muted-foreground">{t('adminManagement.superHasAll')}</p>}
                      </div>
                    );
                  })
                )}
                <PaginationControls
                  currentPage={pagination.currentPage}
                  total={pagination.total}
                  onChange={pagination.setPage}
                />
              </div>
            ) : (
              <Table
                dataSource={admins}
                columns={columns}
                rowKey="id"
                pagination={{
                  pageSize: DEFAULT_PAGE_SIZE,
                  hideOnSinglePage: true,
                  showSizeChanger: false,
                }}
                locale={{ emptyText: t('adminManagement.empty') }}
              />
            )}
          </motion.div>
        )}
      </PageShell>
    </PageTransition>
  );
};

export default AdminManagement;
