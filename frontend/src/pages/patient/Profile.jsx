import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { User, Phone, Mail, MapPin, Calendar, Activity, Edit2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

import Portal from '../../components/ui/Portal';

export default function Profile() {
  const queryClient = useQueryClient();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    phone: '',
    address: '',
    date_of_birth: '',
    gender: '',
    blood_group: '',
    allergies: '',
    medical_history: ''
  });

  const { data: profile, isLoading } = useQuery({
    queryKey: ['patient-profile'],
    queryFn: () => api.get('/api/v1/patients/profile').then(res => res.data),
  });

  const updateMutation = useMutation({
    mutationFn: (data) => api.put('/api/v1/patients/profile', data),
    onSuccess: () => {
      toast.success('Profile updated successfully');
      queryClient.invalidateQueries({ queryKey: ['patient-profile'] });
      setIsEditModalOpen(false);
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to update profile')
  });

  const openEditModal = () => {
    if (profile) {
      setFormData({
        phone: profile.phone || '',
        address: profile.address || '',
        date_of_birth: profile.date_of_birth || '',
        gender: profile.gender || '',
        blood_group: profile.blood_group || '',
        allergies: profile.allergies || '',
        medical_history: profile.medical_history || ''
      });
    }
    setIsEditModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  if (isLoading) return <div className="p-8 text-center text-gray-500">Loading profile...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
      <div className="page-header flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Profile</h1>
        <Button className="flex items-center gap-2" onClick={openEditModal}>
          <Edit2 size={16} /> Edit Profile
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="col-span-1 text-center flex flex-col items-center">
          <div className="w-32 h-32 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center text-brand-500 mb-4 overflow-hidden border-4 border-white dark:border-dark-surface shadow-large">
            {profile?.profile_picture ? (
              <img src={(api.defaults.baseURL || '') + profile.profile_picture} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User size={64} className="text-brand-300" />
            )}
          </div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{profile?.full_name || 'Anonymous User'}</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Patient ID: #{profile?.id || '---'}</p>
          
          <div className="mt-8 w-full space-y-4 text-left p-4 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/10">
            <div className="flex items-center gap-3 text-sm text-gray-700 dark:text-gray-300">
              <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-500/20 flex items-center justify-center text-brand-600 flex-shrink-0">
                <Mail size={14} />
              </div>
              <span className="truncate">{profile?.user?.email || 'N/A'}</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-gray-700 dark:text-gray-300">
              <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-500/20 flex items-center justify-center text-brand-600 flex-shrink-0">
                <Phone size={14} />
              </div>
              <span>{profile?.phone || 'Not provided'}</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-gray-700 dark:text-gray-300">
              <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-500/20 flex items-center justify-center text-brand-600 flex-shrink-0">
                <MapPin size={14} />
              </div>
              <span>{profile?.address || 'Not provided'}</span>
            </div>
          </div>
        </Card>

        <div className="col-span-1 md:col-span-2 space-y-6">
          <Card>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-5 flex items-center gap-2 border-b border-gray-100 dark:border-white/10 pb-3">
              <Activity className="text-brand-500" size={20} /> Personal Details
            </h3>
            <div className="grid grid-cols-2 gap-y-6 gap-x-8">
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Date of Birth</p>
                <p className="font-medium text-gray-900 dark:text-white">{profile?.date_of_birth || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Gender</p>
                <p className="font-medium text-gray-900 dark:text-white capitalize">{profile?.gender || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Blood Group</p>
                <p className="font-medium text-red-500">{profile?.blood_group || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Joined Date</p>
                <p className="font-medium text-gray-900 dark:text-white flex items-center gap-1">
                  <Calendar size={14} className="text-gray-400" /> {profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : 'N/A'}
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-5 border-b border-gray-100 dark:border-white/10 pb-3">Medical Summary</h3>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-2">Known Allergies</p>
              <div className="flex flex-wrap gap-2">
                {profile?.allergies ? (
                  profile.allergies.split(',').map((allergy, i) => (
                    <span key={i} className="text-xs font-bold bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 px-3 py-1 rounded-full">{allergy.trim()}</span>
                  ))
                ) : (
                  <span className="text-sm text-gray-500">No known allergies</span>
                )}
              </div>
            </div>
            <div className="mt-6">
              <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-2">Medical History</p>
              <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/10">
                <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                  {profile?.medical_history || 'No medical history recorded.'}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {isEditModalOpen && (
        <Portal>
        <div className="modal-overlay z-[100]">
          <div className="modal-panel max-w-2xl max-h-[90vh] overflow-y-auto animate-fade-in-up">
            <div className="flex justify-between items-center mb-6 sticky top-0 bg-white dark:bg-dark-surface z-10 py-2 border-b border-gray-100 dark:border-white/10">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Edit Profile</h2>
              <button onClick={() => setIsEditModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone Number</label>
                  <input 
                    type="text" 
                    className="input"
                    value={formData.phone}
                    onChange={e => setFormData({...formData, phone: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Gender</label>
                  <select 
                    className="input"
                    value={formData.gender}
                    onChange={e => setFormData({...formData, gender: e.target.value})}
                  >
                    <option value="">Select...</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date of Birth</label>
                  <input 
                    type="date" 
                    className="input"
                    value={formData.date_of_birth}
                    onChange={e => setFormData({...formData, date_of_birth: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Blood Group</label>
                  <input 
                    type="text" 
                    className="input"
                    value={formData.blood_group}
                    onChange={e => setFormData({...formData, blood_group: e.target.value})}
                    placeholder="e.g. O+, A-, B+"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Address</label>
                <textarea 
                  rows={2}
                  className="input resize-none"
                  value={formData.address}
                  onChange={e => setFormData({...formData, address: e.target.value})}
                ></textarea>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Known Allergies (Comma separated)</label>
                <input 
                  type="text" 
                  className="input"
                  value={formData.allergies}
                  onChange={e => setFormData({...formData, allergies: e.target.value})}
                  placeholder="e.g. Peanuts, Penicillin"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Medical History</label>
                <textarea 
                  rows={4}
                  className="input resize-none"
                  value={formData.medical_history}
                  onChange={e => setFormData({...formData, medical_history: e.target.value})}
                ></textarea>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-white/5 sticky bottom-0 bg-white dark:bg-dark-surface py-4">
                <Button type="button" variant="ghost" className="flex-1" onClick={() => setIsEditModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" className="flex-1" loading={updateMutation.isPending}>
                  Save Changes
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
