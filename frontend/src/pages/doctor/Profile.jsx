import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { User, Phone, Mail, Award, Clock, Star, Edit2, X, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

import Portal from '../../components/ui/Portal';

export default function DoctorProfile() {
  const queryClient = useQueryClient();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    phone: '',
    specialization: '',
    experience_years: 0,
    consultation_fee: 0,
    education: '',
    bio: ''
  });

  const { data: profile, isLoading } = useQuery({
    queryKey: ['doctor-profile'],
    queryFn: () => api.get('/api/v1/doctors/profile').then(res => res.data),
  });

  const updateMutation = useMutation({
    mutationFn: (data) => api.put('/api/v1/doctors/profile', data),
    onSuccess: () => {
      toast.success('Profile updated successfully');
      queryClient.invalidateQueries({ queryKey: ['doctor-profile'] });
      setIsEditModalOpen(false);
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to update profile');
    }
  });

  const openEditModal = () => {
    if (profile) {
      setFormData({
        phone: profile.phone || '',
        specialization: profile.specialization || '',
        experience_years: profile.experience_years || 0,
        consultation_fee: profile.consultation_fee || 0,
        education: profile.education || '',
        bio: profile.bio || ''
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
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Doctor Profile</h1>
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
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Dr. {profile?.user?.full_name || 'Anonymous'}</h2>
          <p className="text-brand-500 font-medium mt-1">{profile?.department?.name || 'General'}</p>
          <div className="flex items-center gap-1 mt-2 text-sm text-yellow-500 font-medium bg-yellow-50 dark:bg-yellow-500/10 px-3 py-1 rounded-full">
            <Star size={16} fill="currentColor" /> {typeof profile?.rating === 'number' ? profile.rating.toFixed(1) : 'N/A'} Rating
          </div>
          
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
          </div>
        </Card>

        <div className="col-span-1 md:col-span-2 space-y-6">
          <Card>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-5 flex items-center gap-2 border-b border-gray-100 dark:border-white/10 pb-3">
              <Award className="text-brand-500" size={20} /> Professional Details
            </h3>
            <div className="grid grid-cols-2 gap-y-6 gap-x-8">
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Specialization</p>
                <p className="font-medium text-gray-900 dark:text-white">{profile?.specialization || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Experience</p>
                <p className="font-medium text-gray-900 dark:text-white">{profile?.experience_years || 0} Years</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Consultation Fee</p>
                <p className="font-medium text-gray-900 dark:text-white text-lg">₹{profile?.consultation_fee || 0}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Status</p>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-50 text-green-600 text-xs font-bold border border-green-100">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                  Active
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-5 flex items-center gap-2 border-b border-gray-100 dark:border-white/10 pb-3">
              <Clock className="text-brand-500" size={20} /> Biography & Education
            </h3>
            <div className="space-y-5">
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Education</p>
                <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/10">
                  <p className="text-sm text-gray-700 dark:text-gray-300">{profile?.education || 'No education provided.'}</p>
                </div>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Bio</p>
                <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/10">
                  <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{profile?.bio || 'No biography provided.'}</p>
                </div>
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
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Specialization</label>
                  <input 
                    type="text" 
                    className="input"
                    value={formData.specialization}
                    onChange={(e) => setFormData({...formData, specialization: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Experience (Years)</label>
                  <input 
                    type="number" 
                    min="0"
                    className="input"
                    value={formData.experience_years}
                    onChange={(e) => setFormData({...formData, experience_years: parseInt(e.target.value) || 0})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Consultation Fee (₹)</label>
                  <input 
                    type="number" 
                    min="0"
                    className="input"
                    value={formData.consultation_fee}
                    onChange={(e) => setFormData({...formData, consultation_fee: parseFloat(e.target.value) || 0})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Education</label>
                <textarea 
                  rows={2}
                  className="input resize-none"
                  value={formData.education}
                  onChange={(e) => setFormData({...formData, education: e.target.value})}
                ></textarea>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Biography</label>
                <textarea 
                  rows={4}
                  className="input resize-none"
                  value={formData.bio}
                  onChange={(e) => setFormData({...formData, bio: e.target.value})}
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
