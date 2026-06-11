import { useQuery } from '@tanstack/react-query';
import { Pill, FileDown } from 'lucide-react';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

export default function Prescriptions() {
  const { data: prescriptions, isLoading } = useQuery({
    queryKey: ['patient-prescriptions'],
    queryFn: () => api.get('/api/v1/prescriptions/').then(res => res.data?.items ?? []),
    initialData: []
  });

  return (
    <div className="space-y-6">
      <div className="page-header">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Prescriptions</h1>
      </div>

      {isLoading ? (
        <div className="text-center p-8">Loading prescriptions...</div>
      ) : prescriptions.length === 0 ? (
        <Card className="text-center py-16">
          <Pill size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">No Prescriptions Found</h3>
          <p className="text-gray-500 mt-2">You don't have any active or past prescriptions.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {prescriptions.map((px) => (
            <Card key={px.id}>
              <div className="flex justify-between items-start border-b border-gray-100 dark:border-white/5 pb-4 mb-4">
                <div>
                  <h3 className="font-semibold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                    Prescription #{String(px.id).padStart(6, '0')}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">Date: {new Date(px.created_at).toLocaleDateString()}</p>
                  <p className="text-sm text-gray-500">Dr. {px.doctor?.user?.full_name}</p>
                </div>
                {px.pdf_url && (
                  <Button variant="secondary" className="flex items-center gap-2 text-sm" onClick={() => window.open(px.pdf_url)}>
                    <FileDown size={16} /> Download PDF
                  </Button>
                )}
              </div>
              <div className="space-y-4">
                {px.medications.map((med, i) => (
                  <div key={i} className="bg-surface-secondary dark:bg-dark-surface p-4 rounded-xl border border-gray-100 dark:border-white/5 flex flex-col md:flex-row justify-between md:items-center gap-4">
                    <div>
                      <h4 className="font-semibold text-gray-900 dark:text-white">{med.medicine_name}</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{med.dosage} - {med.frequency}</p>
                    </div>
                    <div className="text-sm bg-white dark:bg-white/5 px-3 py-1.5 rounded-lg border border-gray-100 dark:border-transparent font-medium text-primary-600 dark:text-primary-400">
                      Duration: {med.duration_days} days
                    </div>
                  </div>
                ))}
              </div>
              {(px.instructions || px.notes) && (
                <div className="mt-4 pt-4 border-t border-gray-100 dark:border-white/5 text-sm text-gray-600 dark:text-gray-300">
                  <span className="font-semibold text-gray-900 dark:text-white">Doctor's Notes:</span> {px.instructions || px.notes}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
