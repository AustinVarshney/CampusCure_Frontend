import { setEmailNotificationPreference } from "@/api/notifications";
import { useAuth } from "@/context/AuthContext";
import { Switch } from "antd";
import { toast } from "sonner";
import { useState } from "react";

export const EmailNotificationPreferencesCard = () => {
  const { user, refreshUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const [savedValue, setSavedValue] = useState<boolean | null>(null);
  const enabled = savedValue ?? user?.emailNotifications ?? true;

  const updatePreference = async (value: boolean) => {
    setSaving(true);
    try {
      const saved = await setEmailNotificationPreference(value);
      setSavedValue(saved);
      await refreshUser();
      toast.success(saved ? "Email notifications turned on" : "Email notifications turned off");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update email preferences",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Email notifications</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Choose whether CampusCure sends notification emails. In-app notifications continue either way.
          </p>
        </div>
        <Switch
          aria-label="Email notifications"
          checked={enabled}
          loading={saving}
          onChange={(value) => void updatePreference(value)}
        />
      </div>
    </section>
  );
};

export default EmailNotificationPreferencesCard;
