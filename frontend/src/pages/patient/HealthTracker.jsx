import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Activity, Heart, Thermometer, Droplet, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

import Portal from '../../components/ui/Portal';

export default function HealthTracker() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    heart_rate_bpm: '',
    blood_pressure_systolic: '',
    blood_pressure_diastolic: '',
    temperature_celsius: '',
    sugar_level_mg_dl: ''
  });

  const { data: metricsData, isLoading } = useQuery({
    queryKey: ['patient-health-metrics'],
    queryFn: () => api.get('/api/v1/health-tracker/').then(res => res.data),
    initialData: { items: [] }
  });

  const metrics = Array.isArray(metricsData) ? metricsData : (metricsData.items || []);

  const saveMutation = useMutation({
    mutationFn: (data) => api.post('/api/v1/health-tracker/', data),
    onSuccess: () => {
      toast.success('Health metric logged');
      queryClient.invalidateQueries({ queryKey: ['patient-health-metrics'] });
      setIsModalOpen(false);
      setFormData({
        heart_rate_bpm: '',
        blood_pressure_systolic: '',
        blood_pressure_diastolic: '',
        temperature_celsius: '',
        sugar_level_mg_dl: ''
      });
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to log metric')
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {};
    if (formData.heart_rate_bpm) payload.heart_rate_bpm = parseInt(formData.heart_rate_bpm);
    if (formData.blood_pressure_systolic) payload.blood_pressure_systolic = parseInt(formData.blood_pressure_systolic);
    if (formData.blood_pressure_diastolic) payload.blood_pressure_diastolic = parseInt(formData.blood_pressure_diastolic);
    if (formData.temperature_celsius) payload.temperature_celsius = parseFloat(formData.temperature_celsius);
    if (formData.sugar_level_mg_dl) payload.sugar_level_mg_dl = parseFloat(formData.sugar_level_mg_dl);
    
    saveMutation.mutate(payload);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="page-header flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Health Tracker</h1>
        <Button className="flex items-center gap-1" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} /> Log Metric
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="text-center p-6 bg-gradient-to-br from-red-50 to-white dark:from-red-900/10 dark:to-dark-surface border-red-100 dark:border-red-900/30">
          <Heart className="mx-auto text-red-500 mb-2" size={32} />
          <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Avg Heart Rate</p>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            {metrics.length > 0 && metrics[0].heart_rate_bpm ? metrics[0].heart_rate_bpm : '--'} <span className="text-base text-gray-500 font-normal">bpm</span>
          </h2>
        </Card>
        
        <Card className="text-center p-6 bg-gradient-to-br from-blue-50 to-white dark:from-blue-900/10 dark:to-dark-surface border-blue-100 dark:border-blue-900/30">
          <Activity className="mx-auto text-blue-500 mb-2" size={32} />
          <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Blood Pressure</p>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            {metrics.length > 0 && metrics[0].blood_pressure_systolic ? `${metrics[0].blood_pressure_systolic}/${metrics[0].blood_pressure_diastolic}` : '--/--'} <span className="text-base text-gray-500 font-normal">mmHg</span>
          </h2>
        </Card>

        <Card className="text-center p-6 bg-gradient-to-br from-orange-50 to-white dark:from-orange-900/10 dark:to-dark-surface border-orange-100 dark:border-orange-900/30">
          <Thermometer className="mx-auto text-orange-500 mb-2" size={32} />
          <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Temperature</p>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            {metrics.length > 0 && metrics[0].temperature_celsius ? metrics[0].temperature_celsius : '--'} <span className="text-base text-gray-500 font-normal">°C</span>
          </h2>
        </Card>

        <Card className="text-center p-6 bg-gradient-to-br from-teal-50 to-white dark:from-teal-900/10 dark:to-dark-surface border-teal-100 dark:border-teal-900/30">
          <Droplet className="mx-auto text-teal-500 mb-2" size={32} />
          <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Blood Sugar</p>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            {metrics.length > 0 && metrics[0].sugar_level_mg_dl ? metrics[0].sugar_level_mg_dl : '--'} <span className="text-base text-gray-500 font-normal">mg/dL</span>
          </h2>
        </Card>
      </div>

      <Card>
        <h3 className="section-title mb-4">Recent Logs</h3>
        {isLoading ? (
          <div className="text-center text-gray-500 p-4">Loading logs...</div>
        ) : metrics.length === 0 ? (
          <div className="text-center text-gray-500 p-8">No health metrics logged yet.</div>
        ) : (
          <div className="space-y-3">
            {metrics.map((log) => (
              <div key={log.id} className="flex justify-between items-center p-4 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/5">
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">{new Date(log.recorded_at).toLocaleString()}</p>
                  <div className="flex gap-4 mt-2 text-sm text-gray-600 dark:text-gray-400">
                    {log.heart_rate_bpm && <span>HR: {log.heart_rate_bpm} bpm</span>}
                    {log.blood_pressure_systolic && <span>BP: {log.blood_pressure_systolic}/{log.blood_pressure_diastolic}</span>}
                    {log.temperature_celsius && <span>Temp: {log.temperature_celsius}°C</span>}
                    {log.sugar_level_mg_dl && <span>Sugar: {log.sugar_level_mg_dl} mg/dL</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Log Metric Modal */}
      {isModalOpen && (
        <Portal>
        <div className="modal-overlay z-[100]">
          <div className="modal-panel max-w-md animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Log Health Metric</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Heart Rate (bpm)</label>
                <input 
                  type="number" 
                  className="input"
                  value={formData.heart_rate_bpm}
                  onChange={e => setFormData({...formData, heart_rate_bpm: e.target.value})}
                  placeholder="e.g. 72"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Systolic BP</label>
                  <input 
                    type="number" 
                    className="input"
                    value={formData.blood_pressure_systolic}
                    onChange={e => setFormData({...formData, blood_pressure_systolic: e.target.value})}
                    placeholder="e.g. 120"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Diastolic BP</label>
                  <input 
                    type="number" 
                    className="input"
                    value={formData.blood_pressure_diastolic}
                    onChange={e => setFormData({...formData, blood_pressure_diastolic: e.target.value})}
                    placeholder="e.g. 80"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Temperature (°C)</label>
                <input 
                  type="number" 
                  step="0.1"
                  className="input"
                  value={formData.temperature_celsius}
                  onChange={e => setFormData({...formData, temperature_celsius: e.target.value})}
                  placeholder="e.g. 36.6"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Blood Sugar (mg/dL)</label>
                <input 
                  type="number" 
                  step="0.1"
                  className="input"
                  value={formData.sugar_level_mg_dl}
                  onChange={e => setFormData({...formData, sugar_level_mg_dl: e.target.value})}
                  placeholder="e.g. 95"
                />
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-100 dark:border-white/5">
                <Button type="button" variant="ghost" className="flex-1" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" className="flex-1" loading={saveMutation.isPending}>
                  Save Log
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
