import { getAuditLog, type AuditLogEntry } from "@/api/admin";
import PageTransition from "@/components/animated/PageTransition";
import { PageHeader, PageShell } from "@/components/app/PageShell";
import { AuditOutlined, ReloadOutlined, SearchOutlined } from "@ant-design/icons";
import { Alert, Button, Input, Table, Tag, message } from "antd";
import type { TableColumnsType } from "antd";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

const PAGE_SIZE = 25;

const AuditLogPage = () => {
  const { t } = useTranslation();
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getAuditLog({
        page,
        pageSize: PAGE_SIZE,
        ...(search ? { search } : {}),
      });
      setEntries(result.entries);
      setTotal(result.total);
    } catch (cause) {
      const errorMessage =
        cause instanceof Error ? cause.message : t("auditLog.fetchError");
      setError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [page, search, t]);

  useEffect(() => {
    void loadPage();
  }, [loadPage]);

  const columns: TableColumnsType<AuditLogEntry> = [
    {
      title: t("auditLog.colTime"),
      dataIndex: "createdAt",
      key: "createdAt",
      width: 180,
      render: (value: string) => new Date(value).toLocaleString(),
    },
    {
      title: t("auditLog.colActor"),
      key: "actor",
      width: 180,
      render: (_value, record) => (
        <div>
          <div>{record.actorLabel || record.actorId || t("auditLog.systemActor")}</div>
          {record.actorRole && (
            <div className="text-xs text-muted-foreground">{record.actorRole}</div>
          )}
        </div>
      ),
    },
    {
      title: t("auditLog.colAction"),
      dataIndex: "action",
      key: "action",
      width: 190,
      render: (value: string) => <Tag>{value}</Tag>,
    },
    {
      title: t("auditLog.colTarget"),
      key: "target",
      width: 200,
      render: (_value, record) =>
        `${record.targetType}${record.targetId ? ` · ${record.targetId}` : ""}`,
    },
    {
      title: t("auditLog.colSummary"),
      dataIndex: "summary",
      key: "summary",
      ellipsis: true,
    },
  ];

  const applySearch = (value: string) => {
    setPage(1);
    setSearch(value.trim());
  };

  return (
    <PageTransition>
      <PageShell>
        <PageHeader
          icon={<AuditOutlined />}
          title={t("auditLog.title")}
          description={t("auditLog.description")}
          actions={
            <Button icon={<ReloadOutlined />} onClick={() => void loadPage()} loading={loading}>
              {t("auditLog.refresh")}
            </Button>
          }
        />

        <div className="flex flex-wrap gap-3">
          <Input
            prefix={<SearchOutlined />}
            aria-label={t("auditLog.searchAria")}
            placeholder={t("auditLog.searchPlaceholder")}
            value={searchInput}
            onChange={(event) => {
              const value = event.target.value;
              setSearchInput(value);
              if (!value) applySearch("");
            }}
            onPressEnter={(event) => applySearch(event.currentTarget.value)}
            allowClear
            className="cc-search w-full max-w-xl"
          />
        </div>

        {error && <Alert type="error" showIcon message={error} />}

        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <Table<AuditLogEntry>
            rowKey="id"
            columns={columns}
            dataSource={entries}
            loading={loading}
            scroll={{ x: 900 }}
            locale={{ emptyText: t("auditLog.empty") }}
            pagination={{
              current: page,
              pageSize: PAGE_SIZE,
              total,
              hideOnSinglePage: true,
              showSizeChanger: false,
              onChange: (nextPage) => setPage(nextPage),
              showTotal: (count, range) =>
                t("auditLog.showTotal", { from: range[0], to: range[1], total: count }),
            }}
          />
        </div>
      </PageShell>
    </PageTransition>
  );
};

export default AuditLogPage;
