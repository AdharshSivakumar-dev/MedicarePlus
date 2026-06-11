import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Shield, Clock, HeartPulse, Activity, User, PhoneCall } from 'lucide-react';
import Button from '../../components/ui/Button';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-surface-primary dark:bg-dark-bg text-gray-900 dark:text-white font-sans">
      {/* Navigation */}
      <nav className="fixed w-full z-50 bg-white/80 dark:bg-dark-surface/80 backdrop-blur-md border-b border-gray-100 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HeartPulse className="text-primary-600 h-8 w-8" />
            <span className="text-2xl font-bold bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">
              MediCare Plus
            </span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium">
            <a href="#services" className="text-gray-600 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400">Services</a>
            <a href="#about" className="text-gray-600 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400">About Us</a>
            <a href="#testimonials" className="text-gray-600 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400">Testimonials</a>
            <Button variant="outline" className="border-danger-500 text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-500/10 flex items-center gap-2" onClick={() => navigate('/emergency')}>
              <PhoneCall size={16} /> Emergency
            </Button>
            <div className="h-6 w-px bg-gray-200 dark:bg-white/10"></div>
            <Button variant="secondary" onClick={() => navigate('/login')}>Sign In</Button>
            <Button onClick={() => navigate('/register')}>Get Started</Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-primary-100/50 dark:bg-primary-900/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
          <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-accent-100/50 dark:bg-accent-900/20 rounded-full blur-3xl translate-y-1/3 -translate-x-1/3"></div>
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8">
            Healthcare built around <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-accent-600">you and your family.</span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto mb-12">
            Experience the future of medicine with AI-powered diagnostics, immediate virtual consultations, and seamless digital health records.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Button size="lg" className="text-lg px-8 flex items-center justify-center gap-2" onClick={() => navigate('/register')}>
              Book Appointment <ArrowRight size={20} />
            </Button>
            <Button variant="outline" size="lg" className="text-lg px-8 border-gray-200 dark:border-white/10" onClick={() => navigate('/login')}>
              Patient Portal
            </Button>
          </div>
          
          <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 text-left max-w-4xl mx-auto">
            <div className="p-6 rounded-2xl bg-white/50 dark:bg-dark-surface/50 backdrop-blur-xl border border-gray-100 dark:border-white/5 shadow-xl">
              <div className="w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 dark:text-primary-400 mb-4">
                <Clock size={24} />
              </div>
              <h3 className="text-lg font-bold mb-2">24/7 Virtual Care</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Access top-tier medical professionals anytime, anywhere through our telemedicine platform.</p>
            </div>
            <div className="p-6 rounded-2xl bg-white/50 dark:bg-dark-surface/50 backdrop-blur-xl border border-gray-100 dark:border-white/5 shadow-xl">
              <div className="w-12 h-12 rounded-full bg-accent-100 dark:bg-accent-900/30 flex items-center justify-center text-accent-600 dark:text-accent-400 mb-4">
                <Activity size={24} />
              </div>
              <h3 className="text-lg font-bold mb-2">AI Diagnostics</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Powered by Google Gemini, our systems help doctors diagnose with unprecedented accuracy.</p>
            </div>
            <div className="p-6 rounded-2xl bg-white/50 dark:bg-dark-surface/50 backdrop-blur-xl border border-gray-100 dark:border-white/5 shadow-xl">
              <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400 mb-4">
                <Shield size={24} />
              </div>
              <h3 className="text-lg font-bold mb-2">Secure Records</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Your data is encrypted and securely stored, accessible instantly when you need it.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-50 dark:bg-dark-surface border-t border-gray-200 dark:border-white/10 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-gray-500 dark:text-gray-400">© 2026 MediCare Plus. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
