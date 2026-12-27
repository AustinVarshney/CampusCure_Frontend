import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { Button, Input, Modal, Tag } from 'antd';
import { Download, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/api/auth';

interface ConsentRecord {
  id: string;
  policyVersion: string;
  granted: boolean;
  purposes: string[];
  createdAt: string;
}

interface ConsentResponse {
  policyVersion: string;
  purposes: string[];
  hasCurrentConsent: boolean;
  history: ConsentRecord[];
}

interface PrivacyControlsCardProps {
  onErased: () => Promise<void>;
}

const PURPOSE_LABELS: Record<string, string> = {
  'account-and-authentication': 'Account and authentication',
  'complaint-handling': 'Complaint handling',
  'doubt-community': 'Doubt community',
  'service-notifications': 'Service notifications',
};

const ERASURE_CONFIRMATION = 'ERASE MY DATA';

const errorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<{ error?: unknown }>(error)) {
    const message = error.response?.data?.error;
    if (typeof message === 'string') return message;
  }
  return error instanceof Error ? error.message : fallback;
};

export const PrivacyControlsCard = ({ onErased }: PrivacyControlsCardProps) => {
  const queryClient = useQueryClient();
  const [consent, setConsent] = useState<ConsentResponse | null>(null);
  const [loadingConsent, setLoadingConsent] = useState(true);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [savingConsent, setSavingConsent] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [eraseOpen, setEraseOpen] = useState(false);
  const [eraseConfirmation, setEraseConfirmation] = useState('');
  const [erasing, setErasing] = useState(false);

  const loadConsent = useCallback(async () => {
    setLoadingConsent(true);
    setConsentError(null);
    try {
      const { data } = await api.get<ConsentResponse>('/me/consent');
      setConsent(data);
    } catch (error) {
      setConsentError(errorMessage(error, 'Could not load consent history.'));
    } finally {
      setLoadingConsent(false);
    }
  }, []);

  useEffect(() => {
    void loadConsent();
  }, [loadConsent]);

  const recordConsent = async (granted: boolean) => {
    setSavingConsent(true);
    setConsentError(null);
    try {
      await api.post('/me/consent', { granted });
      toast.success(granted ? 'Consent recorded' : 'Consent withdrawal recorded');
      await loadConsent();
    } catch (error) {
      const message = errorMessage(error, 'Could not update consent.');
      setConsentError(message);
      toast.error(message);
    } finally {
      setSavingConsent(false);
    }
  };

  const downloadExport = async () => {
    setExporting(true);
    try {
      const { data } = await api.get<Blob>('/me/data-export', {
        responseType: 'blob',
      });
      const objectUrl = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = 'campuscure-data-export.json';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      toast.success('Your data export has downloaded');
    } catch (error) {
      toast.error(errorMessage(error, 'Could not download your data export.'));
    } finally {
      setExporting(false);
    }
  };

  const eraseAccount = async () => {
    if (eraseConfirmation !== ERASURE_CONFIRMATION) return;

    setErasing(true);
    try {
      const { data } = await api.post<{ message: string }>('/me/erase', {
        confirm: ERASURE_CONFIRMATION,
      });
      queryClient.clear();
      toast.success(data.message);
      await onErased();
    } catch (error) {
      toast.error(errorMessage(error, 'Could not erase your account.'));
    } finally {
      setErasing(false);
    }
  };

  return (
    <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
      <div className="flex items-start gap-3">
        <span className="cc-icon-tile shrink-0">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Privacy and your data</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Review your recorded consent, download a copy of your CampusCure data, or request
            account erasure.
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-5">
        <div className="rounded-xl border border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-foreground">Consent record</h3>
            {consent && (
              <Tag color={consent.hasCurrentConsent ? 'green' : 'default'}>
                {consent.hasCurrentConsent ? 'Current consent recorded' : 'No current consent'}
              </Tag>
            )}
          </div>
          {loadingConsent ? (
            <p className="mt-2 text-sm text-muted-foreground">Loading consent history…</p>
          ) : consentError ? (
            <div className="mt-2" role="alert">
              <p className="text-sm text-destructive">{consentError}</p>
              <Button type="link" className="!px-0" onClick={() => void loadConsent()}>
                Try again
              </Button>
            </div>
          ) : consent ? (
            <>
              <p className="mt-2 text-sm text-muted-foreground">
                Policy version {consent.policyVersion}. The recorded purposes are:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {consent.purposes.map((purpose) => (
                  <li key={purpose}>{PURPOSE_LABELS[purpose] ?? purpose.replaceAll('-', ' ')}</li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-2">
                {consent.hasCurrentConsent ? (
                  <Button
                    loading={savingConsent}
                    disabled={savingConsent}
                    onClick={() => void recordConsent(false)}
                  >
                    Withdraw consent
                  </Button>
                ) : (
                  <Button
                    type="primary"
                    loading={savingConsent}
                    disabled={savingConsent}
                    onClick={() => void recordConsent(true)}
                  >
                    Record consent
                  </Button>
                )}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Withdrawing consent records a separate event; it does not erase your account.
              </p>
              {consent.history.length > 0 && (
                <details className="mt-4">
                  <summary className="cursor-pointer text-sm font-medium text-foreground">
                    Consent history ({consent.history.length})
                  </summary>
                  <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                    {consent.history.map((record) => (
                      <li key={record.id}>
                        {record.granted ? 'Granted' : 'Withdrawn'} · policy {record.policyVersion}
                        {' · '}
                        {new Date(record.createdAt).toLocaleString()}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </>
          ) : null}
        </div>

        <div className="rounded-xl border border-border p-4">
          <h3 className="font-semibold text-foreground">Download your data</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Download a JSON copy of the personal data CampusCure holds about you. Keep the file
            somewhere private.
          </p>
          <Button
            className="mt-3"
            icon={<Download className="h-4 w-4" />}
            loading={exporting}
            disabled={exporting}
            onClick={() => void downloadExport()}
          >
            Download my data
          </Button>
        </div>

        <div className="rounded-xl border border-destructive/40 p-4">
          <h3 className="font-semibold text-foreground">Erase my account</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            This cannot be undone. Your identifying details and purely personal records will be
            removed or anonymized. Doubts, answers, and complaints you contributed remain under a
            deleted-account name; audit records are retained.
          </p>
          <Button
            danger
            className="mt-3"
            onClick={() => {
              setEraseConfirmation('');
              setEraseOpen(true);
            }}
          >
            Request account erasure
          </Button>
        </div>
      </div>

      <Modal
        title="Permanently erase your account?"
        open={eraseOpen}
        okText="Erase my data"
        okButtonProps={{ danger: true, disabled: eraseConfirmation !== ERASURE_CONFIRMATION }}
        confirmLoading={erasing}
        cancelButtonProps={{ disabled: erasing }}
        closable={!erasing}
        mask={{ closable: !erasing }}
        onCancel={() => {
          setEraseOpen(false);
          setEraseConfirmation('');
        }}
        onOk={() => void eraseAccount()}
      >
        <p className="mb-3">
          This is irreversible. To confirm that you understand, type{' '}
          <strong>{ERASURE_CONFIRMATION}</strong>.
        </p>
        <Input
          aria-label="Type ERASE MY DATA to confirm"
          autoComplete="off"
          value={eraseConfirmation}
          disabled={erasing}
          onChange={(event) => setEraseConfirmation(event.target.value)}
        />
      </Modal>
    </section>
  );
};
