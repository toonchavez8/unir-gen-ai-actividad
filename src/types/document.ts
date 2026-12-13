export type DocumentItem = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
};

export type PendingNavigation = { kind: "create" } | { kind: "open"; id: string };
