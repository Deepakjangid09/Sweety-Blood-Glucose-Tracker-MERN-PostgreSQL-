import { Calendar } from 'lucide-react';
import { formatDateRange, formatDisplayDate, getTodayDateString } from '../utils/date.js';

function ReportStatsCard({ title, rangeLabel, report, emptyMessage, children }) {
  const hasData = report && report.count > 0;

  return (
    <article className="card">
      <div className="report-card-header">
        <div>
          <h3 className="report-card-title">{title}</h3>
          <div className="report-card-range">{rangeLabel}</div>
        </div>
        <span className="badge badge-slot">
          {report?.count ?? 0} {report?.count === 1 ? 'reading' : 'readings'}
        </span>
      </div>

      {!hasData ? (
        <div className="alert-info">{emptyMessage}</div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-box">
              <div className="stat-label">Highest</div>
              <div className="stat-value">
                {report.highest}
                <span className="stat-unit">mg/dl</span>
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Lowest</div>
              <div className="stat-value">
                {report.lowest}
                <span className="stat-unit">mg/dl</span>
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Average</div>
              <div className="stat-value">
                {Number(report.average).toFixed(1)}
                <span className="stat-unit">mg/dl</span>
              </div>
            </div>
            <div className="stat-box">
              <div className="stat-label">Readings</div>
              <div className="stat-value">{report.count}</div>
            </div>
          </div>
          {children}
        </>
      )}
    </article>
  );
}

export function ReportsSection({
  reports,
  selectedDate,
  onDateChange,
  loading,
  today = getTodayDateString(),
}) {
  return (
    <section aria-labelledby="reports-heading">
      <div className="section-header">
        <div>
          <h2 id="reports-heading" className="section-title">
            Glucose Reports
          </h2>
          <p className="section-subtitle">
            Summary for {formatDisplayDate(selectedDate)}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label
            htmlFor="report-date-picker"
            style={{
              fontSize: '0.86rem',
              fontWeight: 600,
              color: 'var(--text-muted)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Calendar size={15} />
            Report date
          </label>
          <input
            id="report-date-picker"
            type="date"
            className="input"
            style={{ width: 'auto' }}
            max={today}
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) onDateChange(e.target.value);
            }}
          />
        </div>
      </div>

      {loading && !reports ? (
        <div className="card">
          <div className="alert-info">Loading reports...</div>
        </div>
      ) : (
        <div className="reports-grid">
          <ReportStatsCard
            title="Daily"
            rangeLabel={
              reports?.daily
                ? formatDisplayDate(reports.daily.startDate)
                : formatDisplayDate(selectedDate)
            }
            report={reports?.daily}
            emptyMessage="No readings recorded for this date."
          >
            {reports?.daily?.readings?.length > 0 && (
              <div className="daily-slots-list">
                {reports.daily.readings.map((item) => (
                  <div key={item.id} className="daily-slot-row">
                    <span>{item.slot}</span>
                    <strong>{item.value} mg/dl</strong>
                  </div>
                ))}
              </div>
            )}
          </ReportStatsCard>

          <ReportStatsCard
            title="Month-to-date"
            rangeLabel={
              reports?.monthToDate
                ? formatDateRange(
                    reports.monthToDate.startDate,
                    reports.monthToDate.endDate
                  )
                : ''
            }
            report={reports?.monthToDate}
            emptyMessage="No readings recorded yet in this month-to-date window."
          />

          <ReportStatsCard
            title="Monthly (Previous Month)"
            rangeLabel={
              reports?.monthly
                ? formatDateRange(
                    reports.monthly.startDate,
                    reports.monthly.endDate
                  )
                : ''
            }
            report={reports?.monthly}
            emptyMessage="No readings recorded during the previous month."
          />
        </div>
      )}
    </section>
  );
}
