import { useQuery } from '@tanstack/react-query';
import { FileText, Download, Calendar } from 'lucide-react';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Table from '../../components/ui/Table';
import Button from '../../components/ui/Button';
export default function MedicalRecords() {
  const { data: records, isLoading } = useQuery({
    queryKey: ['patient-records'],
    queryFn: () => api.get('/api/v1/medical-records/').then(res => res.data?.items ?? []),
    initialData: []
  });

  const columns = [
    { header: 'Date', render: (row) => new Date(row.created_at).toLocaleDateString() },
    { header: 'Title', accessor: 'title' },
    { header: 'Type', render: (row) => <span className="capitalize">{row.record_type.replace('_', ' ')}</span> },
    { header: 'Description', accessor: 'description' },
    { header: 'Doctor', render: (row) => `Dr. ${row.doctor?.user?.full_name || 'Unknown'}` },
    { 
      header: 'Attachment', 
      render: (row) => row.file_url ? (
        <a href={row.file_url} target="_blank" rel="noreferrer" className="text-primary-500 hover:text-primary-600 flex items-center gap-1">
          <Download size={16} /> View
        </a>
      ) : 'None'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="page-header">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Medical Records</h1>
      </div>

      <Card>
        {isLoading ? (
          <div className="text-center p-8">Loading records...</div>
        ) : (
          <Table 
            columns={columns} 
            data={records} 
            emptyMessage="No medical records found." 
          />
        )}
      </Card>
    </div>
  );
}
