import {
  Building2,
  CalendarClock,
  CalendarRange,
  CreditCard,
  LayoutDashboard,
  ListChecks,
  ReceiptText,
  Stethoscope,
  UserRound,
  Users,
} from "lucide-react";

// Sidebar navigation per role. Patient section anchors still target the
// overview sections; the full list lives at its own route.
export const DASHBOARD_NAV = {
  patient: [
    { label: "Overview", href: "/dashboard/patient", icon: LayoutDashboard, exact: true },
    { label: "All appointments", href: "/dashboard/patient/appointments", icon: ListChecks },
    { label: "Upcoming", href: "/dashboard/patient#upcoming", icon: CalendarClock },
    { label: "Payments", href: "/dashboard/patient#payments", icon: CreditCard },
    { label: "Profile", href: "/profile", icon: UserRound },
  ],
  operator: [
    { label: "Overview", href: "/dashboard/operator", icon: LayoutDashboard, exact: true },
    { label: "Appointments", href: "/dashboard/operator/appointments", icon: ListChecks },
    { label: "Slots", href: "/dashboard/operator/slots", icon: CalendarRange },
    { label: "Profile", href: "/profile", icon: UserRound },
  ],
  admin: [
    { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard, exact: true },
    { label: "Doctors", href: "/dashboard/admin/doctors", icon: Stethoscope },
    { label: "Appointments", href: "/dashboard/admin/appointments", icon: CalendarClock },
    { label: "Departments", href: "/dashboard/admin/departments", icon: Building2 },
    { label: "Users", href: "/dashboard/admin/users", icon: Users },
    { label: "Transactions", href: "/dashboard/admin/transactions", icon: ReceiptText },
    { label: "Profile", href: "/profile", icon: UserRound },
  ],
};
