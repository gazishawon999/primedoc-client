"use client";

import {
  Banknote,
  CalendarCheck2,
  CalendarRange,
  Hourglass,
  RotateCcw,
  Stethoscope,
  TriangleAlert,
  User,
  UserCog,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Reveal from "@/components/shared/Reveal";
import { useAdminStats } from "@/hooks/useAdmin";
import { formatBDTFee } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function formatCount(value) {
  return new Intl.NumberFormat("en-US").format(value ?? 0);
}

// Chart colors keyed by the backend's appointment status values; teal-led
// to match the PrimeDoc identity, with muted amber/grey/rose semantics.
const STATUS_LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  "in-progress": "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

const STATUS_COLORS = {
  pending: "#f59e0b",
  confirmed: "#0d9488",
  "in-progress": "#2dd4bf",
  completed: "#94a3b8",
  cancelled: "#fb7185",
};

const CHART_TOOLTIP_STYLE = {
  backgroundColor: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "12px",
  color: "hsl(var(--foreground))",
  fontSize: "12px",
};

function ChartEmptyState({ children }) {
  return (
    <div className="mt-4 rounded-xl border border-dashed bg-muted/40 px-4 py-10 text-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, subtext }) {
  return (
    <div className="rounded-2xl border bg-card p-5">
      <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-4 text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight">{value}</p>
      {subtext ? <p className="mt-1 text-xs text-muted-foreground">{subtext}</p> : null}
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div aria-busy="true" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <span className="sr-only">Loading platform statistics…</span>
      {Array.from({ length: 8 }).map((_, index) => (
        <Skeleton key={index} className="h-36 rounded-2xl" />
      ))}
    </div>
  );
}

export default function AdminOverview() {
  const { data, isLoading, isError, error, refetch } = useAdminStats();
  const stats = data?.data ?? null;

  const handleRetry = async () => {
    try {
      await refetch();
    } catch {
      toast.error("Could not refresh the statistics. Please try again.");
    }
  };

  const pendingVerifications = stats?.doctorsByStatus?.pending ?? 0;
  const validatedPayments = stats?.validatedPaymentsCount ?? 0;
  const showEmptyNote =
    stats !== null && stats.totalAppointments === 0 && stats.totalDoctors === 0;

  const cards = stats
    ? [
        {
          icon: Users,
          label: "Total Users",
          value: formatCount(stats.totalUsers),
          subtext: `${formatCount(stats.usersByRole?.admin)} admin${stats.usersByRole?.admin === 1 ? "" : "s"}`,
        },
        {
          icon: User,
          label: "Total Patients",
          value: formatCount(stats.usersByRole?.patient),
          subtext: "Registered patient accounts",
        },
        {
          icon: UserCog,
          label: "Total Operators",
          value: formatCount(stats.usersByRole?.operator),
          subtext: "Doctor / clinic provider accounts",
        },
        {
          icon: Stethoscope,
          label: "Total Doctors",
          value: formatCount(stats.totalDoctors),
          subtext: `${formatCount(stats.doctorsByStatus?.verified)} verified`,
        },
        {
          icon: Hourglass,
          label: "Pending Doctor Verification",
          value: formatCount(pendingVerifications),
          subtext: pendingVerifications > 0 ? "Awaiting review" : "All caught up",
        },
        {
          icon: CalendarCheck2,
          label: "Active Appointments",
          value: formatCount(stats.activeAppointments),
          subtext: "Confirmed + in progress",
        },
        {
          icon: CalendarRange,
          label: "Total Appointments",
          value: formatCount(stats.totalAppointments),
          subtext: "Across all statuses",
        },
        {
          icon: Banknote,
          label: "Validated Revenue",
          value: formatBDTFee(stats.validatedRevenueBDT),
          subtext: `${formatCount(validatedPayments)} validated payment${validatedPayments === 1 ? "" : "s"}`,
        },
      ]
    : [];

  // Charts render only statuses/specialties the backend actually counted;
  // zero-count slices are dropped so the donut never misleads.
  const statusChartData = stats
    ? Object.entries(stats.appointmentsByStatus ?? {})
        .filter(([, count]) => count > 0)
        .map(([status, count]) => ({
          status,
          label: STATUS_LABELS[status] ?? status,
          value: count,
          color: STATUS_COLORS[status] ?? "#0d9488",
        }))
    : [];
  const specialtyData = stats?.topSpecialties ?? [];
  const statusChartSummary = statusChartData
    .map((entry) => `${entry.label}: ${entry.value}`)
    .join(", ");

  return (
    <div>
      <Reveal>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">
          Admin dashboard
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Platform overview</h1>
        <p className="mt-2 max-w-2xl text-base text-muted-foreground">
          Live totals across users, doctors, appointments, and validated
          payments — computed from platform data on every load.
        </p>
      </Reveal>

      {isLoading ? (
        <OverviewSkeleton />
      ) : isError ? (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center"
        >
          <TriangleAlert className="mx-auto size-10 text-destructive" aria-hidden="true" />
          <h2 className="mt-4 font-semibold">Could not load platform statistics</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {error?.response?.data?.message ||
              "We could not load the overview right now. Please try again."}
          </p>
          <Button variant="outline" className="mt-5" onClick={handleRetry}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
              <StatCard key={card.label} {...card} />
            ))}
          </div>
          <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
            <section
              aria-labelledby="admin-appointment-status-heading"
              className="rounded-2xl border bg-card p-5 sm:p-6"
            >
              <h2 id="admin-appointment-status-heading" className="font-semibold">
                Appointment Status Distribution
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Share of all appointments by their current status.
              </p>
              {statusChartData.length ? (
                <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
                  <div
                    className="h-56 w-full max-w-64 shrink-0"
                    role="img"
                    aria-label={`Appointment status distribution: ${statusChartSummary}`}
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={statusChartData}
                          dataKey="value"
                          nameKey="label"
                          innerRadius="62%"
                          outerRadius="92%"
                          paddingAngle={2}
                          strokeWidth={0}
                          isAnimationActive={false}
                        >
                          {statusChartData.map((entry) => (
                            <Cell key={entry.status} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={CHART_TOOLTIP_STYLE}
                          formatter={(value, name) => [
                            `${formatCount(value)} appointment${value === 1 ? "" : "s"}`,
                            name,
                          ]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="w-full flex-1 space-y-2 text-sm">
                    {statusChartData.map((entry) => (
                      <li key={entry.status} className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="size-2.5 rounded-full"
                            style={{ backgroundColor: entry.color }}
                            aria-hidden="true"
                          />
                          {entry.label}
                        </span>
                        <span className="font-semibold">{formatCount(entry.value)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <ChartEmptyState>
                  No appointment data yet — the distribution will appear once patients book.
                </ChartEmptyState>
              )}
            </section>

            <section
              aria-labelledby="admin-top-specialties-heading"
              className="rounded-2xl border bg-card p-5 sm:p-6"
            >
              <h2 id="admin-top-specialties-heading" className="font-semibold">
                Top Doctor Specialties
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Specialties by number of appointments booked.
              </p>
              {specialtyData.length ? (
                <div
                  className="mt-4"
                  style={{ height: Math.max(160, specialtyData.length * 44) }}
                  role="img"
                  aria-label={`Top specialties by appointments: ${specialtyData
                    .map((s) => `${s.specialization}: ${s.count}`)
                    .join(", ")}`}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={specialtyData}
                      layout="vertical"
                      margin={{ top: 0, right: 12, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="specialization"
                        width={112}
                        tick={{ fontSize: 12, fill: "hsl(var(--foreground))" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={CHART_TOOLTIP_STYLE}
                        cursor={{ fill: "hsl(var(--muted))", opacity: 0.5 }}
                        formatter={(value) => [
                          `${formatCount(value)} appointment${value === 1 ? "" : "s"}`,
                          "Appointments",
                        ]}
                      />
                      <Bar
                        dataKey="count"
                        name="Appointments"
                        fill="#0d9488"
                        radius={[0, 8, 8, 0]}
                        barSize={18}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <ChartEmptyState>
                  No specialty data yet — specialties will appear once appointments are booked.
                </ChartEmptyState>
              )}
            </section>
          </div>
          {showEmptyNote ? (
            <p className="mt-6 rounded-2xl border border-dashed bg-muted/40 px-6 py-5 text-center text-sm text-muted-foreground">
              No doctors or appointments yet — these statistics will populate
              as providers join and patients book.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
