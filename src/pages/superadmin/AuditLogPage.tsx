import { getAuditLog, type AuditLogEntry } from "@/api/admin";
import PageTransition from "@/components/animated/PageTransition";
import { PageHeader, PageShell } from "@/components/app/PageShell";
import { AuditOutlined, ReloadOutlined } from "@ant-design/icons";
import { Alert, Button, Input, Table, Tag, message } from "antd";
import type { TableColumnsType } from "antd";
import { useCallback, useEffect, useState } from "react";

const PAGE_SIZE = 25;

const AuditLogPage = () => {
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
        cause instanceof Error ? cause.message : "Failed to fetch audit log";
      setError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void loadPage();
  }, [loadPage]);

  const columns: TableColumnsType<AuditLogEntry> = [
    {
      title: "Time",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 180,
      render: (value: string) => new Date(value).toLocaleString(),
    },
    {
      title: "Actor",
      key: "actor",
      width: 180,
      render: (_value, record) => (
        <div>
          <div>{record.actorLabel || record.actorId || "System"}</div>
          {record.actorRole && (
            <div className="text-xs text-muted-foreground">{record.actorRole}</div>
          )}
        </div>
      ),
    },
    {
      title: "Action",
      dataIndex: "action",
      key: "action",
      width: 190,
      render: (value: string) => <Tag>{value}</Tag>,
    },
    {
      title: "Target",
      key: "target",
      width: 200,
      render: (_value, record) =>
        `${record.targetType}${record.targetId ? ` · ${record.targetId}` : ""}`,
    },
    {
      title: "Summary",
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
          title="Audit Log"
          description="Search the append-only record of privileged and administrative actions."
          actions={
            <Button icon={<ReloadOutlined />} onClick={() => void loadPage()} loading={loading}>
              Refresh
            </Button>
          }
        />

        <div className="flex flex-wrap gap-3">
          <Input.Search
            aria-label="Search audit log"
            placeholder="Search action, actor, target, or summary"
            value={searchInput}
            onChange={(event) => {
              const value = event.target.value;
              setSearchInput(value);
              if (!value) applySearch("");
            }}
            onSearch={applySearch}
            allowClear
            className="w-full max-w-xl"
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
            locale={{ emptyText: "No audit events match this search." }}
            pagination={{
              current: page,
              pageSize: PAGE_SIZE,
              total,
              hideOnSinglePage: true,
              showSizeChanger: false,
              onChange: (nextPage) => setPage(nextPage),
              showTotal: (count, range) => `${range[0]}-${range[1]} of ${count} events`,
            }}
          />
        </div>
      </PageShell>
    </PageTransition>
  );
};

export default AuditLogPage;
