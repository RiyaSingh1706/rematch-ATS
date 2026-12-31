import { Link } from "react-router";
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const ROW = 34;
const BAR = 18;

function RowLabel({ x, y, payload, rows, width }) {
  const row = rows[payload.index];
  const text = (
    <text x={x - width + 8} y={y} dy="0.35em" className={`fill-ink ${row.isMain ? "font-medium" : ""} ${row.to ? "hover:underline" : ""}`}>
      {row.label}
    </text>
  );
  return row.to ? <Link to={row.to}>{text}</Link> : text;
}

function Hint({ active, payload, format }) {
  if (!active || !payload?.length) return null;
  const { label, value, note } = payload[0].payload;
  return (
    <div className="max-w-64 rounded-lg border border-line bg-surface px-3 py-2 shadow-lg shadow-black/10">
      <p className="font-medium">
        {label}: <span className="tabular-nums">{format(value)}</span>
      </p>
      {note && <p className="text-muted">{note}</p>}
    </div>
  );
}

/**
 * One bar for each row: { label, value, note?, to?, isMain? }. "to" makes the label a link, and when some rows
 * are the main ones, the others step back. "max" is the end of the scale, for shares that go up to 1.
 */
export function HorizontalBars({ title, rows, max, format = String, labelWidth = 150, color = "var(--accent)", quietColor = "var(--control)" }) {
  const hasMain = rows.some(({ isMain }) => isMain);
  const summary = rows.map(({ label, value }) => `${label} ${format(value)}`).join(", ");
  return (
    <div role="group" aria-label={`${title}: ${summary}`}>
      <ResponsiveContainer width="100%" height={rows.length * ROW}>
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 48, bottom: 0, left: 0 }} accessibilityLayer={false}>
          <XAxis type="number" hide domain={[0, max ?? "dataMax"]} />
          <YAxis
            type="category" dataKey="label" width={labelWidth} interval={0} tickLine={false}
            axisLine={{ stroke: "var(--line)" }}
            tick={<RowLabel rows={rows} width={labelWidth} />}
          />
          <Tooltip cursor={{ fill: "var(--hover)" }} content={<Hint format={format} />} />
          <Bar dataKey="value" barSize={BAR} minPointSize={1} radius={[0, 4, 4, 0]} isAnimationActive={false}>
            {rows.map(({ label, isMain }) => (
              <Cell key={label} fill={hasMain && !isMain ? quietColor : color} />
            ))}
            <LabelList dataKey="value" position="right" formatter={format} style={{ fill: "var(--ink)" }} className="tabular-nums" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
