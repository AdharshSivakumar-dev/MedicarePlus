import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, BedDouble, X } from 'lucide-react';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Table from '../../components/ui/Table';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Portal from '../../components/ui/Portal';
import toast from 'react-hot-toast';

export default function AdminAdmissions() {
  const queryClient = useQueryClient();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [bedId, setBedId] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  
  const [managingAdmission, setManagingAdmission] = useState(null);
  const [dischargeNotes, setDischargeNotes] = useState('');

  // 1. Fetch Admissions List
  const { data: admissionsData, isLoading } = useQuery({
    queryKey: ['admin-admissions'],
    queryFn: () => api.get('/api/v1/admissions/').then(res => res.data),
    initialData: { items: [] }
  });

  const admissions = admissionsData?.items || [];

  // 2. Fetch Dropdowns data for Admissions Form
  const { data: patientsData } = useQuery({
    queryKey: ['patients-list-select'],
    queryFn: () => api.get('/api/v1/patients/').then(res => res.data),
    enabled: isAddModalOpen
  });
  const patientsList = patientsData?.items || [];

  const { data: doctorsData } = useQuery({
    queryKey: ['doctors-list-select'],
    queryFn: () => api.get('/api/v1/doctors/').then(res => res.data),
    enabled: isAddModalOpen
  });
  const doctorsList = doctorsData?.items || [];

  const { data: bedsData } = useQuery({
    queryKey: ['available-beds-select'],
    queryFn: () => api.get('/api/v1/beds/?status_filter=AVAILABLE').then(res => res.data),
    enabled: isAddModalOpen
  });
  const availableBeds = Array.isArray(bedsData) ? bedsData : [];

  const addMutation = useMutation({
    mutationFn: (newAdmission) => api.post('/api/v1/admissions/', newAdmission),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-admissions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-beds'] });
      toast.success('Patient admitted successfully!');
      setIsAddModalOpen(false);
      setPatientId('');
      setDoctorId('');
      setBedId('');
      setReason('');
      setNotes('');
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to admit patient');
    }
  });

  const dischargeMutation = useMutation({
    mutationFn: ({ id, notes }) => 
      api.put(`/api/v1/admissions/${id}/discharge?discharge_notes=${encodeURIComponent(notes)}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-admissions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-beds'] });
      toast.success('Patient discharged successfully!');
      setManagingAdmission(null);
      setDischargeNotes('');
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to discharge patient');
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!patientId || !reason.trim()) {
      toast.error('Patient and Reason are required.');
      return;
    }
    addMutation.mutate({
      patient_id: parseInt(patientId, 10),
      doctor_id: doctorId ? parseInt(doctorId, 10) : null,
      bed_id: bedId ? parseInt(bedId, 10) : null,
      reason,
      notes
    });
  };

  const columns = [
    { header: 'Patient', render: (row) => row.patient_name || 'Unknown' },
    { header: 'Bed', render: (row) => row.bed_number || 'N/A' },
    { header: 'Doctor', render: (row) => row.doctor_name || 'None' },
    { header: 'Admitted Date', render: (row) => new Date(row.admission_date).toLocaleDateString() },
    { header: 'Discharge Date', render: (row) => row.discharge_date ? new Date(row.discharge_date).toLocaleDateString() : '-' },
    { 
      header: 'Status', 
      render: (row) => (
        <Badge variant={row.status === 'ADMITTED' || row.status === 'admitted' ? 'primary' : 'success'}>
          {row.status}
        </Badge>
      )
    },
    { 
      header: 'Actions', 
      render: (row) => (
        <Button 
          variant="secondary" 
          size="sm" 
          className="text-xs"
          onClick={() => {
            setManagingAdmission(row);
            setDischargeNotes(row.discharge_notes || '');
          }}
        >
          Manage
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Hospital Admissions</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Manage inpatient admissions and bed assignments.</p>
        </div>
        <Button onClick={() => setIsAddModalOpen(true)} className="flex items-center gap-1">
          <BedDouble size={18} /> New Admission
        </Button>
      </div>

      <Card>
        <div className="mb-6 flex gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search admissions..." 
              className="input pl-10 w-full"
            />
          </div>
        </div>
        
        {isLoading ? (
          <div className="text-center p-8 text-gray-500">Loading admissions...</div>
        ) : (
          <Table 
            columns={columns} 
            data={admissions} 
            emptyMessage="No current admissions found." 
          />
        )}
      </Card>

      {/* New Admission Modal */}
      {isAddModalOpen && (
        <Portal>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="glass-card w-full max-w-md p-6 rounded-2xl shadow-xl space-y-4 border border-white/10 relative bg-white dark:bg-dark-surface">
            <button 
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">New Inpatient Admission</h2>
            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Select Patient *
                </label>
                <select 
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="input w-full bg-white dark:bg-dark-surface"
                  required
                >
                  <option value="">-- Select Patient --</option>
                  {patientsList.map(p => (
                    <option key={p.id} value={p.id}>{p.full_name} (#{p.id.toString().padStart(4, '0')})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Assign Doctor
                </label>
                <select 
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  className="input w-full bg-white dark:bg-dark-surface"
                >
                  <option value="">-- Select Doctor --</option>
                  {doctorsList.map(d => (
                    <option key={d.id} value={d.id}>Dr. {d.full_name} ({d.specialization})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Assign Bed
                </label>
                <select 
                  value={bedId}
                  onChange={(e) => setBedId(e.target.value)}
                  className="input w-full bg-white dark:bg-dark-surface"
                >
                  <option value="">-- Select Bed --</option>
                  {availableBeds.map(b => (
                    <option key={b.id} value={b.id}>{b.bed_number} ({b.ward_name})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Reason for Admission *
                </label>
                <textarea 
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Observation after bypass surgery"
                  className="input w-full min-h-[60px]"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Admission Notes
                </label>
                <textarea 
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any additional notes..."
                  className="input w-full min-h-[60px]"
                />
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <Button 
                  type="button" 
                  variant="secondary" 
                  onClick={() => setIsAddModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  disabled={addMutation.isPending}
                >
                  {addMutation.isPending ? 'Admitting...' : 'Admit'}
                </Button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}

      {/* Manage Admission Modal */}
      {managingAdmission && (
        <Portal>
        <div className="modal-overlay z-[100]">
          <div className="modal-panel max-w-md animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Manage Admission</h2>
              <button 
                onClick={() => setManagingAdmission(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-xl space-y-2">
                <p className="text-sm"><strong>Patient:</strong> {managingAdmission.patient_name}</p>
                <p className="text-sm"><strong>Status:</strong> <Badge variant={managingAdmission.status === 'ADMITTED' || managingAdmission.status === 'admitted' ? 'primary' : 'success'}>{managingAdmission.status}</Badge></p>
                <p className="text-sm"><strong>Admitted On:</strong> {new Date(managingAdmission.admission_date).toLocaleString()}</p>
                <p className="text-sm"><strong>Reason:</strong> {managingAdmission.reason}</p>
              </div>

              {(managingAdmission.status === 'ADMITTED' || managingAdmission.status === 'admitted') ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Discharge Notes
                  </label>
                  <textarea 
                    value={dischargeNotes}
                    onChange={(e) => setDischargeNotes(e.target.value)}
                    placeholder="Instructions, follow-ups, recovery status..."
                    className="input w-full min-h-[80px]"
                  />
                  <div className="flex gap-3 justify-end pt-4 mt-4 border-t border-gray-100 dark:border-white/5">
                    <Button 
                      type="button" 
                      variant="ghost" 
                      onClick={() => setManagingAdmission(null)}
                    >
                      Close
                    </Button>
                    <Button 
                      type="button"
                      variant="primary"
                      onClick={() => dischargeMutation.mutate({ id: managingAdmission.id, notes: dischargeNotes })}
                      disabled={dischargeMutation.isPending}
                    >
                      {dischargeMutation.isPending ? 'Processing...' : 'Discharge Patient'}
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Discharge Notes
                  </label>
                  <div className="p-3 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-lg text-sm text-gray-700 dark:text-gray-300 min-h-[60px]">
                    {managingAdmission.discharge_notes || 'No discharge notes provided.'}
                  </div>
                  <div className="flex justify-end pt-4 mt-4">
                    <Button type="button" variant="ghost" onClick={() => setManagingAdmission(null)}>
                      Close
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        </Portal>
      )}
    </div>
  );
}
