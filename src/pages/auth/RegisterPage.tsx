import { loginUser, registerUser, storeTokens, clearTokens } from '@/api/auth';
import AuthSplitLayout from '@/components/auth/AuthSplitLayout';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { UserRole, departments } from '@/types';
import { IdcardOutlined, LockOutlined, MailOutlined, UserOutlined } from '@ant-design/icons';
import { Input, Spin } from 'antd';
import { AnimatePresence, motion } from 'framer-motion';
import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const FaceRegister = lazy(() => import('@/components/FaceRegister'));

// Only self-service roles are offered here. ADMIN and SUPER_ADMIN accounts are
// created by an existing super admin — the backend rejects them from this
// public endpoint with 403. See docs/specs/CC-01c-privileged-role-escalation.md

const registerSelectTriggerClass =
  'h-12 rounded-xl border-border bg-surface px-3.5 text-sm text-foreground data-[placeholder]:text-muted-foreground focus:ring-brand-500 focus:ring-offset-0';
const registerSelectContentClass =
  'max-h-60 rounded-xl border-border bg-popover p-1 text-popover-foreground shadow-lg';
const registerSelectItemClass = 'rounded-lg py-2.5 text-sm';

const RegisterPage = () => {
  const { t } = useTranslation();
  const [role, setRole] = useState<UserRole | ''>('');
  const [loading, setLoading] = useState(false);
  const [showFaceRegister, setShowFaceRegister] = useState(false);
  const benefits = [
    {
      title: t('register.benefit1Title'),
      description: t('register.benefit1Desc'),
    },
    {
      title: t('register.benefit2Title'),
      description: t('register.benefit2Desc'),
    },
  ];
  const roleOptions: { label: string; value: UserRole }[] = [
    { label: t('register.roleStudent'), value: 'STUDENT' },
    { label: t('register.roleFaculty'), value: 'FACULTY' },
    { label: t('register.roleStaff'), value: 'STAFF' },
  ];
  const [userData, setUserData] = useState({
    fullName: '',
    email: '',
    password: '',
    department: '',
    studentId: '',
    facultyId: '',
    staffId: '',
    adminId: '',
    superAdminId: '',
  });
  const navigate = useNavigate();

  const handleRegister = async () => {
    try {
      if (!userData.fullName.trim()) {
        toast.error(t('register.errName'));
        return;
      }
      if (!userData.email.trim()) {
        toast.error(t('register.errEmail'));
        return;
      }
      if (!userData.password.trim()) {
        toast.error(t('register.errPassword'));
        return;
      }
      if (!role) {
        toast.error(t('register.errRole'));
        return;
      }
      if (!userData.department.trim()) {
        toast.error(t('register.errDepartment'));
        return;
      }
      if (role === 'STUDENT' && !userData.studentId.trim()) {
        toast.error(t('register.errStudentId'));
        return;
      }
      if (role === 'FACULTY' && !userData.facultyId.trim()) {
        toast.error(t('register.errFacultyId'));
        return;
      }
      if (role === 'STAFF' && !userData.staffId.trim()) {
        toast.error(t('register.errStaffId'));
        return;
      }
      if (role === 'ADMIN' && !userData.adminId.trim()) {
        toast.error(t('register.errAdminId'));
        return;
      }
      if (role === 'SUPER_ADMIN' && !userData.superAdminId.trim()) {
        toast.error(t('register.errSuperAdminId'));
        return;
      }

      setLoading(true);
      const userID =
        role === 'STUDENT'
          ? userData.studentId
          : role === 'FACULTY'
            ? userData.facultyId
                : role === 'STAFF'
                  ? userData.staffId
                  : role === 'ADMIN'
                    ? userData.adminId
                    : userData.superAdminId;
      const user = await registerUser(
        userData.fullName,
        userData.email,
        userData.password,
        role,
        userID,
        userData.department,
      );
      void user;
      toast.success(t('register.created'));

      try {
        const loginResponse = await loginUser(userData.email, userData.password);
        // CC-01b: store BOTH tokens. Storing only the access token would give
        // this just-registered user a 15-minute session with no way to renew.
        storeTokens(loginResponse.token, loginResponse.refreshToken);
        setShowFaceRegister(true);
      } catch {
        setTimeout(() => navigate('/login'), 1000);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('register.failed'));
    } finally {
      setLoading(false);
    }
  };

  const handleFaceSuccess = () => {
    toast.success(t('register.faceSuccess'));
    // Clear both, or a stale refresh token is left behind in storage.
    clearTokens();
    setTimeout(() => navigate('/login'), 1000);
  };

  const handleFaceSkip = () => {
    toast.info(t('register.faceSkip'));
    clearTokens();
    setTimeout(() => navigate('/login'), 800);
  };

  if (showFaceRegister) {
    return (
      <AuthSplitLayout
        showcaseEyebrow={t('register.faceEyebrow')}
        showcaseTitle={
          <>
            {t('register.faceTitleBefore')}{' '}
            <span className="cc-gradient-text--onDark">
              {t('register.faceTitleAccent')}
            </span>
          </>
        }
        showcaseDescription={t('register.faceShowcaseDesc')}
        highlights={[
          {
            title: t('register.faceHighlight1Title'),
            description: t('register.faceHighlight1Desc'),
          },
          {
            title: t('register.faceHighlight2Title'),
            description: t('register.faceHighlight2Desc'),
          },
          {
            title: t('register.faceHighlight3Title'),
            description: t('register.faceHighlight3Desc'),
          },
        ]}

        formEyebrow={t('register.faceFormEyebrow')}
        formTitle={t('register.faceFormTitle')}
        formDescription={t('register.faceFormDesc')}
      >
        <div className="rounded-[28px] border border-border bg-surface p-3 shadow-none">
          <Suspense fallback={<div className="flex justify-center py-10"><Spin /></div>}>
            <FaceRegister onSuccess={handleFaceSuccess} onSkip={handleFaceSkip} />
          </Suspense>
        </div>
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout
      showcaseEyebrow={t('register.showcaseEyebrow')}
      showcaseTitle={
        <>
          {t('register.showcaseTitleBefore')}{' '}
          <span className="cc-gradient-text--onDark">
            {t('register.showcaseTitleAccent')}
          </span>
        </>
      }
      showcaseDescription={t('register.showcaseDesc')}
      highlights={benefits}
      formEyebrow={t('register.formEyebrow')}
      formTitle={t('register.formTitle')}
      formDescription={t('register.formDesc')}
      footer={
        <p className="text-center text-sm text-muted-foreground">
          {t('register.haveAccount')}{' '}
          <Link to="/login" className="font-semibold text-brand-700 transition-colors hover:text-brand-800">
            {t('register.signIn')}
          </Link>
        </p>
      }
    >

      <div className="space-y-4">
        <div className="space-y-2">
          <label className="cc-label">{t('register.fullName')}</label>
          <Input
            size="large"
            prefix={<UserOutlined className="text-muted-foreground" />}
            placeholder={t('register.fullNamePlaceholder')}
            className="cc-field"
            value={userData.fullName}
            onChange={(e) => setUserData({ ...userData, fullName: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <label className="cc-label">{t('register.email')}</label>
          <Input
            size="large"
            prefix={<MailOutlined className="text-muted-foreground" />}
            placeholder="you@campus.edu"
            type="email"
            className="cc-field"
            value={userData.email}
            onChange={(e) => setUserData({ ...userData, email: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <label className="cc-label">{t('register.password')}</label>
          <Input.Password
            size="large"
            prefix={<LockOutlined className="text-muted-foreground" />}
            placeholder={t('register.passwordPlaceholder')}
            className="cc-field"
            value={userData.password}
            onChange={(e) => setUserData({ ...userData, password: e.target.value })}
          />
        </div>

        <div className="space-y-2">
          <label className="cc-label" htmlFor="register-role">{t('register.role')}</label>
          <Select
            value={role}
            onValueChange={(value) => {
              const nextRole = roleOptions.find((option) => option.value === value)?.value ?? '';
              setRole(nextRole);
            }}
          >
            <SelectTrigger
              id="register-role"
              aria-label={t('register.role')}
              className={registerSelectTriggerClass}
            >
              <SelectValue placeholder={t('register.selectRole')} />
            </SelectTrigger>
            <SelectContent className={registerSelectContentClass}>
              {roleOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={registerSelectItemClass}
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <AnimatePresence initial={false}>
          {role ? (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="space-y-4 rounded-3xl border border-border bg-surface p-4">
                {(role === 'STUDENT' || role === 'FACULTY' || role === 'STAFF' || role === 'ADMIN') && (
                  <div className="space-y-2">
                    <label className="cc-label" htmlFor="register-department">{t('register.department')}</label>
                    <Select
                      value={userData.department}
                      onValueChange={(value) => setUserData({ ...userData, department: value })}
                    >
                      <SelectTrigger
                        id="register-department"
                        aria-label={t('register.department')}
                        className={registerSelectTriggerClass}
                      >
                        <SelectValue placeholder={t('register.selectDepartment')} />
                      </SelectTrigger>
                      <SelectContent className={registerSelectContentClass}>
                        {Array.from(new Set(departments)).map((department) => (
                          <SelectItem
                            key={department}
                            value={department}
                            className={registerSelectItemClass}
                          >
                            {department}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {role === 'STUDENT' && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }} className="space-y-2">
                    <label className="cc-label">{t('register.studentId')}</label>
                    <Input
                      size="large"
                      prefix={<IdcardOutlined className="text-muted-foreground" />}
                      placeholder={t('register.studentIdPlaceholder')}
                      className="cc-field"
                      value={userData.studentId}
                      onChange={(e) => setUserData({ ...userData, studentId: e.target.value })}
                    />
                  </motion.div>
                )}

                {role === 'FACULTY' && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }} className="space-y-2">
                    <label className="cc-label">{t('register.facultyId')}</label>
                    <Input
                      size="large"
                      prefix={<IdcardOutlined className="text-muted-foreground" />}
                      placeholder={t('register.facultyIdPlaceholder')}
                      className="cc-field"
                      value={userData.facultyId}
                      onChange={(e) => setUserData({ ...userData, facultyId: e.target.value })}
                    />
                  </motion.div>
                )}

                {role === 'STAFF' && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }} className="space-y-2">
                    <label className="cc-label">{t('register.staffId')}</label>
                    <Input
                      size="large"
                      prefix={<IdcardOutlined className="text-muted-foreground" />}
                      placeholder={t('register.staffIdPlaceholder')}
                      className="cc-field"
                      value={userData.staffId}
                      onChange={(e) => setUserData({ ...userData, staffId: e.target.value })}
                    />
                  </motion.div>
                )}

                {role === 'ADMIN' && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }} className="space-y-2">
                    <label className="cc-label">{t('register.adminId')}</label>
                    <Input
                      size="large"
                      prefix={<IdcardOutlined className="text-muted-foreground" />}
                      placeholder={t('register.adminIdPlaceholder')}
                      className="cc-field"
                      value={userData.adminId}
                      onChange={(e) => setUserData({ ...userData, adminId: e.target.value })}
                    />
                  </motion.div>
                )}

                {role === 'SUPER_ADMIN' && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }} className="space-y-2">
                    <label className="cc-label">{t('register.superAdminId')}</label>
                    <Input
                      size="large"
                      prefix={<IdcardOutlined className="text-muted-foreground" />}
                      placeholder={t('register.superAdminIdPlaceholder')}
                      className="cc-field"
                      value={userData.superAdminId}
                      onChange={(e) => setUserData({ ...userData, superAdminId: e.target.value })}
                    />
                  </motion.div>
                )}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <button
          onClick={handleRegister}
          disabled={loading}
          className="cc-btn cc-btn-primary cc-btn--lg w-full"
        >
          {loading ? <Spin size="small" /> : t('register.createAccount')}
        </button>
      </div>
    </AuthSplitLayout>
  );
};

export default RegisterPage;
