import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, FlaskConical, Plus, X, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Table from '../../components/ui/Table';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

import Portal from '../../components/ui/Portal';

export default function DoctorLabTests() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedTest, setSelectedTest] = useState(null);
  
  const [orderForm, setOrderForm] = useState({
    patient_id: '',
    test_name: '',
    test_type: '',
    notes: ''
  });

  const [updateForm, setUpdateForm] = useState({
    result: '',
    file: null
  });

  const { data: rawTests, isLoading } = useQuery({
    queryKey: ['doctor-lab-tests'],
    queryFn: () => api.get('/api/v1/lab-tests/').then(res => res.data?.items || []),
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

  const tests = useMemo(() => {
    if (!searchTerm) return rawTests;
    return rawTests.filter(t => 
      t.patient?.user?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.test_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [rawTests, searchTerm]);

  const orderMutation = useMutation({
    mutationFn: (data) => api.post('/api/v1/lab-tests/', null, { params: data }),
    onSuccess: () => {
      toast.success('Lab test ordered successfully');
      queryClient.invalidateQueries({ queryKey: ['doctor-lab-tests'] });
      setIsOrderModalOpen(false);
    },
    onError: (err) => {
      const detail = err.response?.data?.detail;
      const msg = Array.isArray(detail) ? detail[0]?.msg : detail;
      toast.error(msg || 'Failed to order test');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ test_id, formData }) => api.put(`/api/v1/lab-tests/${test_id}/result`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
    onSuccess: () => {
      toast.success('Lab result updated');
      queryClient.invalidateQueries({ queryKey: ['doctor-lab-tests'] });
      setIsUpdateModalOpen(false);
    },
    onError: (err) => {
      const detail = err.response?.data?.detail;
      const msg = Array.isArray(detail) ? detail[0]?.msg : detail;
      toast.error(msg || 'Failed to update result');
    }
  });

  const handleOrderSubmit = (e) => {
    e.preventDefault();
    if (!orderForm.patient_id) {
      toast.error('Please select a patient');
      return;
    }
    orderMutation.mutate(orderForm);
  };

  const handleUpdateSubmit = (e) => {
    e.preventDefault();
    if (!updateForm.result) {
      toast.error('Please enter the result text');
      return;
    }
    const fd = new FormData();
    fd.append('result', updateForm.result);
    if (updateForm.file) {
      fd.append('result_file', updateForm.file);
    }
    updateMutation.mutate({ test_id: selectedTest.id, formData: fd });
  };

  const openUpdateModal = (test) => {
    setSelectedTest(test);
    setUpdateForm({ result: '', file: null });
    setIsUpdateModalOpen(true);
  };

  const openViewModal = (test) => {
    setSelectedTest(test);
    setIsViewModalOpen(true);
  };

  const columns = [
    { header: 'Patient Name', render: (row) => row.patient?.user?.full_name || 'Unknown' },
    { header: 'Test Name', accessor: 'test_name' },
    { header: 'Date Ordered', render: (row) => new Date(row.requested_date || row.created_at).toLocaleDateString() },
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
      header: 'Actions', 
      render: (row) => (
        <div className="flex justify-end">
          {(typeof row.status === 'string' ? row.status.toUpperCase() : row.status) === 'COMPLETED' ? (
            <Button variant="secondary" size="sm" className="text-xs" onClick={() => openViewModal(row)}>
              View Results
            </Button>
          ) : (
            <Button variant="outline" size="sm" className="text-xs text-brand-600 border-brand-200 hover:bg-brand-50" onClick={() => openUpdateModal(row)}>
              Update Status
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
          <FlaskConical className="text-brand-500" /> Lab Tests Ordered
        </h1>
        <Button className="flex items-center gap-2" onClick={() => {
          setOrderForm({
            patient_id: uniquePatients.length > 0 ? uniquePatients[0].id : '',
            test_name: '',
            test_type: '',
            notes: ''
          });
          setIsOrderModalOpen(true);
        }}>
          <Plus size={16} /> Order Lab Test
        </Button>
      </div>

      <Card>
        <div className="mb-6 flex gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by patient or test name..." 
              className="input pl-10 w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        {isLoading ? (
          <div className="text-center p-8 text-gray-500">Loading lab tests...</div>
        ) : (
          <Table 
            columns={columns} 
            data={tests} 
            emptyMessage={searchTerm ? "No matching tests found." : "No lab tests ordered yet."} 
          />
        )}
      </Card>

      {/* Order Test Modal */}
      {isOrderModalOpen && (
        <Portal>
        <div className="modal-overlay">
          <div className="modal-panel max-w-md animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Order Lab Test</h2>
              <button onClick={() => setIsOrderModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleOrderSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Patient</label>
                <select 
                  required
                  className="input"
                  value={orderForm.patient_id}
                  onChange={(e) => setOrderForm({...orderForm, patient_id: e.target.value})}
                >
                  <option value="">Select Patient...</option>
                  {uniquePatients.map(p => (
                    <option key={p.id} value={p.id}>{p.user?.full_name}</option>
                  ))}
                </select>
                {uniquePatients.length === 0 && (
                  <p className="text-xs text-amber-500 mt-1">You need past appointments to see patients here.</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Test Name</label>
                <input 
                  type="text" 
                  required
                  className="input"
                  value={orderForm.test_name}
                  onChange={(e) => setOrderForm({...orderForm, test_name: e.target.value})}
                  placeholder="E.g., Complete Blood Count"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Test Type (Optional)</label>
                <input 
                  type="text" 
                  className="input"
                  value={orderForm.test_type}
                  onChange={(e) => setOrderForm({...orderForm, test_type: e.target.value})}
                  placeholder="E.g., Blood, Urine, Imaging"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes (Optional)</label>
                <textarea 
                  rows={2}
                  className="input resize-none"
                  value={orderForm.notes}
                  onChange={(e) => setOrderForm({...orderForm, notes: e.target.value})}
                  placeholder="Specific instructions for the lab..."
                ></textarea>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-white/5">
                <Button type="button" variant="ghost" className="flex-1" onClick={() => setIsOrderModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" className="flex-1" loading={orderMutation.isPending}>
                  Order Test
                </Button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}

      {/* Update Result Modal */}
      {isUpdateModalOpen && selectedTest && (
        <Portal>
        <div className="modal-overlay">
          <div className="modal-panel max-w-md animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Update Test Result</h2>
              <button onClick={() => setIsUpdateModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <div className="bg-brand-50 dark:bg-brand-500/10 p-3 rounded-lg mb-4">
              <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedTest.test_name}</p>
              <p className="text-xs text-gray-500">Patient: {selectedTest.patient?.user?.full_name}</p>
            </div>

            <form onSubmit={handleUpdateSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Result Summary</label>
                <textarea 
                  required
                  rows={3}
                  className="input resize-none"
                  value={updateForm.result}
                  onChange={(e) => setUpdateForm({...updateForm, result: e.target.value})}
                  placeholder="Enter the lab result findings..."
                ></textarea>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Attach File (Optional)</label>
                <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-4 text-center">
                  <input 
                    type="file" 
                    id="lab-result-file" 
                    className="hidden" 
                    onChange={(e) => setUpdateForm({...updateForm, file: e.target.files[0]})}
                  />
                  <label htmlFor="lab-result-file" className="cursor-pointer flex flex-col items-center justify-center gap-2">
                    <Upload className="text-gray-400" size={24} />
                    <span className="text-sm font-medium text-brand-600 dark:text-brand-400">
                      {updateForm.file ? updateForm.file.name : 'Click to upload PDF or Image'}
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-white/5">
                <Button type="button" variant="ghost" className="flex-1" onClick={() => setIsUpdateModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" className="flex-1" loading={updateMutation.isPending}>
                  Mark as Completed
                </Button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}

      {/* View Result Modal */}
      {isViewModalOpen && selectedTest && (
        <Portal>
        <div className="modal-overlay">
          <div className="modal-panel max-w-md animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Lab Test Results</h2>
              <button onClick={() => setIsViewModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-gray-50 dark:bg-white/5 p-4 rounded-xl border border-gray-100 dark:border-white/10">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">{selectedTest.test_name}</h3>
                    <p className="text-sm text-gray-500">Patient: {selectedTest.patient?.user?.full_name}</p>
                  </div>
                  <Badge variant="success">Completed</Badge>
                </div>
                {selectedTest.result_date && (
                  <p className="text-xs text-gray-400">Date: {new Date(selectedTest.result_date).toLocaleDateString()}</p>
                )}
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Result Findings</h4>
                <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/10 text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                  {selectedTest.result}
                </div>
              </div>

              {selectedTest.result_file_url && (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Attached Document</h4>
                  <a 
                    href={api.defaults.baseURL + selectedTest.result_file_url} 
                    target="_blank" 
                    rel="noreferrer"
                    className="flex items-center gap-2 p-3 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl hover:bg-brand-100 dark:hover:bg-brand-500/20 transition-colors text-sm font-medium"
                  >
                    <FlaskConical size={16} /> View Lab Report File
                  </a>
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
