import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { GharButton } from '../components/UI';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';

export function OTPScreen() {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(30);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const phone = location.state?.phone || 'XXXXXXXXXX';

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const token = otp.join('');
    if (token.length === 6) {
      setIsLoading(true);
      try {
        const { error } = await supabase.auth.verifyOtp({
          phone: `+91${phone}`,
          token,
          type: 'sms',
        });
        
        if (error) throw error;
        
        toast.success('Verified successfully!');
        navigate('/setup/family');
      } catch (error: any) {
        toast.error(error.message || 'Invalid OTP. Please try again.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleResend = async () => {
    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: `+91${phone}`,
      });
      if (error) throw error;
      setTimer(30);
      toast.success('OTP resent successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to resend OTP');
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background p-6">
      <div className="flex-1 flex flex-col items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-sm space-y-8"
        >
          <div className="text-center">
            <h1 className="text-[22px] font-bold text-foreground mb-2">Verify Your Number</h1>
            <p className="text-[14px] text-muted-foreground">OTP sent to +91 {phone}</p>
          </div>

          <div className="flex justify-between gap-2">
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={(el) => { inputs.current[i] = el; }}
                type="tel"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                className="w-[48px] h-[56px] bg-card border border-border focus:border-primary rounded-[10px] text-center text-foreground text-xl font-bold outline-none transition-colors"
              />
            ))}
          </div>

          <div className="text-center">
            {timer > 0 ? (
              <p className="text-[14px] text-muted-foreground">Resend OTP in <span className="text-primary">{timer}s</span></p>
            ) : (
              <button 
                onClick={handleResend}
                className="text-primary text-[14px] font-bold"
              >
                Resend OTP
              </button>
            )}
          </div>

          <GharButton 
            onClick={handleVerify}
            disabled={otp.join('').length !== 6 || isLoading}
            isLoading={isLoading}
          >
            Verify
          </GharButton>
        </motion.div>
      </div>
    </div>
  );
}
