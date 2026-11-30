/**
 * Kinds, statuses, fields and the rules used to sort a link.
 * Values match the Postgres enums in supabase/migrations/0003_jobs_and_resources.sql.
 */

// ---------------------------------------------------------------------------
// Kinds
// ---------------------------------------------------------------------------

/** Where a link lives: Jobs, Resources, or the Unsorted tray on Today. */
export const KINDS = ["job", "resource", "unsorted"] as const;
export type Kind = (typeof KINDS)[number];

/** What a person can pick when adding or sorting a link. "both" saves a Job and a Resource. */
export const KIND_CHOICES = ["auto", "job", "resource", "both"] as const;
export type KindChoice = (typeof KIND_CHOICES)[number];

export const kindLabels: Record<Kind, string> = {
  job: "Job",
  resource: "Resource",
  unsorted: "Unsorted",
};

export const kindChoiceLabels: Record<KindChoice, string> = {
  auto: "Auto",
  job: "Job",
  resource: "Resource",
  both: "Both",
};

// ---------------------------------------------------------------------------
// Jobs
// ---------------------------------------------------------------------------

export const JOB_STATUSES = ["to_apply", "applied", "interviewing", "offer", "rejected", "withdrawn", "ghosted"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const jobStatusLabels: Record<JobStatus, string> = {
  to_apply: "To apply",
  applied: "Applied",
  interviewing: "Interviewing",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
  ghosted: "Ghosted",
};

/** Statuses that are still in play. Each one is a column on the board. */
export const openJobStatuses: JobStatus[] = ["to_apply", "applied", "interviewing", "offer"];

/** Finished statuses. They share one "Closed" column and get no reminders. */
export const closedJobStatuses: JobStatus[] = ["rejected", "withdrawn", "ghosted"];

export const WORK_MODES = ["onsite", "hybrid", "remote"] as const;
export type WorkMode = (typeof WORK_MODES)[number];
export const workModeLabels: Record<WorkMode, string> = { onsite: "On-site", hybrid: "Hybrid", remote: "Remote" };

export const PRIORITIES = ["high", "medium", "low"] as const;
export type Priority = (typeof PRIORITIES)[number];
export const priorityLabels: Record<Priority, string> = { high: "High", medium: "Medium", low: "Low" };

/** Job views. List suits phones, Board suits tablets and laptops, Table suits scanning many rows. */
export const JOB_VIEWS = ["list", "board", "table"] as const;
export type JobView = (typeof JOB_VIEWS)[number];
export const jobViewLabels: Record<JobView, string> = { list: "List", board: "Board", table: "Table" };

// ---------------------------------------------------------------------------
// Resources
// ---------------------------------------------------------------------------

export const RESOURCE_STATUSES = ["todo", "in_progress", "done"] as const;
export type ResourceStatus = (typeof RESOURCE_STATUSES)[number];

export const resourceStatusLabels: Record<ResourceStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

/**
 * Boards every new workspace starts with. Keep in sync with
 * create_starter_boards() in supabase/migrations/0003_jobs_and_resources.sql.
 */
export const starterBoards = [
  { name: "Certifications", autoKey: "certification" },
  { name: "Projects", autoKey: "project" },
  { name: "Meetups & events", autoKey: "meetup" },
  { name: "Reading", autoKey: "reading" },
] as const;
export type BoardKey = (typeof starterBoards)[number]["autoKey"];

// ---------------------------------------------------------------------------
// Classifier rules
// ---------------------------------------------------------------------------

/**
 * `hosts` match the end of the hostname ("lever.co" matches "jobs.lever.co").
 * A host may carry a path prefix ("linkedin.com/jobs").
 * `paths` match anywhere in the path or query, case-insensitive.
 */
export type LinkRule = { hosts: readonly string[]; paths: readonly string[] };

/** Job boards and applicant tracking systems. */
export const jobRule: LinkRule = {
  hosts: [
    "linkedin.com/jobs", "lever.co", "greenhouse.io", "workday.com", "myworkdayjobs.com", "smartrecruiters.com",
    "ashbyhq.com", "naukri.com", "indeed.com", "indeed.co.in", "instahyre.com", "wellfound.com", "angel.co",
    "foundit.in", "hirist.tech", "cutshort.io", "iimjobs.com", "glassdoor.com", "glassdoor.co.in", "workable.com",
    "breezy.hr", "recruitee.com", "jobvite.com", "icims.com", "taleo.net", "successfactors.com", "keka.com/careers",
    "darwinbox.in", "zohorecruit.com", "zohorecruit.in",
  ],
  paths: ["/jobs/", "/job/", "/careers/", "/career/", "/openings", "/vacancies", "/positions/", "jobid", "job_id", "currentjobid"],
};

/**
 * Social posts. One post can hold a job opening and a resource, so these
 * land in the Unsorted tray and the person picks Job, Resource or Both.
 */
export const mixedRule: LinkRule = {
  hosts: [
    "linkedin.com/posts", "linkedin.com/feed", "lnkd.in", "x.com", "twitter.com", "facebook.com",
    "fb.com", "instagram.com", "threads.net", "t.me", "chat.whatsapp.com", "reddit.com",
  ],
  paths: [],
};

/** Resource links that suggest one of the starter boards. First match wins. */
export const boardRules: { board: BoardKey; rule: LinkRule }[] = [
  {
    board: "meetup",
    rule: {
      hosts: ["linkedin.com/events", "meetup.com", "lu.ma", "luma.com", "eventbrite.com", "eventbrite.co.uk", "konfhub.com", "allevents.in", "hasgeek.com", "gdg.community.dev", "commudle.com"],
      paths: ["/events/", "/event/", "meetup", "webinar", "hackathon"],
    },
  },
  {
    board: "certification",
    rule: {
      hosts: ["linkedin.com/learning", "coursera.org", "udemy.com", "edx.org", "udacity.com", "credly.com", "learn.microsoft.com", "skillshop.withgoogle.com", "cloudskillsboost.google", "aws.amazon.com/certification", "nptel.ac.in", "swayam.gov.in", "simplilearn.com", "greatlearning.in"],
      paths: ["/certification", "/certificate", "/course", "/learn/", "/specializations/", "/professional-certificates/"],
    },
  },
  {
    board: "project",
    rule: {
      hosts: ["github.com", "gitlab.com", "kaggle.com", "devpost.com", "huggingface.co", "replit.com", "codesandbox.io", "unstop.com"],
      paths: ["/competitions/", "/challenge", "/project"],
    },
  },
  {
    board: "reading",
    rule: {
      hosts: ["linkedin.com/pulse", "medium.com", "substack.com", "dev.to", "hashnode.dev", "hbr.org", "lennysnewsletter.com"],
      paths: ["/blog/", "/article"],
    },
  },
];

/** Words in a page title that point to a job opening. */
export const jobTitlePattern = /\b(hiring|job opening|we're hiring|vacancy|internship|apply now)\b/i;

// ---------------------------------------------------------------------------
// Reminders and limits
// ---------------------------------------------------------------------------

/** Reminder and agenda rules. */
export const reminderRules = {
  /** The Today page lists deadlines and follow-ups within this many days. */
  agendaWindowDays: 7,
  /** The daily email lists deadlines and follow-ups within this many days. */
  digestWindowDays: 3,
  /** Overdue items keep showing for this many days, then drop off. */
  overdueGraceDays: 14,
  /** Unsorted links older than this are nudged in the email. */
  unsortedAfterDays: 2,
  /** Cap each email section so it stays short. */
  maxItemsPerSection: 10,
  /** Default send time (hour, 24h) and time zone for new users. */
  defaultHour: 21,
  defaultTimezone: "Asia/Kolkata",
} as const;

/** Link preview fetching. */
export const previewRules = {
  timeoutMs: 6000,
  maxBytes: 1_000_000,
  userAgent: "Mozilla/5.0 (compatible; GoalSeekBot/1.0; +link preview)",
} as const;

/** Field length limits shared by forms and the capture API. */
export const limits = {
  url: 2048,
  title: 300,
  notes: 5000,
  jdText: 50000,
  resumeVersion: 120,
  shortText: 120,
  contact: 300,
  nextStep: 300,
  workspaceName: 80,
  boardName: 60,
  apiKeyName: 60,
} as const;
