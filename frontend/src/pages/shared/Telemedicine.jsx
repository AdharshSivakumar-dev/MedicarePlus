import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import DailyIframe from '@daily-co/daily-js';
import { Video, AlertCircle, Loader2 } from 'lucide-react';
import api from '../../lib/axios';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

export default function Telemedicine() {
  const { id } = useParams(); // appointment_id
  const navigate = useNavigate();
  const { userRole } = useAuth();
  const callContainerRef = useRef(null);
  const callFrameRef = useRef(null);
  const [error, setError] = useState(null);
  const [joined, setJoined] = useState(false);

  // Fetch session
  const { data: session, isLoading, refetch } = useQuery({
    queryKey: ['telemedicine-session', id],
    queryFn: async () => {
      try {
        const res = await api.get(`/api/v1/telemedicine/session/${id}`);
        return res.data;
      } catch (err) {
        if (err.response?.status === 404 && userRole === 'doctor') {
          // Create session if it doesn't exist and we are the doctor
          const createRes = await api.post(`/api/v1/telemedicine/session?appointment_id=${id}`);
          return createRes.data;
        }
        throw err;
      }
    },
    retry: false
  });

  useEffect(() => {
    if (!session || !callContainerRef.current || callFrameRef.current) return;

    const token = userRole === 'doctor' ? session.host_token : session.participant_token;

    callFrameRef.current = DailyIframe.createFrame(callContainerRef.current, {
      iframeStyle: {
        width: '100%',
        height: '100%',
        border: '0',
        borderRadius: '0.75rem',
      },
      showLeaveButton: true,
      showFullscreenButton: true,
    });

    callFrameRef.current.on('joined-meeting', () => setJoined(true));
    callFrameRef.current.on('left-meeting', () => {
      setJoined(false);
      navigate(-1);
    });
    callFrameRef.current.on('error', (e) => {
      console.error('Daily error', e);
      setError('An error occurred with the video call.');
    });

    callFrameRef.current.join({ url: session.daily_room_url, token }).catch((e) => {
      console.error('Failed to join', e);
      setError('Failed to join the meeting room. Please ensure the token is valid.');
    });

    return () => {
      if (callFrameRef.current) {
        callFrameRef.current.destroy();
        callFrameRef.current = null;
      }
    };
  }, [session, userRole, navigate]);

  return (
    <div className="space-y-6 h-[calc(100vh-8rem)] flex flex-col animate-fade-in-up">
      <div className="page-header flex justify-between items-center shrink-0">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Video className="text-brand-500" /> Virtual Consultation
        </h1>
        <div className="flex items-center gap-2 text-sm font-medium bg-red-100 text-red-600 px-3 py-1 rounded-full animate-pulse">
          <div className="w-2 h-2 rounded-full bg-red-500"></div> LIVE
        </div>
      </div>

      <Card className="flex-1 overflow-hidden relative p-0 bg-gray-900 shadow-large border-0">
        {isLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white/70 space-y-4">
            <Loader2 size={48} className="animate-spin text-brand-500" />
            <p>Initializing secure connection...</p>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white/70 space-y-4 bg-gray-900">
            <AlertCircle size={48} className="text-red-500" />
            <p>{error}</p>
            {userRole === 'patient' && <p className="text-sm">The doctor might not have started the session yet. Try refreshing.</p>}
            <Button onClick={() => refetch()}>Try Again</Button>
            <Button variant="ghost" onClick={() => navigate(-1)}>Go Back</Button>
          </div>
        )}

        {!isLoading && !session && !error && userRole === 'patient' && (
           <div className="absolute inset-0 flex flex-col items-center justify-center text-white/70 space-y-4 bg-gray-900">
             <Video size={48} className="text-gray-600" />
             <p className="text-lg">The doctor hasn't joined the call yet.</p>
             <p className="text-sm">Please wait here. We'll connect you as soon as the doctor starts the session.</p>
             <Button variant="primary" onClick={() => refetch()} className="mt-4">Check Again</Button>
             <Button variant="ghost" onClick={() => navigate(-1)}>Go Back</Button>
           </div>
        )}

        <div ref={callContainerRef} className="w-full h-full" />
      </Card>
    </div>
  );
}
