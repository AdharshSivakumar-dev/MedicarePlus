import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Shield, ShieldCheck, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

import Portal from '../../components/ui/Portal';

export default function Insurance() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    provider_name: '',
    policy_number: '',
    coverage_amount: 0,
    expiry_date: ''
  });

  const { data: insurances, isLoading } = useQuery({
    queryKey: ['patient-insurance'],
    queryFn: () => api.get('/api/v1/insurance/').then(res => res.data),
    initialData: []
  });

  const insurance = insurances.length > 0 ? insurances[0] : null;
  const isEditing = !!insurance;

  const saveMutation = useMutation({
    mutationFn: (data) => {
      if (isEditing) {
        return api.put(`/api/v1/insurance/${insurance.id}`, data);
      }
      return api.post('/api/v1/insurance/', data);
    },
    onSuccess: () => {
      toast.success(isEditing ? 'Insurance updated' : 'Insurance added');
      queryClient.invalidateQueries({ queryKey: ['patient-insurance'] });
      setIsModalOpen(false);
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to save insurance')
  });

  const removeMutation = useMutation({
    mutationFn: (id) => api.delete(`/api/v1/insurance/${id}`),
    onSuccess: () => {
      toast.success('Insurance removed');
      queryClient.invalidateQueries({ queryKey: ['patient-insurance'] });
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to remove insurance')
  });

  const openModal = () => {
    if (insurance) {
      setFormData({
        provider_name: insurance.provider_name,
        policy_number: insurance.policy_number,
        coverage_amount: insurance.coverage_amount || 0,
        expiry_date: new Date(insurance.expiry_date).toISOString().split('T')[0]
      });
    } else {
      setFormData({
        provider_name: '',
        policy_number: '',
        coverage_amount: 0,
        expiry_date: ''
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="page-header flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Shield className="text-brand-500" /> Insurance Details
        </h1>
        {!insurance && !isLoading && (
          <Button onClick={openModal} className="flex items-center gap-2">
            <Plus size={16} /> Add Insurance
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="text-center p-8 text-gray-500">Loading insurance...</div>
      ) : !insurance ? (
        <Card className="text-center py-16">
          <Shield size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">No Insurance on File</h3>
          <p className="text-gray-500 mt-2 mb-6">You haven't linked any health insurance provider yet.</p>
          <Button onClick={openModal}>Add Insurance Details</Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-gradient-to-br from-brand-600 to-brand-800 text-white relative overflow-hidden shadow-large border-0">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <ShieldCheck size={120} />
            </div>
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <p className="text-white/70 text-xs uppercase tracking-widest font-semibold mb-1">Provider</p>
                  <h2 className="text-2xl font-bold">{insurance.provider_name}</h2>
                </div>
                <div className="bg-white/20 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md shadow-sm border border-white/20">
                  Active
                </div>
              </div>
              <div className="space-y-5">
                <div>
                  <p className="text-white/70 text-xs uppercase tracking-widest font-semibold mb-1">Policy Number</p>
                  <p className="font-mono text-xl tracking-wider">{insurance.policy_number}</p>
                </div>
                <div className="flex gap-8">
                  <div>
                    <p className="text-white/70 text-xs uppercase tracking-widest font-semibold mb-1">Valid Till</p>
                    <p className="font-medium text-sm">{new Date(insurance.expiry_date).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-5 border-b border-gray-100 dark:border-white/10 pb-3">Coverage Details</h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-white/5 rounded-lg border border-gray-100 dark:border-white/10">
                <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">Coverage Limit</span>
                <span className="font-bold text-gray-900 dark:text-white text-lg">₹{insurance.coverage_amount?.toLocaleString() || '0'}</span>
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={openModal}>Update Details</Button>
              <Button 
                variant="outline" 
                className="flex-1 text-red-600 border-red-200 hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-900/20"
                onClick={() => {
                  if(window.confirm('Remove insurance?')) {
                    removeMutation.mutate(insurance.id);
                  }
                }}
                loading={removeMutation.isPending}
              >
                Remove
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <Portal>
        <div className="modal-overlay z-[100]">
          <div className="modal-panel max-w-md animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{isEditing ? 'Update Insurance' : 'Add Insurance'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Provider Name</label>
                <input 
                  type="text" 
                  required
                  className="input"
                  value={formData.provider_name}
                  onChange={e => setFormData({...formData, provider_name: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Policy Number</label>
                <input 
                  type="text" 
                  required
                  className="input font-mono"
                  value={formData.policy_number}
                  onChange={e => setFormData({...formData, policy_number: e.target.value})}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Coverage Limit (₹)</label>
                  <input 
                    type="number" 
                    className="input"
                    value={formData.coverage_amount}
                    onChange={e => setFormData({...formData, coverage_amount: parseFloat(e.target.value) || 0})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Valid Till</label>
                  <input 
                    type="date" 
                    required
                    className="input"
                    value={formData.expiry_date}
                    onChange={e => setFormData({...formData, expiry_date: e.target.value})}
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-white/5">
                <Button type="button" variant="ghost" className="flex-1" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" className="flex-1" loading={saveMutation.isPending}>
                  Save Details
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
