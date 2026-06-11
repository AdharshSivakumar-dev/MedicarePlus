import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar as CalendarIcon, Clock, Edit2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

import Portal from '../../components/ui/Portal';

export default function DoctorSchedule() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDay, setEditingDay] = useState(0); // 0 = Monday
  const [formData, setFormData] = useState({
    start_time: '09:00',
    end_time: '17:00',
    slot_duration_minutes: 30,
    is_available: true
  });

  const { data: schedule, isLoading } = useQuery({
    queryKey: ['doctor-schedule'],
    queryFn: () => api.get('/api/v1/schedules/me').then(res => res.data),
    initialData: []
  });

  const mutation = useMutation({
    mutationFn: (data) => api.post('/api/v1/schedules/', data),
    onSuccess: () => {
      toast.success('Schedule updated successfully');
      queryClient.invalidateQueries({ queryKey: ['doctor-schedule'] });
      setIsModalOpen(false);
    },
    onError: (err) => {
      const detail = err.response?.data?.detail;
      const errMsg = Array.isArray(detail) ? detail[0]?.msg : detail;
      toast.error(errMsg || 'Failed to update schedule');
    }
  });

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const enumDays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

  const openModal = (dayIndex) => {
    const daySchedule = schedule.find(s => s.day_of_week === enumDays[dayIndex]);
    if (daySchedule) {
      setFormData({
        start_time: daySchedule.start_time.substring(0, 5),
        end_time: daySchedule.end_time.substring(0, 5),
        slot_duration_minutes: daySchedule.slot_duration_minutes,
        is_available: daySchedule.is_available
      });
    } else {
      setFormData({
        start_time: '09:00',
        end_time: '17:00',
        slot_duration_minutes: 30,
        is_available: false
      });
    }
    setEditingDay(dayIndex);
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    mutation.mutate({
      day_of_week: enumDays[editingDay],
      start_time: formData.start_time + (formData.start_time.length === 5 ? ':00' : ''),
      end_time: formData.end_time + (formData.end_time.length === 5 ? ':00' : ''),
      slot_duration_minutes: Number(formData.slot_duration_minutes),
      is_available: formData.is_available
    });
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="page-header flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Schedule</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {daysOfWeek.map((day, idx) => {
          const daySchedule = schedule.find(s => s.day_of_week === enumDays[idx]);
          const isAvailable = daySchedule && daySchedule.is_available;
          
          return (
            <Card key={day} className={`border-t-4 transition-all duration-200 ${isAvailable ? 'border-t-green-500 hover:shadow-lg' : 'border-t-gray-300 dark:border-t-gray-700 opacity-80'}`}>
              <div className="flex justify-between items-center mb-4 border-b border-gray-100 dark:border-white/5 pb-2">
                <h3 className="font-semibold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                  {day}
                </h3>
                <div className="flex items-center gap-2">
                  <Badge variant={isAvailable ? 'success' : 'neutral'}>
                    {isAvailable ? 'Available' : 'Off'}
                  </Badge>
                  <button 
                    onClick={() => openModal(idx)}
                    className="p-1.5 text-gray-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/10 rounded-lg transition-colors"
                  >
                    <Edit2 size={16} />
                  </button>
                </div>
              </div>

              {isAvailable ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <Clock size={16} className="text-accent-500" />
                    <span className="font-medium">Start:</span> {daySchedule.start_time.substring(0, 5)}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <Clock size={16} className="text-accent-500" />
                    <span className="font-medium">End:</span> {daySchedule.end_time.substring(0, 5)}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <CalendarIcon size={16} className="text-accent-500" />
                    <span className="font-medium">Slot Duration:</span> {daySchedule.slot_duration_minutes} mins
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 text-gray-400 text-sm italic">
                  No availability set for this day.
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Edit Schedule Modal */}
      {isModalOpen && (
        <Portal>
        <div className="modal-overlay">
          <div className="modal-panel max-w-md animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Edit {daysOfWeek[editingDay]} Schedule
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/10">
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Available</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="sr-only peer"
                    checked={formData.is_available}
                    onChange={(e) => setFormData({...formData, is_available: e.target.checked})}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-brand-300 dark:peer-focus:ring-brand-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-brand-500"></div>
                </label>
              </div>

              {formData.is_available && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Time</label>
                      <input 
                        type="time" 
                        required
                        className="input"
                        value={formData.start_time}
                        onChange={(e) => setFormData({...formData, start_time: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Time</label>
                      <input 
                        type="time" 
                        required
                        className="input"
                        value={formData.end_time}
                        onChange={(e) => setFormData({...formData, end_time: e.target.value})}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Slot Duration (mins)</label>
                    <select 
                      className="input"
                      value={formData.slot_duration_minutes}
                      onChange={(e) => setFormData({...formData, slot_duration_minutes: e.target.value})}
                    >
                      <option value="15">15 minutes</option>
                      <option value="30">30 minutes</option>
                      <option value="45">45 minutes</option>
                      <option value="60">1 hour</option>
                    </select>
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-white/5">
                <Button type="button" variant="ghost" className="flex-1" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" className="flex-1" loading={mutation.isPending}>
                  Save Schedule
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
