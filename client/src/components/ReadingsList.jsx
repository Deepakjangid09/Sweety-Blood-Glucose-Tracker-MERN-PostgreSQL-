import { Pencil, Trash2 } from 'lucide-react';
import { formatDisplayDate } from '../utils/date.js';
import { getGlucoseStatus } from '../utils/validation.js';

export function ReadingsList({
  readings,
  pagination,
  loading,
  onEdit,
  onDelete,
  onPageChange,
}) {
  return (
    <section className="card" aria-labelledby="readings-list-title">
      <div className="section-header">
        <div>
          <h2 id="readings-list-title" className="section-title">
            Your Readings
          </h2>
          <p className="section-subtitle">
            {pagination.total} {pagination.total === 1 ? 'reading' : 'readings'} recorded
          </p>
        </div>
      </div>

      {loading ? (
        <div className="alert-info">Loading readings...</div>
      ) : readings.length === 0 ? (
        <div className="alert-info">
          No readings logged yet. Add your first blood glucose reading using the form.
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table className="readings-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time slot</th>
                  <th>Value</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {readings.map((reading) => {
                  const status = getGlucoseStatus(reading.value);
                  return (
                    <tr key={reading.id}>
                      <td>{formatDisplayDate(reading.date)}</td>
                      <td>
                        <span className="badge badge-slot">{reading.slot}</span>
                      </td>
                      <td>
                        <strong>{reading.value}</strong> mg/dl
                      </td>
                      <td>
                        <span className={`badge ${status.className}`}>
                          {status.label}
                        </span>
                      </td>
                      <td>
                        <div className="readings-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            aria-label={`Edit ${reading.slot} reading on ${reading.date}`}
                            onClick={() => onEdit(reading)}
                          >
                            <Pencil size={15} />
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-ghost btn-sm"
                            aria-label={`Delete ${reading.slot} reading on ${reading.date}`}
                            onClick={() => onDelete(reading.id)}
                          >
                            <Trash2 size={15} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="pagination">
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page <= 1}
                  onClick={() => onPageChange(pagination.page - 1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => onPageChange(pagination.page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
