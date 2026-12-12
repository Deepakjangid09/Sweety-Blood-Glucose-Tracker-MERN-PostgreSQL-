import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getTodayDateString } from '../utils/date.js';
import { Navbar } from '../components/Navbar.jsx';
import { ReportsSection } from '../components/ReportsSection.jsx';
import { GlucoseChart } from '../components/GlucoseChart.jsx';
import { ReadingForm } from '../components/ReadingForm.jsx';
import { ReadingsList } from '../components/ReadingsList.jsx';

export function DashboardPage() {
  const { token } = useAuth();
  const today = getTodayDateString();

  const [selectedDate, setSelectedDate] = useState(today);
  const [reports, setReports] = useState(null);
  const [reportsLoading, setReportsLoading] = useState(true);

  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [readingsLoading, setReadingsLoading] = useState(true);
  const [editingReading, setEditingReading] = useState(null);
  const [pageError, setPageError] = useState('');

  const loadReports = useCallback(
    async (targetDate) => {
      setReportsLoading(true);
      try {
        const data = await api.getReports(token, targetDate);
        setReports(data);
      } catch (err) {
        setPageError(err.message || 'Failed to load reports.');
      } finally {
        setReportsLoading(false);
      }
    },
    [token]
  );

  const loadReadings = useCallback(
    async (page = 1) => {
      setReadingsLoading(true);
      try {
        const data = await api.getReadings(token, { page, limit: 20 });
        setReadings(data.readings);
        setPagination(data.pagination);
      } catch (err) {
        setPageError(err.message || 'Failed to load readings.');
      } finally {
        setReadingsLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    loadReports(selectedDate);
  }, [loadReports, selectedDate]);

  useEffect(() => {
    loadReadings(1);
  }, [loadReadings]);

  const handleSaveReading = async (payload, editingId) => {
    setPageError('');
    if (editingId) {
      await api.updateReading(token, editingId, payload);
      setEditingReading(null);
    } else {
      await api.createReading(token, payload);
    }
    await Promise.all([loadReadings(pagination.page), loadReports(selectedDate)]);
  };

  const handleDeleteReading = async (id) => {
    setPageError('');
    try {
      await api.deleteReading(token, id);
      if (editingReading?.id === id) {
        setEditingReading(null);
      }
      const nextPage =
        readings.length === 1 && pagination.page > 1
          ? pagination.page - 1
          : pagination.page;
      await Promise.all([loadReadings(nextPage), loadReports(selectedDate)]);
    } catch (err) {
      setPageError(err.message || 'Failed to delete reading.');
    }
  };

  return (
    <>
      <Navbar />
      <main className="container dashboard-main">
        {pageError && (
          <div className="alert-error" role="alert">
            {pageError}
          </div>
        )}

        <ReportsSection
          reports={reports}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          loading={reportsLoading}
          today={today}
        />

        <GlucoseChart monthToDate={reports?.monthToDate} />

        <div className="dashboard-split">
          <ReadingForm
            onSubmit={handleSaveReading}
            editingReading={editingReading}
            onCancelEdit={() => setEditingReading(null)}
            existingReadings={readings}
            today={today}
          />

          <ReadingsList
            readings={readings}
            pagination={pagination}
            loading={readingsLoading}
            onEdit={(reading) => setEditingReading(reading)}
            onDelete={handleDeleteReading}
            onPageChange={(nextPage) => loadReadings(nextPage)}
          />
        </div>
      </main>
    </>
  );
}
