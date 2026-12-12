import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDateRange, formatDisplayDate } from '../utils/date.js';

export function GlucoseChart({ monthToDate }) {
  const readings = monthToDate?.readings || [];

  const chartData = readings.map((item) => ({
    label: `${item.date.slice(5)} (${item.slot.split(' ')[0]})`,
    fullDate: formatDisplayDate(item.date),
    slot: item.slot,
    value: item.value,
  }));

  return (
    <section className="card" aria-labelledby="chart-heading">
      <div className="section-header">
        <div>
          <h2 id="chart-heading" className="section-title">
            Month-to-date Glucose Trend
          </h2>
          <p className="section-subtitle">
            {monthToDate
              ? formatDateRange(monthToDate.startDate, monthToDate.endDate)
              : 'Selected month trend'}
          </p>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="alert-info">
          Add readings in this month to see your glucose trend chart.
        </div>
      ) : (
        <div style={{ width: '100%', height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: '#64748b' }}
                interval="preserveStartEnd"
              />
              <YAxis
                domain={[40, 'auto']}
                tick={{ fontSize: 12, fill: '#64748b' }}
                unit=" mg"
              />
              <Tooltip
                formatter={(val) => [`${val} mg/dl`, 'Glucose']}
                labelFormatter={(_label, payload) => {
                  const point = payload?.[0]?.payload;
                  return point ? `${point.fullDate} — ${point.slot}` : '';
                }}
              />
              <ReferenceLine
                y={140}
                stroke="#15803d"
                strokeDasharray="4 4"
                label={{ value: '140', position: 'right', fill: '#15803d', fontSize: 11 }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#0f766e"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#0f766e' }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
