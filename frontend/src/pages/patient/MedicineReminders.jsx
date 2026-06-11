import { useQuery } from '@tanstack/react-query';
import { Bell, Clock, CheckCircle } from 'lucide-react';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';

export default function MedicineReminders() {
  const { data: reminders, isLoading } = useQuery({
    queryKey: ['patient-medicine-reminders'],
    queryFn: () => api.get('/api/v1/reminders/').then(res => res.data),
    initialData: []
  });

  return (
    <div className="space-y-6">
      <div className="page-header">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Medicine Reminders</h1>
      </div>

      {isLoading ? (
        <div className="text-center p-8">Loading reminders...</div>
      ) : reminders.length === 0 ? (
        <Card className="text-center py-16">
          <Bell size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">No Reminders</h3>
          <p className="text-gray-500 mt-2">You don't have any active medicine reminders.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reminders.map((reminder) => (
            <Card key={reminder.id} className="border-l-4 border-l-accent-500 flex justify-between items-center">
              <div className="flex gap-4 items-center">
                <div className="w-12 h-12 rounded-xl bg-accent-100 text-accent-600 flex items-center justify-center">
                  <Clock size={24} />
                </div>
                <div>
                  <h3 className="font-semibold text-lg text-gray-900 dark:text-white">{reminder.medicine_name}</h3>
                  <p className="text-sm text-gray-500">{reminder.dosage} • Every {reminder.frequency_hours} hours</p>
                </div>
              </div>
              <div className="text-right">
                <Badge variant={reminder.is_active ? 'success' : 'neutral'}>
                  {reminder.is_active ? 'Active' : 'Inactive'}
                </Badge>
                <div className="mt-2 text-xs text-gray-500 flex items-center gap-1 justify-end">
                  <CheckCircle size={14} className="text-green-500" /> Mark Taken
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
