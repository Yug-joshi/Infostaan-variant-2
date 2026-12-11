import React, { useEffect, useState } from 'react';
import { Calendar, Check, Sparkles, Video } from 'lucide-react';
import { Mentor } from '../data/mentorsData';

interface MentorBookingCardProps {
  mentor: Mentor;
  onBookSession?: (slot: string) => void;
  className?: string;
}

const getSlotParts = (slot: string) => {
  const match = slot.match(/^(.+?)\s+(\d{1,2}:\d{2}\s*[AP]M)\s*-\s*(.+)$/i);

  if (!match) {
    return { schedule: slot, timing: null, duration: null };
  }

  return {
    schedule: match[1].trim(),
    timing: match[2].trim(),
    duration: match[3].trim(),
  };
};

export const MentorBookingCard: React.FC<MentorBookingCardProps> = ({
  mentor,
  onBookSession,
  className = '',
}) => {
  const [selectedSlot, setSelectedSlot] = useState<string>(mentor.availableSlots[0] ?? '');
  const [isBooked, setIsBooked] = useState(false);

  useEffect(() => {
    setSelectedSlot(mentor.availableSlots[0] ?? '');
    setIsBooked(false);
  }, [mentor]);

  const selectedDuration = selectedSlot.match(/(\d+)\s*min/i)?.[1] ?? '30';
  const sessionFee = selectedDuration === '60' ? mentor.price60 : mentor.price30;

  const handleBooking = () => {
    setIsBooked(true);
    onBookSession?.(selectedSlot);
  };

  return (
    <div
      className={`p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#0D1828] border border-slate-200 dark:border-white/10 shadow-lg sticky top-24 space-y-6 ${className}`.trim()}
    >
      <div className="border-b border-slate-100 dark:border-white/10 pb-5">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          Session Fee
        </span>
        <div className="flex items-baseline gap-1 mt-1">
          <span className="text-3xl font-black text-slate-900 dark:text-[#F4F7FB]">
            ₹{sessionFee}
          </span>
          <span className="text-xs font-semibold text-slate-500">
            / {selectedDuration} min 1:1 session
          </span>
        </div>
        <p className="text-[11px] font-medium text-slate-500 dark:text-[#71839A] mt-2">
          30 min: ₹{mentor.price30} • 60 min: ₹{mentor.price60}
        </p>
      </div>

      {/* Slot Selector */}
      <div>
        <h3 className="text-xs font-bold text-slate-900 dark:text-[#F4F7FB] uppercase tracking-wider mb-3 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#007DCC]" />
          <span>Select Time Slot</span>
        </h3>

        <div className="grid grid-cols-2 gap-2">
          {mentor.availableSlots.map((slot) => {
            const { schedule, timing, duration } = getSlotParts(slot);
            const isSelected = selectedSlot === slot;

            return (
              <button
                key={slot}
                type="button"
                onClick={() => setSelectedSlot(slot)}
                className={`p-3 rounded-xl text-xs font-bold transition-all text-center ${
                  isSelected
                    ? 'bg-[#007DCC] text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-[#A9B8CA] hover:bg-slate-200 dark:hover:bg-white/10'
                }`}
              >
                {timing ? (
                  <span className="flex flex-col gap-1">
                    <span className="text-[13px] font-bold leading-snug opacity-90">
                      {schedule}
                    </span>
                    <span
                      className={`text-xs font-extrabold ${
                        isSelected
                          ? 'text-amber-100'
                          : 'text-amber-600 dark:text-amber-300'
                      }`}
                    >
                      {timing} - {duration}
                    </span>
                  </span>
                ) : (
                  slot
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Session Inclusions */}
      <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-white/10 text-xs text-slate-500 dark:text-[#71839A]">
        <div className="flex items-center gap-2">
          <Video className="w-4 h-4 text-[#007DCC]" />
          <span>Private Google Meet Call</span>
        </div>
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-500" />
          <span>Actionable Follow-up Summary</span>
        </div>
      </div>

      {/* CTA Button */}
      {isBooked ? (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 text-center space-y-2">
          <div className="flex items-center justify-center gap-2 font-bold text-sm">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>Session Booked!</span>
          </div>
          <p className="text-xs">Meet link sent to your email for {selectedSlot}.</p>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleBooking}
          className="w-full py-4 rounded-2xl bg-[#007DCC] hover:bg-[#006cb0] text-white font-extrabold text-sm transition-all shadow-md active:scale-95 text-center"
        >
          Book One on One Session
        </button>
      )}
    </div>
  );
};
