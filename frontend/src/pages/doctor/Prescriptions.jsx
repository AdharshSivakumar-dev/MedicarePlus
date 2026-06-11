import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Pill, Plus, Download, X, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Table from '../../components/ui/Table';
import Button from '../../components/ui/Button';

import Portal from '../../components/ui/Portal';

export default function DoctorPrescriptions() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewingPrescription, setViewingPrescription] = useState(null);

  const [formData, setFormData] = useState({
    patient_id: '',
    instructions: '',
    valid_until: '',
    medications: [
      { name: '', dosage: '', frequency: '', duration_days: 7, instructions: '' }
    ]
  });

  const { data: prescriptions, isLoading } = useQuery({
    queryKey: ['doctor-prescriptions'],
    queryFn: () => api.get('/api/v1/prescriptions/doctor').then(res => res.data),
    initialData: []
  });

  const { data: appointments } = useQuery({
    queryKey: ['doctor-appointments-all'],
    queryFn: () => api.get('/api/v1/appointments/doctor').then(res => res.data),
    initialData: []
  });

  const uniquePatients = useMemo(() => {
    const map = new Map();
    appointments.forEach(apt => {
      if (apt.patient) {
        map.set(apt.patient.id, apt.patient);
      }
    });
    return Array.from(map.values());
  }, [appointments]);

  const filteredPrescriptions = useMemo(() => {
    if (!searchTerm) return prescriptions;
    return prescriptions.filter(p => 
      p.patient?.user?.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [prescriptions, searchTerm]);

  const saveMutation = useMutation({
    mutationFn: (data) => api.post('/api/v1/prescriptions/direct', data),
    onSuccess: () => {
      toast.success('Prescription issued successfully');
      queryClient.invalidateQueries({ queryKey: ['doctor-prescriptions'] });
      setIsModalOpen(false);
    },
    onError: (err) => {
      const detail = err.response?.data?.detail;
      const msg = Array.isArray(detail) ? detail[0]?.msg : detail;
      toast.error(msg || 'Failed to issue prescription');
    }
  });

  const handleAddMedication = () => {
    setFormData({
      ...formData,
      medications: [...formData.medications, { name: '', dosage: '', frequency: '', duration_days: 7, instructions: '' }]
    });
  };

  const handleRemoveMedication = (index) => {
    const updated = [...formData.medications];
    updated.splice(index, 1);
    setFormData({ ...formData, medications: updated });
  };

  const handleMedicationChange = (index, field, value) => {
    const updated = [...formData.medications];
    updated[index][field] = value;
    setFormData({ ...formData, medications: updated });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.patient_id) {
      toast.error('Please select a patient');
      return;
    }
    if (formData.medications.length === 0 || !formData.medications[0].name) {
      toast.error('Please add at least one medication');
      return;
    }
    
    // Clean up empty medications
    const validMedications = formData.medications.filter(m => m.name.trim() !== '');
    
    saveMutation.mutate({
      ...formData,
      issued_date: new Date().toISOString().split('T')[0],
      medications: validMedications
    });
  };

  const openViewModal = (prescription) => {
    setViewingPrescription(prescription);
    setIsViewModalOpen(true);
  };

  const columns = [
    { header: 'Patient Name', render: (row) => row.patient?.user?.full_name || 'Unknown' },
    { header: 'Date Issued', render: (row) => new Date(row.created_at).toLocaleDateString() },
    { header: 'Medications', render: (row) => `${row.medications?.length || 0} meds` },
    { 
      header: 'Actions', 
      render: (row) => (
        <div className="flex gap-2 justify-end">
          <Button variant="secondary" size="sm" className="text-xs" onClick={() => openViewModal(row)}>View</Button>
          {row.pdf_url && (
            <Button variant="outline" size="sm" className="text-xs border-gray-200 p-2" onClick={() => window.open(api.defaults.baseURL + row.pdf_url, '_blank')}>
              <Download size={14} />
            </Button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="page-header flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Pill className="text-brand-500" /> Issued Prescriptions
        </h1>
        <Button className="flex items-center gap-2" onClick={() => {
          setFormData({
            patient_id: uniquePatients.length > 0 ? uniquePatients[0].id : '',
            instructions: '',
            valid_until: '',
            medications: [{ name: '', dosage: '', frequency: '', duration_days: 7, instructions: '' }]
          });
          setIsModalOpen(true);
        }}>
          <Plus size={16} /> New Prescription
        </Button>
      </div>

      <Card>
        <div className="mb-6 flex gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by patient name..." 
              className="input pl-10 w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        {isLoading ? (
          <div className="text-center p-8 text-gray-500">Loading prescriptions...</div>
        ) : (
          <Table 
            columns={columns} 
            data={filteredPrescriptions} 
            emptyMessage={searchTerm ? "No matching prescriptions found." : "No prescriptions issued yet."} 
          />
        )}
      </Card>

      {/* New Prescription Modal */}
      {isModalOpen && (
        <Portal>
        <div className="modal-overlay">
          <div className="modal-panel max-w-2xl max-h-[90vh] overflow-y-auto animate-fade-in-up">
            <div className="flex justify-between items-center mb-6 sticky top-0 bg-white dark:bg-dark-surface z-10 py-2 border-b border-gray-100 dark:border-white/10">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Pill size={20} className="text-brand-500" /> Create Prescription
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Patient</label>
                  <select 
                    required
                    className="input"
                    value={formData.patient_id}
                    onChange={(e) => setFormData({...formData, patient_id: e.target.value})}
                  >
                    <option value="">Select Patient...</option>
                    {uniquePatients.map(p => (
                      <option key={p.id} value={p.id}>{p.user?.full_name}</option>
                    ))}
                  </select>
                  {uniquePatients.length === 0 && (
                    <p className="text-xs text-amber-500 mt-1">You need to have past appointments to see patients here.</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Valid Until (Optional)</label>
                  <input 
                    type="date" 
                    className="input"
                    value={formData.valid_until}
                    onChange={(e) => setFormData({...formData, valid_until: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-gray-900 dark:text-white">Medications</h3>
                  <Button type="button" variant="outline" size="sm" onClick={handleAddMedication}>
                    <Plus size={14} className="mr-1" /> Add Medication
                  </Button>
                </div>

                {formData.medications.map((med, index) => (
                  <div key={index} className="p-4 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10 relative group">
                    {formData.medications.length > 1 && (
                      <button 
                        type="button" 
                        onClick={() => handleRemoveMedication(index)}
                        className="absolute -top-2 -right-2 bg-red-100 text-red-600 p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-red-200"
                      >
                        <X size={14} />
                      </button>
                    )}
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="md:col-span-2">
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Medicine Name</label>
                        <input 
                          type="text" 
                          required
                          className="input !py-1.5"
                          placeholder="E.g., Amoxicillin 500mg"
                          value={med.name}
                          onChange={(e) => handleMedicationChange(index, 'name', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Dosage</label>
                        <input 
                          type="text" 
                          className="input !py-1.5"
                          placeholder="E.g., 1 tablet"
                          value={med.dosage}
                          onChange={(e) => handleMedicationChange(index, 'dosage', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Frequency</label>
                        <input 
                          type="text" 
                          className="input !py-1.5"
                          placeholder="E.g., Twice a day"
                          value={med.frequency}
                          onChange={(e) => handleMedicationChange(index, 'frequency', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Duration (Days)</label>
                        <input 
                          type="number" 
                          min="1"
                          className="input !py-1.5"
                          value={med.duration_days}
                          onChange={(e) => handleMedicationChange(index, 'duration_days', parseInt(e.target.value))}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Special Instructions</label>
                        <input 
                          type="text" 
                          className="input !py-1.5"
                          placeholder="E.g., After meals"
                          value={med.instructions}
                          onChange={(e) => handleMedicationChange(index, 'instructions', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">General Notes / Instructions</label>
                <textarea 
                  rows={3}
                  className="input resize-none"
                  value={formData.instructions}
                  onChange={(e) => setFormData({...formData, instructions: e.target.value})}
                  placeholder="Any additional advice for the patient..."
                ></textarea>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-white/5 sticky bottom-0 bg-white dark:bg-dark-surface py-4">
                <Button type="button" variant="ghost" className="flex-1" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" className="flex-1" loading={saveMutation.isPending}>
                  Issue Prescription
                </Button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}

      {/* View Modal */}
      {isViewModalOpen && viewingPrescription && (
        <Portal>
        <div className="modal-overlay">
          <div className="modal-panel max-w-lg animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Prescription Details
              </h2>
              <button onClick={() => setIsViewModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-brand-50 dark:bg-brand-500/10 p-4 rounded-xl">
                <p className="text-sm text-brand-600 dark:text-brand-400 font-medium">Patient</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white">{viewingPrescription.patient?.user?.full_name}</p>
                <p className="text-xs text-gray-500 mt-1">Issued: {new Date(viewingPrescription.created_at).toLocaleString()}</p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Medications</h3>
                <div className="space-y-2">
                  {(viewingPrescription.medications || []).map((med, idx) => (
                    <div key={idx} className="p-3 bg-gray-50 dark:bg-white/5 rounded-lg border border-gray-100 dark:border-white/10">
                      <p className="font-semibold text-gray-800 dark:text-gray-200">{med.medicine_name || med.name}</p>
                      <div className="text-sm text-gray-600 dark:text-gray-400 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                        {med.dosage && <span><span className="font-medium">Dosage:</span> {med.dosage}</span>}
                        {med.frequency && <span><span className="font-medium">Frequency:</span> {med.frequency}</span>}
                        {med.duration_days > 0 && <span><span className="font-medium">Duration:</span> {med.duration_days} days</span>}
                      </div>
                      {med.instructions && (
                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">Note: {med.instructions}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {viewingPrescription.instructions && (
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-1">General Instructions</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 p-3 bg-gray-50 dark:bg-white/5 rounded-lg border border-gray-100 dark:border-white/10">
                    {viewingPrescription.instructions}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <Button onClick={() => setIsViewModalOpen(false)}>Close</Button>
            </div>
          </div>
        </div>
        </Portal>
      )}
    </div>
  );
}
