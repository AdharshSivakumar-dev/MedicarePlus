import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FileText, Search, Plus, X, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Table from '../../components/ui/Table';
import Button from '../../components/ui/Button';

import Portal from '../../components/ui/Portal';

export default function DoctorConsultations() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingConsult, setEditingConsult] = useState(null);
  
  const [formData, setFormData] = useState({
    appointment_id: '',
    diagnosis: '',
    symptoms: '',
    doctor_notes: '',
    follow_up_date: ''
  });

  const { data: consultations, isLoading } = useQuery({
    queryKey: ['doctor-consultations'],
    queryFn: () => api.get('/api/v1/consultations/doctor').then(res => res.data),
    initialData: []
  });

  const { data: appointments } = useQuery({
    queryKey: ['doctor-appointments-all'],
    queryFn: () => api.get('/api/v1/appointments/doctor').then(res => res.data),
    initialData: []
  });

  // For new consultations, we need confirmed appointments that don't already have a consultation
  const eligibleAppointments = useMemo(() => {
    const existingApptIds = new Set(consultations.map(c => c.appointment_id));
    return appointments.filter(a => a.status?.toUpperCase() === 'CONFIRMED' && !existingApptIds.has(a.id));
  }, [appointments, consultations]);

  const filteredConsultations = useMemo(() => {
    if (!searchTerm) return consultations;
    return consultations.filter(c => 
      c.patient?.user?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.diagnosis?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [consultations, searchTerm]);

  const saveMutation = useMutation({
    mutationFn: (data) => {
      if (editingConsult) {
        return api.put(`/api/v1/consultations/${editingConsult.id}`, {
          diagnosis: data.diagnosis,
          symptoms: data.symptoms,
          doctor_notes: data.doctor_notes,
          follow_up_date: data.follow_up_date || null
        });
      }
      return api.post('/api/v1/consultations/', {
        ...data,
        follow_up_date: data.follow_up_date || null
      });
    },
    onSuccess: () => {
      toast.success(editingConsult ? 'Consultation updated' : 'Consultation logged');
      queryClient.invalidateQueries({ queryKey: ['doctor-consultations'] });
      closeModal();
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to save consultation');
    }
  });

  const openModal = (consult = null) => {
    if (consult) {
      setEditingConsult(consult);
      setFormData({
        appointment_id: consult.appointment_id,
        diagnosis: consult.diagnosis || '',
        symptoms: consult.symptoms || '',
        doctor_notes: consult.doctor_notes || '',
        follow_up_date: consult.follow_up_date ? new Date(consult.follow_up_date).toISOString().split('T')[0] : ''
      });
    } else {
      setEditingConsult(null);
      setFormData({
        appointment_id: eligibleAppointments.length > 0 ? eligibleAppointments[0].id : '',
        diagnosis: '',
        symptoms: '',
        doctor_notes: '',
        follow_up_date: ''
      });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingConsult(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.appointment_id && !editingConsult) {
      toast.error('Please select an appointment');
      return;
    }
    saveMutation.mutate(formData);
  };

  const columns = [
    { header: 'Patient Name', render: (row) => row.patient?.user?.full_name || 'Unknown' },
    { header: 'Date', render: (row) => new Date(row.created_at).toLocaleDateString() },
    { header: 'Diagnosis', accessor: 'diagnosis' },
    { header: 'Follow-up', render: (row) => row.follow_up_date ? new Date(row.follow_up_date).toLocaleDateString() : 'None' },
    { 
      header: 'Actions', 
      render: (row) => (
        <Button variant="secondary" size="sm" className="text-xs flex items-center gap-1" onClick={() => openModal(row)}>
          <Edit2 size={12} /> Edit Details
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="page-header flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <FileText className="text-brand-500" /> Consultation History
        </h1>
        <Button className="flex items-center gap-2" onClick={() => openModal()}>
          <Plus size={16} /> Log Consultation
        </Button>
      </div>

      <Card>
        <div className="mb-6 flex gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by patient name or diagnosis..." 
              className="input pl-10 w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        {isLoading ? (
          <div className="text-center p-8 text-gray-500">Loading consultations...</div>
        ) : (
          <Table 
            columns={columns} 
            data={filteredConsultations} 
            emptyMessage={searchTerm ? "No matching consultations found." : "No consultations logged yet."} 
          />
        )}
      </Card>

      {/* Log/Edit Modal */}
      {isModalOpen && (
        <Portal>
        <div className="modal-overlay">
          <div className="modal-panel max-w-lg animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                {editingConsult ? 'Edit Consultation' : 'Log New Consultation'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!editingConsult && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Appointment</label>
                  <select 
                    required
                    className="input"
                    value={formData.appointment_id}
                    onChange={(e) => setFormData({...formData, appointment_id: e.target.value})}
                  >
                    <option value="">Select Appointment...</option>
                    {eligibleAppointments.map(a => (
                      <option key={a.id} value={a.id}>
                        {a.patient?.user?.full_name} - {new Date(a.appointment_date).toLocaleDateString()} {a.appointment_time.substring(0, 5)}
                      </option>
                    ))}
                  </select>
                  {eligibleAppointments.length === 0 && (
                    <p className="text-xs text-amber-500 mt-1">No confirmed appointments available to log.</p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Diagnosis</label>
                <input 
                  type="text" 
                  required
                  className="input"
                  value={formData.diagnosis}
                  onChange={(e) => setFormData({...formData, diagnosis: e.target.value})}
                  placeholder="Primary diagnosis..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Symptoms</label>
                <textarea 
                  rows={2}
                  className="input resize-none"
                  value={formData.symptoms}
                  onChange={(e) => setFormData({...formData, symptoms: e.target.value})}
                  placeholder="Reported symptoms..."
                ></textarea>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Doctor Notes</label>
                <textarea 
                  rows={3}
                  className="input resize-none"
                  value={formData.doctor_notes}
                  onChange={(e) => setFormData({...formData, doctor_notes: e.target.value})}
                  placeholder="Detailed notes and treatment plan..."
                ></textarea>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Follow-up Date (Optional)</label>
                <input 
                  type="date" 
                  className="input"
                  value={formData.follow_up_date}
                  onChange={(e) => setFormData({...formData, follow_up_date: e.target.value})}
                />
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-white/5">
                <Button type="button" variant="ghost" className="flex-1" onClick={closeModal}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" className="flex-1" loading={saveMutation.isPending}>
                  {editingConsult ? 'Save Changes' : 'Log Consultation'}
                </Button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}
    </div>
  );
}
