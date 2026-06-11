import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { Calendar, User, Clock, CheckCircle } from 'lucide-react';
import api from '../../lib/axios';
import Button from '../../components/ui/Button';

export default function BookAppointment() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [selectedDept, setSelectedDept] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(null);
  const [reason, setReason] = useState('');

  // Fetch departments
  const { data: departments, isLoading: isLoadingDepts } = useQuery({
    queryKey: ['departments'],
    queryFn: () => api.get('/api/v1/departments/').then(res => res.data)
  });

  // Fetch doctors for department
  const { data: doctorsData, isLoading: isLoadingDocs } = useQuery({
    queryKey: ['doctors', selectedDept],
    queryFn: () => api.get(`/api/v1/doctors/?department_id=${selectedDept}`).then(res => res.data.items),
    enabled: !!selectedDept,
  });

  // Mock available slots
  const availableSlots = ['09:00', '09:30', '10:00', '11:30', '14:00', '15:30', '16:00'];

  const bookMutation = useMutation({
    mutationFn: (data) => api.post('/api/v1/appointments/', data),
    onSuccess: () => {
      toast.success('Appointment booked successfully!');
      navigate('/patient');
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to book appointment');
    }
  });

  const handleBook = () => {
    if (!selectedDoctor || !selectedDate || !selectedTime) {
      return toast.error('Please complete all fields');
    }
    bookMutation.mutate({
      doctor_id: selectedDoctor.id,
      department_id: selectedDept,
      appointment_date: format(selectedDate, 'yyyy-MM-dd'),
      appointment_time: `${selectedTime}:00`,
      appointment_type: 'IN_PERSON',
      reason: reason
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Book Appointment</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Schedule a consultation with our specialists.</p>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-between mb-8 relative">
        <div className="absolute top-1/2 left-0 w-full h-1 bg-gray-200 dark:bg-gray-800 -z-10 -translate-y-1/2"></div>
        <div className="absolute top-1/2 left-0 h-1 bg-primary-500 -z-10 -translate-y-1/2 transition-all duration-300" style={{ width: `${((step - 1) / 3) * 100}%` }}></div>
        
        {[
          { num: 1, label: 'Department' },
          { num: 2, label: 'Doctor' },
          { num: 3, label: 'Date & Time' },
          { num: 4, label: 'Confirm' }
        ].map((s) => (
          <div key={s.num} className="flex flex-col items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-colors duration-300 ${
              step >= s.num ? 'bg-primary-500 text-white shadow-glow-sm' : 'bg-white dark:bg-dark-surface text-gray-400 border-2 border-gray-200 dark:border-gray-700'
            }`}>
              {step > s.num ? <CheckCircle size={20} /> : s.num}
            </div>
            <span className={`mt-2 text-sm font-medium ${step >= s.num ? 'text-primary-600 dark:text-primary-400' : 'text-gray-500'}`}>
              {s.label}
            </span>
          </div>
        ))}
      </div>

      <div className="glass-card p-6 md:p-8 min-h-[400px]">
        {/* Step 1: Department */}
        {step === 1 && (
          <div className="animate-fade-in">
            <h3 className="section-title mb-6">Select Department</h3>
            {isLoadingDepts ? (
              <div className="text-center py-10 text-gray-500">Loading departments...</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {departments?.map((dept) => (
                  <button
                    key={dept.id}
                    onClick={() => { setSelectedDept(dept.id); setStep(2); }}
                    className="p-4 rounded-xl border-2 border-transparent bg-surface-secondary dark:bg-dark-surface2 hover:border-primary-400 transition-all text-left group"
                  >
                    <h4 className="font-bold text-gray-900 dark:text-white group-hover:text-primary-600 transition-colors">{dept.name}</h4>
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">{dept.description || 'Specialized care.'}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 2: Doctor */}
        {step === 2 && (
          <div className="animate-fade-in-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="section-title">Select Doctor</h3>
              <button onClick={() => setStep(1)} className="text-sm text-gray-500 hover:text-primary-600">Back</button>
            </div>
            {isLoadingDocs ? (
              <div className="text-center py-10 text-gray-500">Loading doctors...</div>
            ) : doctorsData?.length === 0 ? (
              <div className="text-center py-10 text-gray-500">No doctors available in this department.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {doctorsData?.map((doc) => (
                  <button
                    key={doc.id}
                    onClick={() => { setSelectedDoctor(doc); setStep(3); }}
                    className="p-4 rounded-xl border border-gray-200 dark:border-white/10 hover:border-primary-500 flex items-center gap-4 transition-all text-left"
                  >
                    <div className="w-16 h-16 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden shrink-0">
                      <img src={doc.profile_picture || `https://ui-avatars.com/api/?name=${doc.full_name}&background=random`} alt={doc.full_name} />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 dark:text-white">Dr. {doc.full_name}</h4>
                      <p className="text-sm text-gray-500">{doc.specialization}</p>
                      <div className="flex items-center gap-1 text-sm text-yellow-500 mt-1">
                        ★ {doc.rating || 'New'} ({doc.total_reviews} reviews)
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 3: Date & Time */}
        {step === 3 && (
          <div className="animate-fade-in-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="section-title">Select Date & Time</h3>
              <button onClick={() => setStep(2)} className="text-sm text-gray-500 hover:text-primary-600">Back</button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Select Date</label>
                <DatePicker
                  selected={selectedDate}
                  onChange={(date) => setSelectedDate(date)}
                  minDate={new Date()}
                  inline
                  calendarClassName="!border-none !font-sans !bg-white dark:!bg-dark-surface shadow-sm rounded-xl p-2"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Select Time</label>
                <div className="grid grid-cols-3 gap-3">
                  {availableSlots.map(time => (
                    <button
                      key={time}
                      onClick={() => setSelectedTime(time)}
                      className={`py-2 rounded-lg text-sm font-medium transition-colors ${
                        selectedTime === time 
                          ? 'bg-primary-500 text-white' 
                          : 'bg-surface-secondary dark:bg-dark-surface2 text-gray-700 dark:text-gray-300 hover:bg-primary-100 dark:hover:bg-primary-900/30'
                      }`}
                    >
                      {time}
                    </button>
                  ))}
                </div>

                <div className="mt-8">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Reason for Visit (Optional)</label>
                  <textarea
                    rows="3"
                    className="input w-full resize-none"
                    placeholder="Briefly describe your symptoms..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  ></textarea>
                </div>

                <div className="mt-8 flex justify-end">
                  <Button onClick={() => setStep(4)} disabled={!selectedTime}>
                    Continue
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Confirm */}
        {step === 4 && (
          <div className="animate-fade-in-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="section-title">Confirm Appointment</h3>
              <button onClick={() => setStep(3)} className="text-sm text-gray-500 hover:text-primary-600">Back</button>
            </div>

            <div className="bg-surface-secondary dark:bg-dark-surface2 rounded-2xl p-6 border border-gray-200 dark:border-white/10 mb-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Doctor</p>
                  <p className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                    <User size={18} className="text-primary-500" />
                    Dr. {selectedDoctor?.full_name}
                  </p>
                  <p className="text-sm text-gray-500 ml-6">{selectedDoctor?.specialization}</p>
                </div>
                
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Date & Time</p>
                  <p className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                    <Calendar size={18} className="text-primary-500" />
                    {format(selectedDate, 'EEEE, MMM d, yyyy')}
                  </p>
                  <p className="text-sm text-gray-500 ml-6 flex items-center gap-1">
                    <Clock size={14} /> {selectedTime}
                  </p>
                </div>
                
                <div className="md:col-span-2">
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Consultation Fee</p>
                  <p className="font-bold text-lg text-green-600 dark:text-green-400">
                    ₹{selectedDoctor?.consultation_fee || '0.00'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-4">
              <Button variant="secondary" onClick={() => setStep(3)}>Back</Button>
              <Button loading={bookMutation.isPending} onClick={handleBook}>
                Confirm Booking
              </Button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
