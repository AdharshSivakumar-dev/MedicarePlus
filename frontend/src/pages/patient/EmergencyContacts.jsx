import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Phone, Users, Plus, X, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

import Portal from '../../components/ui/Portal';

export default function EmergencyContacts() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    relationship: '',
    phone: '',
    email: '',
    is_primary: false
  });

  const { data: contacts, isLoading } = useQuery({
    queryKey: ['patient-emergency-contacts'],
    queryFn: () => api.get('/api/v1/emergency-contacts/').then(res => res.data),
    initialData: []
  });

  const saveMutation = useMutation({
    mutationFn: (data) => api.post('/api/v1/emergency-contacts/', data),
    onSuccess: () => {
      toast.success('Emergency contact added');
      queryClient.invalidateQueries({ queryKey: ['patient-emergency-contacts'] });
      setIsModalOpen(false);
      setFormData({
        name: '',
        relationship: '',
        phone: '',
        email: '',
        is_primary: false
      });
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to add contact')
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/api/v1/emergency-contacts/${id}`),
    onSuccess: () => {
      toast.success('Emergency contact removed');
      queryClient.invalidateQueries({ queryKey: ['patient-emergency-contacts'] });
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to delete contact')
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="page-header flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Users className="text-red-500" /> Emergency Contacts
        </h1>
        <Button className="flex items-center gap-2" onClick={() => setIsModalOpen(true)}>
          <Plus size={16} /> Add Contact
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center p-8 text-gray-500">Loading contacts...</div>
      ) : contacts.length === 0 ? (
        <Card className="text-center py-16">
          <Users size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">No Emergency Contacts</h3>
          <p className="text-gray-500 mt-2 mb-6">Please add at least one emergency contact for your safety.</p>
          <Button onClick={() => setIsModalOpen(true)}>Add Emergency Contact</Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {contacts.map((contact) => (
            <Card key={contact.id} className="border-l-4 border-l-red-500 relative group">
              <button 
                onClick={() => {
                  if(window.confirm('Delete this emergency contact?')) {
                    deleteMutation.mutate(contact.id);
                  }
                }}
                className="absolute top-4 right-4 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 size={18} />
              </button>
              
              <div className="flex justify-between items-start mb-4 pr-6">
                <div>
                  <h3 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                    {contact.name}
                    {contact.is_primary && (
                      <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold">PRIMARY</span>
                    )}
                  </h3>
                  <p className="text-sm text-red-500 font-medium uppercase tracking-wider">{contact.relationship}</p>
                </div>
              </div>
              <div className="space-y-3 bg-gray-50 dark:bg-white/5 p-3 rounded-lg border border-gray-100 dark:border-white/5">
                <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300 font-medium">
                  <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center text-red-500 flex-shrink-0">
                    <Phone size={14} />
                  </div>
                  <span>{contact.phone}</span>
                </div>
                {contact.email && (
                  <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400 pl-11">
                    <span>{contact.email}</span>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add Contact Modal */}
      {isModalOpen && (
        <Portal>
        <div className="modal-overlay z-[100]">
          <div className="modal-panel max-w-md animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Users size={20} className="text-red-500" /> Add Emergency Contact
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Full Name</label>
                <input 
                  type="text" 
                  required
                  className="input"
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  placeholder="e.g. Jane Doe"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Relationship</label>
                <input 
                  type="text" 
                  required
                  className="input"
                  value={formData.relationship}
                  onChange={e => setFormData({...formData, relationship: e.target.value})}
                  placeholder="e.g. Spouse, Parent, Sibling"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone Number</label>
                <input 
                  type="text" 
                  required
                  className="input"
                  value={formData.phone}
                  onChange={e => setFormData({...formData, phone: e.target.value})}
                  placeholder="+91 "
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email (Optional)</label>
                <input 
                  type="email" 
                  className="input"
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                />
              </div>

              <div className="flex items-center gap-2 mt-4 p-3 bg-red-50 dark:bg-red-500/10 rounded-lg border border-red-100 dark:border-red-900/30">
                <input 
                  type="checkbox" 
                  id="is_primary"
                  className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                  checked={formData.is_primary}
                  onChange={e => setFormData({...formData, is_primary: e.target.checked})}
                />
                <label htmlFor="is_primary" className="text-sm font-medium text-gray-900 dark:text-white cursor-pointer">
                  Mark as Primary Contact
                </label>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-white/5">
                <Button type="button" variant="ghost" className="flex-1" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" className="flex-1" loading={saveMutation.isPending}>
                  Save Contact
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
