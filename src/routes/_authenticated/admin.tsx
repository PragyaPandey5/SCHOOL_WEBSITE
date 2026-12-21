import { createFileRoute } from "@tanstack/react-router";
import { AdminCms } from "@/components/AdminCms";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard | Holy Faith School Champawat" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminCms,
});
