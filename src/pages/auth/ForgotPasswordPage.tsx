import { completePasswordReset, requestPasswordReset } from "@/api/auth";
import AuthSplitLayout from "@/components/auth/AuthSplitLayout";
import { LanguageSwitcher } from "@/components/app/LanguageSwitcher";
import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { Input, Spin } from "antd";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

const linkButton =
  "text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800";

const ForgotPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) {
      toast.error(t("login.needEmail"));
      return;
    }

    try {
      setLoading(true);
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("login.resetRequestFailed"),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password.length < 8) {
      toast.error(t("login.passwordMin"));
      return;
    }
    if (password !== confirmPassword) {
      toast.error(t("login.passwordMismatch"));
      return;
    }
    if (!token) return;

    try {
      setLoading(true);
      await completePasswordReset(token, password);
      toast.success(t("login.passwordResetSuccess"));
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("login.resetRequestFailed"),
      );
    } finally {
      setLoading(false);
    }
  };

  const isReset = Boolean(token);

  return (
    <AuthSplitLayout
      showcaseTitle={t("login.recoveryTitle")}
      showcaseDescription={t("login.recoveryDescription")}
      highlights={[
        {
          title: t("login.recoveryTitle"),
          description: t("login.recoveryDescription"),
        },
      ]}
      formEyebrow={t("login.eyebrow")}
      formTitle={isReset ? t("login.resetTitle") : t("login.forgotPassword")}
      formDescription={
        isReset ? t("login.resetDescription") : t("login.resetRequestDescription")
      }
      footer={
        <p className="text-center text-sm text-muted-foreground">
          <Link to="/login" className={linkButton}>
            {t("login.backToLogin")}
          </Link>
        </p>
      }
    >
      <div className="flex justify-end">
        <LanguageSwitcher />
      </div>

      {isReset ? (
        <form onSubmit={handleReset} className="space-y-4">
          <div className="space-y-2">
            <label className="cc-label" htmlFor="new-password">
              {t("login.newPassword")}
            </label>
            <Input.Password
              id="new-password"
              size="large"
              prefix={<LockOutlined className="text-muted-foreground" />}
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="cc-field"
            />
          </div>

          <div className="space-y-2">
            <label className="cc-label" htmlFor="confirm-password">
              {t("login.confirmPassword")}
            </label>
            <Input.Password
              id="confirm-password"
              size="large"
              prefix={<LockOutlined className="text-muted-foreground" />}
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="cc-field"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="cc-btn cc-btn-primary cc-btn--lg w-full"
          >
            {loading ? <Spin size="small" /> : t("login.resetPassword")}
          </button>
        </form>
      ) : sent ? (
        <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-foreground">
          {t("login.resetSent")}
        </div>
      ) : (
        <form onSubmit={handleRequest} className="space-y-4">
          <div className="space-y-2">
            <label className="cc-label" htmlFor="recovery-email">
              {t("login.emailLabel")}
            </label>
            <Input
              id="recovery-email"
              size="large"
              prefix={<MailOutlined className="text-muted-foreground" />}
              placeholder="you@campus.edu"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="cc-field"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="cc-btn cc-btn-primary cc-btn--lg w-full"
          >
            {loading ? <Spin size="small" /> : t("login.sendResetLink")}
          </button>
        </form>
      )}
    </AuthSplitLayout>
  );
};

export default ForgotPasswordPage;
