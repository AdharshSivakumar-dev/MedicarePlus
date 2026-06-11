import { useState } from 'react';
import { useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js';
import toast from 'react-hot-toast';
import { X } from 'lucide-react';
import api from '../../lib/axios';

export default function CheckoutModal({ billId, onClose, onSuccess }) {
  const stripe = useStripe();
  const elements = useElements();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsLoading(true);

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required', // Avoid full page redirect if possible
    });

    if (error) {
      toast.error(error.message);
      setIsLoading(false);
    } else if (paymentIntent && paymentIntent.status === 'succeeded') {
      try {
        // Tell backend payment is successful
        await api.put(`/api/v1/billing/${billId}/pay`, {
          payment_method: 'CARD',
          stripe_payment_intent_id: paymentIntent.id
        });
        toast.success("Payment successful!");
        onSuccess();
      } catch (err) {
        toast.error("Payment successful but failed to update bill. Please contact support.");
      }
      setIsLoading(false);
    } else {
      setIsLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-panel max-w-md">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
          <X size={20} />
        </button>
        <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Complete Payment</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <PaymentElement />
          <button 
            type="submit" 
            disabled={isLoading || !stripe || !elements} 
            className="btn-primary w-full mt-4"
          >
            {isLoading ? "Processing..." : "Pay Now"}
          </button>
        </form>
      </div>
    </div>
  );
}
