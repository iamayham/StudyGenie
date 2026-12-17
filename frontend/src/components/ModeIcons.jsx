const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

export const SummaryIcon = ({ className = "h-5 w-5" }) => (
  <svg {...base} className={className}>
    <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z" />
    <path d="M14 3v5h5M9 13h6M9 17h6M9 9h2" />
  </svg>
);

export const QuizIcon = ({ className = "h-5 w-5" }) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2" />
    <path d="M12 17h.01" />
  </svg>
);

export const ExplainIcon = ({ className = "h-5 w-5" }) => (
  <svg {...base} className={className}>
    <path d="M9 18h6M10 21h4" />
    <path d="M12 3a6 6 0 00-3.6 10.8c.6.5 1 1.2 1.1 2V16h5v-.2c.1-.8.5-1.5 1.1-2A6 6 0 0012 3z" />
  </svg>
);

export const ChatIcon = ({ className = "h-5 w-5" }) => (
  <svg {...base} className={className}>
    <path d="M21 12a8.5 8.5 0 01-12.4 7.5L3 21l1.5-5.2A8.5 8.5 0 1121 12z" />
    <path d="M8.5 10.5h7M8.5 13.5h4.5" />
  </svg>
);

export const SendIcon = ({ className = "h-5 w-5" }) => (
  <svg {...base} className={className}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export const MenuIcon = ({ className = "h-5 w-5" }) => (
  <svg {...base} className={className}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

export const PencilIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <path d="M4 20h4L19 9a2.8 2.8 0 00-4-4L4 16v4z" />
  </svg>
);

export const TrashIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </svg>
);

export const CopyIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg {...base} className={className}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V5a2 2 0 012-2h8" />
  </svg>
);

export const CheckIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg {...base} className={className}>
    <path d="M5 12l5 5L20 7" />
  </svg>
);

export const PlusIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const MODE_ICONS = {
  summary: SummaryIcon,
  quiz: QuizIcon,
  explain: ExplainIcon,
  chat: ChatIcon,
};
