import { useQuery } from '@tanstack/react-query';
import { FileSearch, CheckCircle, Clock } from 'lucide-react';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Table from '../../components/ui/Table';

export default function LabTests() {
  const { data: tests, isLoading } = useQuery({
    queryKey: ['patient-lab-tests'],
    queryFn: () => api.get('/api/v1/lab-tests/').then(res => res.data.items || []),
    initialData: []
  });

  const columns = [
    { header: 'Test Name', accessor: 'test_name' },
    { header: 'Date', render: (row) => new Date(row.requested_date || row.created_at).toLocaleDateString() },
    { header: 'Doctor', render: (row) => `Dr. ${row.doctor?.user?.full_name}` },
    { 
      header: 'Status', 
      render: (row) => {
        const s = typeof row.status === 'string' ? row.status.toUpperCase() : row.status;
        return (
          <Badge variant={s === 'COMPLETED' ? 'success' : 'warning'}>
            {s}
          </Badge>
        );
      } 
    },
    { 
      header: 'Result', 
      render: (row) => row.result || <span className="text-gray-400 italic">Pending...</span>
    }
  ];

  return (
    <div className="space-y-6">
      <div className="page-header">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Lab Tests</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
            <FileSearch size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Total Tests</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{tests.length}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-green-100 text-green-600 flex items-center justify-center">
            <CheckCircle size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Completed</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{tests.filter(t => (typeof t.status === 'string' ? t.status.toUpperCase() : t.status) === 'COMPLETED').length}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Pending</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{tests.filter(t => (typeof t.status === 'string' ? t.status.toUpperCase() : t.status) === 'PENDING').length}</p>
          </div>
        </Card>
      </div>

      <Card>
        {isLoading ? (
          <div className="text-center p-8">Loading lab tests...</div>
        ) : (
          <Table 
            columns={columns} 
            data={tests} 
            emptyMessage="No lab tests found." 
          />
        )}
      </Card>
    </div>
  );
}
