import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { parseApiDate } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";

type SessionsChartProps = {
  createdDates: string[];
  days?: number;
};

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function SessionsChart({ createdDates, days = 7 }: SessionsChartProps) {
  const { t, locale, formatNumber } = useI18n();

  const buckets = useMemo(() => {
    const today = startOfDay(new Date());
    const dayFormatter = new Intl.DateTimeFormat(
      locale === "fa" ? "fa-IR-u-ca-persian" : "en-US",
      { month: "short", day: "numeric" },
    );

    const list = Array.from({ length: days }, (_, index) => {
      const date = new Date(today);
      date.setDate(today.getDate() - (days - 1 - index));
      return {
        key: `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`,
        label: dayFormatter.format(date),
        count: 0,
      };
    });

    const byKey = new Map(list.map((b) => [b.key, b]));
    for (const raw of createdDates) {
      const parsed = parseApiDate(raw);
      if (Number.isNaN(parsed.getTime())) continue;
      const d = startOfDay(parsed);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const bucket = byKey.get(key);
      if (bucket) bucket.count += 1;
    }

    return list;
  }, [createdDates, days, locale]);

  const totalInRange = buckets.reduce((sum, b) => sum + b.count, 0);

  if (totalInRange === 0) {
    return (
      <div className="grid h-52 place-items-center rounded-lg border border-dashed text-sm text-muted-foreground">
        {t("dashboard.chart.empty")}
      </div>
    );
  }

  return (
    <div className="h-56 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={buckets} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tickFormatter={(val: number) => formatNumber(val)}
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.45 }}
            contentStyle={{
              backgroundColor: "var(--popover)",
              borderColor: "var(--border)",
              borderRadius: "var(--radius-md)",
              color: "var(--popover-foreground)",
              fontSize: "12px",
            }}
            formatter={(value) => [
              formatNumber(Number(value ?? 0)),
              t("dashboard.chart.sessionsCount"),
            ]}
          />
          <Bar
            dataKey="count"
            fill="var(--primary)"
            radius={[6, 6, 0, 0]}
            maxBarSize={38}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
