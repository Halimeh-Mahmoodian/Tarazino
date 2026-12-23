"use client";
import { useId } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { money, type Currency, type Series } from "@/lib/shared";
import { fa } from "@/lib/calendar";
export function Chart({
  data,
  c,
  kind,
  label,
}: {
  data: Series[];
  c: Currency;
  kind: "area" | "bar" | "line";
  label: string;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const units = c === "RIAL" ? 1 : 10;
  const tick = (n: number) => {
    const x = n / units;
    return Math.abs(x) >= 1000000
      ? `${fa.format(Math.round(x / 100000) / 10)} م`
      : Math.abs(x) >= 1000
        ? `${fa.format(Math.round(x / 1000))} ه ‍`
        : fa.format(x);
  };
  const axis = (
    <>
      <CartesianGrid
        stroke="var(--line)"
        strokeDasharray="4 4"
        vertical={false}
      />
      <XAxis
        dataKey="label"
        tickLine={false}
        axisLine={false}
        interval="preserveStartEnd"
        minTickGap={15}
        tickMargin={10}
        angle={-40}
        textAnchor="end"
        height={48}
        tick={{ fontSize: 11, fill: "var(--muted)" }}
      />
      <YAxis
        tickLine={false}
        axisLine={false}
        tickFormatter={tick}
        width={43}
        tick={{ fontSize: 10, fill: "var(--muted)" }}
      />
      <Tooltip
        formatter={(v: number, n: string) => [money(v, c), n]}
        contentStyle={{
          background: "var(--surface)",
          border: "1px solid var(--line)",
          borderRadius: 12,
          color: "var(--text)",
          direction: "rtl",
          fontSize: 12,
        }}
        cursor={{ fill: "var(--green-soft)", opacity: 0.4 }}
      />
    </>
  );
  return (
    <div className="chart" dir="ltr" role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        {kind === "area" ? (
          <AreaChart
            data={data}
            margin={{ top: 10, right: 15, bottom: 8, left: 0 }}
          >
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--accent)"
                  stopOpacity={0.36}
                />
                <stop
                  offset="100%"
                  stopColor="var(--accent)"
                  stopOpacity={0.03}
                />
              </linearGradient>
            </defs>
            {axis.props.children}
            <Area
              type="monotone"
              dataKey="income"
              name="درآمد"
              stroke="var(--accent)"
              fill={`url(#${id})`}
              strokeWidth={2}
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="expense"
              name="هزینه"
              stroke="var(--chart-secondary)"
              fill="var(--chart-secondary)"
              fillOpacity={0.13}
              strokeWidth={2}
              isAnimationActive={false}
            />
          </AreaChart>
        ) : kind === "line" ? (
          <LineChart
            data={data}
            margin={{ top: 10, right: 15, bottom: 8, left: 0 }}
          >
            {axis.props.children}
            <Line
              type="monotone"
              dataKey="balance"
              name="مانده"
              stroke="var(--accent)"
              strokeWidth={3}
              dot={{
                r: 4,
                fill: "var(--accent)",
                stroke: "var(--surface)",
                strokeWidth: 2,
              }}
              isAnimationActive={false}
            />
          </LineChart>
        ) : (
          <BarChart
            data={data}
            barGap={4}
            margin={{ top: 10, right: 12, bottom: 8, left: 0 }}
          >
            {axis.props.children}
            <Bar
              dataKey="income"
              name="درآمد"
              fill="var(--accent)"
              maxBarSize={18}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
            <Bar
              dataKey="expense"
              name="هزینه"
              fill="var(--chart-secondary)"
              maxBarSize={18}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
export function Legend() {
  return (
    <span className="legend">
      <span>
        <i />
        درآمد
      </span>
      <span>
        <i />
        هزینه
      </span>
    </span>
  );
}
