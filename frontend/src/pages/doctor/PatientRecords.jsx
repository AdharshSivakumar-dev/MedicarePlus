import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, FileText, Edit2, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Table from '../../components/ui/Table';
import Button from '../../components/ui/Button';

import Portal from '../../components/ui/Portal';

export default function DoctorPatientRecords() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [formData, setFormData] = useState({
    patient_id: '',
    title: '',
    record_type: 'OTHER',
    description: ''
  });

  const { data: rawRecords, isLoading: isLoadingRecords } = useQuery({
    queryKey: ['doctor-patient-records'],
    queryFn: () => api.get('/api/v1/medical-records/').then(res => res.data?.items || []),
    initialData: []
  });

  // Fetch appointments to get unique patients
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

  const filteredRecords = useMemo(() => {
    if (!searchTerm) return rawRecords;
    return rawRecords.filter(r => 
      r.patient?.user?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.title?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [rawRecords, searchTerm]);

  const saveMutation = useMutation({
    mutationFn: (data) => {
      if (editingRecord) {
        return api.put(`/api/v1/medical-records/${editingRecord.id}`, null, { params: data });
      }
      return api.post('/api/v1/medical-records/', null, { params: data });
    },
    onSuccess: () => {
      toast.success(editingRecord ? 'Record updated' : 'Record created');
      queryClient.invalidateQueries({ queryKey: ['doctor-patient-records'] });
      closeModal();
    },
    onError: (err) => {
      const detail = err.response?.data?.detail;
      const msg = Array.isArray(detail) ? detail[0]?.msg : detail;
      toast.error(msg || 'Failed to save record');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/api/v1/medical-records/${id}`),
    onSuccess: () => {
      toast.success('Record deleted');
      queryClient.invalidateQueries({ queryKey: ['doctor-patient-records'] });
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to delete record')
  });

  const openModal = (record = null) => {
    if (record) {
      setEditingRecord(record);
      setFormData({
        patient_id: record.patient_id,
        title: record.title,
        record_type: record.record_type,
        description: record.description || ''
      });
    } else {
      setEditingRecord(null);
      setFormData({
        patient_id: uniquePatients.length > 0 ? uniquePatients[0].id : '',
        title: '',
        record_type: 'OTHER',
        description: ''
      });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingRecord(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.patient_id) {
      toast.error('Please select a patient');
      return;
    }
    saveMutation.mutate(formData);
  };

  const columns = [
    { header: 'Date', render: (row) => new Date(row.created_at).toLocaleDateString() },
    { header: 'Patient', render: (row) => row.patient?.user?.full_name || 'Unknown' },
    { header: 'Title', accessor: 'title' },
    { header: 'Type', render: (row) => <span className="capitalize">{(row.record_type || '').replace('_', ' ')}</span> },
    { header: 'Description', accessor: 'description' },
    { 
      header: 'Actions', 
      render: (row) => (
        <div className="flex gap-2 justify-end">
          <button 
            onClick={() => openModal(row)}
            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            title="Edit"
          >
            <Edit2 size={16} />
          </button>
          <button 
            onClick={() => {
              if (window.confirm('Are you sure you want to delete this record?')) {
                deleteMutation.mutate(row.id);
              }
            }}
            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            title="Delete"
          >
            <Trash2 size={16} />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="page-header flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <FileText className="text-brand-500" /> Patient Records
        </h1>
        <Button className="flex items-center gap-2" onClick={() => openModal()}>
          <Plus size={16} /> Add Record
        </Button>
      </div>

      <Card>
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by patient name or title..." 
              className="input pl-10 w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        {isLoadingRecords ? (
          <div className="text-center p-8 text-gray-500">Loading records...</div>
        ) : (
          <Table 
            columns={columns} 
            data={filteredRecords} 
            emptyMessage={searchTerm ? "No matching records found." : "No patient records found."} 
          />
        )}
      </Card>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <Portal>
        <div className="modal-overlay">
          <div className="modal-panel max-w-lg animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                {editingRecord ? 'Edit Record' : 'Add New Record'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!editingRecord && (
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
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Title</label>
                <input 
                  type="text" 
                  required
                  className="input"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  placeholder="E.g., General Checkup Results"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Record Type</label>
                <select 
                  className="input"
                  value={formData.record_type}
                  onChange={e => setFormData({...formData, record_type: e.target.value})}
                >
                  <option value="OTHER">Other</option>
                  <option value="LAB">Lab Report</option>
                  <option value="IMAGING">Imaging (X-Ray, MRI)</option>
                  <option value="PRESCRIPTION">Prescription</option>
                  <option value="DISCHARGE">Discharge Summary</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                <textarea 
                  required
                  rows={4}
                  className="input resize-none"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Detailed notes..."
                ></textarea>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-white/5">
                <Button type="button" variant="ghost" className="flex-1" onClick={closeModal}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" className="flex-1" loading={saveMutation.isPending}>
                  {editingRecord ? 'Save Changes' : 'Create Record'}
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
