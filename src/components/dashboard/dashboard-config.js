import {
  CalendarClock,
  CreditCard,
  History,
  LayoutDashboard,
} from "lucide-react";

// Sidebar navigation per role. Patient links anchor to the overview
// sections until dedicated sub-pages land in later phases.
export const DASHBOARD_NAV = {
  patient: [
    { label: "Overview", href: "/dashboard/patient", icon: LayoutDashboard, exact: true },
    { label: "Upcoming", href: "/dashboard/patient#upcoming", icon: CalendarClock },
    { label: "History", href: "/dashboard/patient#history", icon: History },
    { label: "Payments", href: "/dashboard/patient#payments", icon: CreditCard },
  ],
  operator: [
    { label: "Overview", href: "/dashboard/operator", icon: LayoutDashboard, exact: true },
  ],
  admin: [
    { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard, exact: true },
  ],
};
