import {
  BellOutlined,
  BookOutlined,
  CheckCircleFilled,
  DashboardOutlined,
  FileTextOutlined,
  QuestionCircleOutlined,
  RobotOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";

export type DemoId =
  | "complaint"
  | "chatbot"
  | "doubt-ai"
  | "raise-doubt"
  | "updates"
  | "dashboard";

export interface DemoSpec {
  id: DemoId;
  label: string;
  shortDesc: string;
  icon: ReactNode;
  accent: string;
  camOffset: [number, number, number];
}

export const HERO_DEMOS: DemoSpec[] = [
  {
    id: "complaint",
    label: "Complaints",
    shortDesc: "Report issues with live tracking",
    icon: <FileTextOutlined />,
    accent: "text-amber-500 bg-amber-500/15",
    camOffset: [2.85, 1.82, 4.35],
  },
  {
    id: "chatbot",
    label: "AI Assistant",
    shortDesc: "Instant context-aware answers",
    icon: <RobotOutlined />,
    accent: "text-cyan-500 bg-cyan-500/15",
    camOffset: [2.55, 1.92, 4.2],
  },
  {
    id: "doubt-ai",
    label: "Doubt Solving",
    shortDesc: "AI-assisted explanations",
    icon: <BookOutlined />,
    accent: "text-violet-500 bg-violet-500/15",
    camOffset: [2.95, 1.88, 4.25],
  },
  {
    id: "raise-doubt",
    label: "Raise a Doubt",
    shortDesc: "Submit directly to faculty",
    icon: <QuestionCircleOutlined />,
    accent: "text-blue-500 bg-blue-500/15",
    camOffset: [2.72, 1.78, 4.35],
  },
  {
    id: "updates",
    label: "Campus Updates",
    shortDesc: "Real-time announcements",
    icon: <BellOutlined />,
    accent: "text-emerald-500 bg-emerald-500/15",
    camOffset: [3.05, 1.9, 4.18],
  },
  {
    id: "dashboard",
    label: "Dashboard",
    shortDesc: "Progress & tracking in one view",
    icon: <DashboardOutlined />,
    accent: "text-sky-500 bg-sky-500/15",
    camOffset: [2.8, 1.95, 4.45],
  },
];

export const HeroDemoPanelContent = ({ id }: { id: DemoId }) => {
  switch (id) {
    case "complaint":
      return (
        <div className="space-y-2">
          <div className="rounded-xl border border-border/70 bg-background/70 p-2.5 text-xs">
            <p className="font-semibold text-foreground">Classroom projector not working</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Room C-204 · Block B</p>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircleFilled /> Submitted
            </span>
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-600 dark:text-amber-300">
              Under Review
            </span>
          </div>
        </div>
      );
    case "chatbot":
      return (
        <div className="space-y-2 text-[11px]">
          <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-primary/15 px-3 py-1.5 font-medium text-foreground">
            How can I check my attendance?
          </div>
          <div className="mr-auto max-w-[92%] rounded-2xl rounded-tl-sm border border-border/70 bg-background/80 px-3 py-2 text-muted-foreground">
            Open <span className="font-semibold text-foreground">Student Dashboard</span> to view
            subject-wise attendance, alerts and recent updates.
          </div>
        </div>
      );
    case "doubt-ai":
      return (
        <div className="space-y-2 text-[11px]">
          <div className="rounded-lg bg-violet-500/10 px-2.5 py-1.5 font-medium text-foreground">
            Q: Explain time complexity of merge sort?
          </div>
          <div className="rounded-lg border border-border/70 bg-background/80 px-2.5 py-2 text-muted-foreground">
            Divides array in half (<span className="font-mono text-foreground">log n</span> levels)
            and merges linearly →{" "}
            <span className="font-mono font-bold text-violet-600 dark:text-violet-300">
              O(n log n)
            </span>
            .
          </div>
        </div>
      );
    case "raise-doubt":
      return (
        <div className="space-y-2 text-[11px]">
          <div className="rounded-lg border border-border/70 bg-background/75 px-2.5 py-2">
            <p className="font-semibold text-foreground">Eigenvalues derivation — Unit 2</p>
            <p className="text-muted-foreground">Sent to Dept. of Mathematics</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircleFilled /> Submitted to Faculty
          </span>
        </div>
      );
    case "updates":
      return (
        <div className="space-y-1.5 text-[11px]">
          <div className="flex items-center gap-2 rounded-lg bg-background/75 px-2.5 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span className="truncate text-foreground">Lab C-204 projector marked Resolved</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-background/75 px-2.5 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
            <span className="truncate text-foreground">Faculty verified your DBMS doubt</span>
          </div>
        </div>
      );
    case "dashboard":
      return (
        <div className="grid grid-cols-3 gap-1.5 text-center">
          {[
            { label: "Attendance", val: "92%", tone: "text-emerald-600 dark:text-emerald-400" },
            { label: "Doubts", val: "14", tone: "text-cyan-600 dark:text-cyan-400" },
            { label: "Active", val: "2", tone: "text-blue-600 dark:text-blue-400" },
          ].map((m) => (
            <div key={m.label} className="rounded-lg border border-border/70 bg-background/80 p-2">
              <div className={`font-display text-sm font-extrabold ${m.tone}`}>{m.val}</div>
              <div className="text-[10px] text-muted-foreground">{m.label}</div>
            </div>
          ))}
        </div>
      );
  }
};
