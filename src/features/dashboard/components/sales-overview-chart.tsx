import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDateOnly } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { SalesChartDto } from "@/types/ecommerce";

export function SalesOverviewChart({
  points,
  currency = "IRR",
}: {
  points: SalesChartDto[];
  currency?: string;
}) {
  const { locale, formatNumber } = useI18n();

  const data = useMemo(
    () =>
      points.map((p) => ({
        date: formatDateOnly(p.dateUtc, locale),
        revenue: p.revenue,
        orderCount: p.orderCount,
      })),
    [points, locale],
  );

  if (data.length === 0) {
    return (
      <div className="grid h-64 place-items-center rounded-lg border border-dashed text-sm text-muted-foreground">
        داده‌ای برای نمودار فروش در این بازه ثبت نشده است.
      </div>
    );
  }

  return (
    <div className="h-64 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="salesRevenueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="var(--primary)" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(val: number) => formatNumber(val)}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            axisLine={false}
            tickLine={false}
            width={76}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--popover)",
              borderColor: "var(--border)",
              borderRadius: "var(--radius-md)",
              color: "var(--popover-foreground)",
              fontSize: "12px",
            }}
            formatter={(val, name) => {
              const n = Number(val ?? 0);
              if (name === "revenue") return [`${formatNumber(n)} ${currency}`, "فروش"];
              return [formatNumber(n), "تعداد سفارش"];
            }}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="var(--primary)"
            strokeWidth={2}
            fill="url(#salesRevenueGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
