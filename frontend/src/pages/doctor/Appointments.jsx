import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Clock, MapPin, Video, CheckCircle, XCircle, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

export default function DoctorAppointments() {
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0]);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: appointments, isLoading } = useQuery({
    queryKey: ['doctor-appointments', dateFilter],
    queryFn: () => api.get(`/api/v1/appointments/doctor?date=${dateFilter}`).then(res => res.data),
    initialData: []
  });

  const confirmMutation = useMutation({
    mutationFn: (id) => api.put(`/api/v1/appointments/${id}/confirm`),
    onSuccess: () => {
      toast.success('Appointment confirmed');
      queryClient.invalidateQueries({ queryKey: ['doctor-appointments'] });
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to confirm')
  });

  const completeMutation = useMutation({
    mutationFn: (id) => api.put(`/api/v1/appointments/${id}/complete`),
    onSuccess: () => {
      toast.success('Appointment marked as completed');
      queryClient.invalidateQueries({ queryKey: ['doctor-appointments'] });
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to complete')
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => api.put(`/api/v1/appointments/${id}/cancel`, { cancellation_reason: "Doctor cancelled" }),
    onSuccess: () => {
      toast.success('Appointment cancelled');
      queryClient.invalidateQueries({ queryKey: ['doctor-appointments'] });
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to cancel')
  });

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="page-header flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Appointments</h1>
        <div className="flex gap-2 items-center">
          <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Filter by Date:</label>
          <input 
            type="date" 
            className="input !py-1.5 text-sm w-auto"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center p-8 text-gray-500">Loading appointments...</div>
      ) : appointments.length === 0 ? (
        <Card className="text-center py-16">
          <Calendar size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">No Appointments Scheduled</h3>
          <p className="text-gray-500 mt-2">You have a clear schedule for this date.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {appointments.map((apt) => (
            <Card key={apt.id} className={`flex flex-col md:flex-row justify-between md:items-center gap-4 border-l-4 ${
              (typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'COMPLETED' ? 'border-l-green-500' :
              (typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'CANCELLED' ? 'border-l-red-500' :
              'border-l-accent-500'
            }`}>
              <div className="flex-1">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                    Patient: {apt.patient?.user?.full_name || 'Unknown'}
                  </h3>
                  <Badge variant={
                    (typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'PENDING' ? 'warning' :
                    (typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'CONFIRMED' ? 'primary' :
                    (typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'COMPLETED' ? 'success' :
                    (typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'CANCELLED' ? 'danger' : 'neutral'
                  }>{apt.status}</Badge>
                </div>

                <div className="flex flex-wrap gap-4 mt-2">
                  <div className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-300">
                    <Clock size={16} className="text-accent-500" />
                    {apt.appointment_time.substring(0, 5)}
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-300">
                    {apt.appointment_type === 'online' ? (
                      <><Video size={16} className="text-purple-500" /> Online Telemedicine</>
                    ) : (
                      <><MapPin size={16} className="text-accent-500" /> In-Person Visit</>
                    )}
                  </div>
                </div>
                {apt.reason && (
                  <p className="mt-3 text-sm text-gray-600 dark:text-gray-400 border-l-2 border-gray-200 dark:border-white/10 pl-3">
                    <span className="font-medium text-gray-800 dark:text-gray-200">Reason:</span> {apt.reason}
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2 min-w-[200px]">
                {(typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'PENDING' && (
                  <Button 
                    variant="primary" 
                    className="flex-1 flex justify-center items-center gap-2 text-sm"
                    onClick={() => confirmMutation.mutate(apt.id)}
                    loading={confirmMutation.isPending}
                  >
                    <CheckCircle size={16} /> Confirm
                  </Button>
                )}

                {(typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'CONFIRMED' && (
                  <>
                    {apt.appointment_type === 'online' && (
                      <Button 
                        variant="primary" 
                        className="flex-1 flex justify-center items-center gap-2 text-sm bg-purple-600 hover:bg-purple-700 border-purple-600"
                        onClick={() => navigate(`/telemedicine/${apt.id}`)}
                      >
                        <Video size={16} /> Join Call
                      </Button>
                    )}
                    <Button 
                      variant="secondary" 
                      className="flex-1 flex justify-center items-center gap-2 text-sm text-green-600 border-green-200 hover:bg-green-50"
                      onClick={() => completeMutation.mutate(apt.id)}
                      loading={completeMutation.isPending}
                    >
                      <CheckCircle size={16} /> Complete
                    </Button>
                  </>
                )}

                {((typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'PENDING' || (typeof apt.status === 'string' ? apt.status.toUpperCase() : apt.status) === 'CONFIRMED') && (
                  <Button 
                    variant="outline" 
                    className="flex-1 flex justify-center items-center gap-2 text-sm text-red-600 border-red-200 hover:bg-red-50"
                    onClick={() => cancelMutation.mutate(apt.id)}
                    loading={cancelMutation.isPending}
                  >
                    <XCircle size={16} /> Cancel
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
