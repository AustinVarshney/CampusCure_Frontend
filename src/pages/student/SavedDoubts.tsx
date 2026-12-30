/**
 * The doubts a student has saved for later (CC-21).
 *
 * Ordered by when they saved it, not when it was posted, so the page reads as
 * "what I put here" rather than as another feed.
 */

import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { DOUBT_STATUS } from "@/lib/statusStyles";
import { Badge, PageHeader, PageShell } from "@/components/app/PageShell";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Empty, Spin, Tag } from "antd";
import { BookOutlined, EyeOutlined, MessageOutlined } from "@ant-design/icons";
import { Bookmark } from "lucide-react";
import { getBookmarkedDoubts } from "@/api/student";
import { BookmarkButton } from "@/components/bookmarks/BookmarkButton";
import { TagChipList } from "@/components/tags/TagChip";
import { stripCodeBlocks } from "@/lib/codeBlocks";
import { useClientPagination } from "@/hooks/useClientPagination";
import PaginationControls from "@/components/app/PaginationControls";
import type { Doubt } from "@/types";


const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export const SavedDoubts = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: doubts = [], isLoading } = useQuery({
    queryKey: ["bookmarked-doubts"],
    queryFn: getBookmarkedDoubts,
  });
  const pagination = useClientPagination(doubts);

  /**
   * Unsaving from this page should remove the card, not leave an unfilled
   * bookmark sitting in a list of saved things.
   */
  const handleChange = (doubtId: string, bookmarked: boolean) => {
    if (bookmarked) return;
    queryClient.setQueryData<Doubt[]>(["bookmarked-doubts"], (current) =>
      (current ?? []).filter((doubt) => doubt.id !== doubtId),
    );
  };

  return (
    <PageShell>
      <PageHeader
        icon={<BookOutlined />}
        title={t("saved.title")}
        description={t("saved.description")}
      />

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Spin />
        </div>
      ) : doubts.length === 0 ? (
        <div className="py-16">
          <Empty
            image={
              <Bookmark className="mx-auto h-10 w-10 text-muted-foreground" />
            }
            description={
              <div className="space-y-1">
                <p className="text-base font-medium text-foreground">
                  {t("saved.emptyTitle")}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t("saved.emptyDesc")}
                </p>
              </div>
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          {pagination.items.map((doubt, index) => (
            <motion.div
              key={doubt.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => navigate(`/student/doubts/${doubt.id}`)}
              className="bg-card rounded-2xl border p-5 cursor-pointer transition hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground text-base">
                    {doubt.title}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                    {stripCodeBlocks(doubt.description)}
                  </p>
                  <div className="flex gap-1.5 mt-2 flex-wrap">
                    <Badge tone="escalate">{doubt.subject}</Badge>
                    <Tag>{t("saved.sem", { semester: doubt.semester })}</Tag>
                    <TagChipList
                      labels={doubt.labels}
                      labelsNormalized={doubt.labelsNormalized}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={DOUBT_STATUS[doubt.status]?.tone ?? "neutral"}>{DOUBT_STATUS[doubt.status]?.label ?? doubt.status}</Badge>
                  <BookmarkButton
                    doubtId={doubt.id}
                    bookmarked
                    onChange={(next) => handleChange(doubt.id, next)}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <MessageOutlined /> {t("saved.answers", { count: doubt.answerCount })}
                </span>
                <span className="flex items-center gap-1">
                  <EyeOutlined /> {t("saved.views", { count: doubt.views })}
                </span>
                <span>{t("saved.by", { name: doubt.postedBy.name || doubt.postedBy.userID })}</span>
                {doubt.savedAt && <span>{t("saved.savedOn", { date: formatDate(doubt.savedAt) })}</span>}
              </div>
            </motion.div>
          ))}
          <PaginationControls
            currentPage={pagination.currentPage}
            total={pagination.total}
            onChange={pagination.setPage}
          />
        </div>
      )}
    </PageShell>
  );
};

export default SavedDoubts;
