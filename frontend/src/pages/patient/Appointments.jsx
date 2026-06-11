import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Clock, MapPin, Video, Info } from 'lucide-react';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function Appointments() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: appointments, isLoading } = useQuery({
    queryKey: ['patient-appointments'],
    queryFn: () => api.get('/api/v1/appointments/me').then(res => res.data),
    initialData: [] 
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => api.put(`/api/v1/appointments/${id}/cancel`),
    onSuccess: () => {
      toast.success('Appointment cancelled successfully');
      queryClient.invalidateQueries({ queryKey: ['patient-appointments'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to cancel appointment');
    }
  });

  return (
    <div className="space-y-6">
      <div className="page-header flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Appointments</h1>
        <Button onClick={() => navigate('/patient/appointments/book')}>Book New Appointment</Button>
      </div>

      {isLoading ? (
        <div className="text-center p-8">Loading appointments...</div>
      ) : appointments.length === 0 ? (
        <Card className="text-center py-16">
          <Calendar size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">No Appointments Found</h3>
          <p className="text-gray-500 mt-2 mb-6">You don't have any upcoming or past appointments.</p>
          <Button onClick={() => navigate('/patient/appointments/book')}>Book Your First Appointment</Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {appointments.map((apt) => (
            <Card key={apt.id} hoverable className="border-l-4 border-l-primary-500">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                    Dr. {apt.doctor?.user?.full_name || 'Unknown'}
                  </h3>
                  <p className="text-sm text-gray-500">{apt.department?.name || 'General'}</p>
                </div>
                  <Badge variant={
                    (typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'PENDING' ? 'warning' :
                    (typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'CONFIRMED' ? 'primary' :
                    (typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'COMPLETED' ? 'success' :
                    (typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'CANCELLED' ? 'danger' : 'neutral'
                  }>{apt.status}</Badge>
              </div>

              <div className="mt-4 space-y-2">
                <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                  <Calendar size={16} className="text-primary-500" />
                  {new Date(apt.appointment_date).toLocaleDateString()}
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                  <Clock size={16} className="text-primary-500" />
                  {apt.time_slot}
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                  {apt.appointment_type === 'online' ? (
                    <><Video size={16} className="text-accent-500" /> Online Telemedicine</>
                  ) : (
                    <><MapPin size={16} className="text-primary-500" /> In-Person Visit</>
                  )}
                </div>
              </div>

              {((typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'PENDING' || (typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'CONFIRMED') && (
                <div className="mt-6 flex gap-3">
                  {(typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'CONFIRMED' && apt.appointment_type === 'online' && (
                    <Button variant="primary" className="flex-1 text-sm bg-purple-600 hover:bg-purple-700 border-purple-600" onClick={() => navigate(`/telemedicine/${apt.id}`)}>
                      <Video size={16} className="mr-2" /> Join Call
                    </Button>
                  )}
                  <Button variant="secondary" className="flex-1 text-sm text-red-600 hover:bg-red-50" onClick={() => {
                    if(window.confirm('Are you sure you want to cancel this appointment?')) {
                      cancelMutation.mutate(apt.id);
                    }
                  }} loading={cancelMutation.isPending && cancelMutation.variables === apt.id}>
                    Cancel
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
