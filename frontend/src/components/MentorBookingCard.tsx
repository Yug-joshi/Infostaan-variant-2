import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Check, Clock, MessageSquare, Sparkles, Video } from 'lucide-react';
import { Mentor } from '../data/mentorsData';

export interface MentorBookingPayload {
  mentorId: string;
  mentorName: string;
  slot: string;
  slotId: string;
  duration: number;
  price: number;
  timezone: 'IST';
  preferredDate: string;
  backupSlot?: string;
  studentNotes?: string;
}

interface MentorBookingCardProps {
  mentor: Mentor;
  onBookSession?: (booking: MentorBookingPayload) => void;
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

const toIsoDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getNextMatchingDate = (slot: string): string => {
  const isWeekendSlot = /weekend|sat|sun/i.test(slot);
  const candidate = new Date();
  candidate.setDate(candidate.getDate() + 1);

  for (let i = 0; i < 14; i++) {
    const day = candidate.getDay();
    const isWeekend = day === 0 || day === 6;
    if (isWeekendSlot ? isWeekend : !isWeekend) {
      return toIsoDate(candidate);
    }
    candidate.setDate(candidate.getDate() + 1);
  }
  return toIsoDate(candidate);
};

const formatReadableDate = (isoDate: string): string => {
  if (!isoDate) return '';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
};

export const MentorBookingCard: React.FC<MentorBookingCardProps> = ({
  mentor,
  onBookSession,
  className = '',
}) => {
  const defaultSlot = mentor.availableSlots[0] ?? '';
  const [selectedSlot, setSelectedSlot] = useState<string>(defaultSlot);
  const [backupSlot, setBackupSlot] = useState<string>('');
  const [preferredDate, setPreferredDate] = useState<string>(() =>
    getNextMatchingDate(defaultSlot)
  );
  const [studentNotes, setStudentNotes] = useState<string>('');
  const [bookedPayload, setBookedPayload] = useState<MentorBookingPayload | null>(null);

  useEffect(() => {
    const nextDefault = mentor.availableSlots[0] ?? '';
    setSelectedSlot(nextDefault);
    setBackupSlot('');
    setPreferredDate(getNextMatchingDate(nextDefault));
    setStudentNotes('');
    setBookedPayload(null);
  }, [mentor]);

  const selectedDurationNum = useMemo(() => {
    const parsed = parseInt(selectedSlot.match(/(\d+)\s*min/i)?.[1] ?? '30', 10);
    return Number.isFinite(parsed) ? parsed : 30;
  }, [selectedSlot]);

  const sessionFee = selectedDurationNum === 60 ? mentor.price60 : mentor.price30;
  const minDate = useMemo(() => toIsoDate(new Date()), []);

  const otherSlots = useMemo(
    () => mentor.availableSlots.filter((s) => s !== selectedSlot),
    [mentor.availableSlots, selectedSlot]
  );

  const handleSelectSlot = (slot: string) => {
    setSelectedSlot(slot);
    setPreferredDate(getNextMatchingDate(slot));
    if (backupSlot === slot) setBackupSlot('');
  };

  const handleBooking = () => {
    if (!selectedSlot) return;

    const payload: MentorBookingPayload = {
      mentorId: mentor.id,
      mentorName: mentor.name,
      slot: selectedSlot,
      slotId: `${mentor.id}-${selectedSlot.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      duration: selectedDurationNum,
      price: sessionFee,
      timezone: 'IST',
      preferredDate,
      backupSlot: backupSlot || undefined,
      studentNotes: studentNotes.trim() || undefined,
    };

    setBookedPayload(payload);
    onBookSession?.(payload);
  };

  return (
    <div
      className={`p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#0D1828] border border-slate-200 dark:border-white/10 shadow-lg sticky top-24 space-y-5 text-left ${className}`.trim()}
    >
      {/* Dynamic Session Fee Header */}
      <div className="border-b border-slate-100 dark:border-white/10 pb-4">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          Session Fee
        </span>
        <div className="flex items-baseline gap-1.5 mt-1">
          <span className="text-3xl font-black text-slate-900 dark:text-[#F4F7FB]">
            ₹{sessionFee}
          </span>
          <span className="text-xs font-semibold text-slate-500 dark:text-[#A9B8CA]">
            / {selectedDurationNum} min 1:1 session
          </span>
        </div>
        <p className="text-[11px] font-medium text-slate-500 dark:text-[#71839A] mt-1.5">
          30 min: ₹{mentor.price30} • 60 min: ₹{mentor.price60}
        </p>
      </div>

      {/* Slot Selector */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-xs font-bold text-slate-900 dark:text-[#F4F7FB] uppercase tracking-wider flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#007DCC]" />
            <span>Select Time Slot</span>
          </h3>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A9B8CA] bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-md">
            <Clock className="w-3 h-3 text-[#007DCC]" />
            IST
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {mentor.availableSlots.map((slot) => {
            const { schedule, timing, duration } = getSlotParts(slot);
            const isSelected = selectedSlot === slot;

            return (
              <button
                key={slot}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectSlot(slot)}
                className={`relative p-3 rounded-xl text-xs font-bold transition-all text-center cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#007DCC]/40 ${isSelected
                    ? 'bg-[#007DCC] text-white shadow-xs ring-1 ring-[#007DCC]'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-[#A9B8CA] hover:bg-slate-200 dark:hover:bg-white/10'
                  }`}
              >
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-white/20 flex items-center justify-center"
                  >
                    <Check className="w-2.5 h-2.5 text-white" />
                  </span>
                )}
                {timing ? (
                  <span className="flex flex-col gap-0.5 pr-2">
                    <span className="text-[12px] font-bold leading-snug opacity-95">
                      {schedule}
                    </span>
                    <span
                      className={`text-[11px] font-extrabold ${isSelected
                          ? 'text-amber-100'
                          : 'text-amber-600 dark:text-amber-300'
                        }`}
                    >
                      {timing} IST
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${isSelected ? 'text-blue-100' : 'text-slate-500 dark:text-[#71839A]'
                        }`}
                    >
                      {duration}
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

      {/* Preferred Date & Optional Backup Slot */}
      {!bookedPayload && (
        <div className="space-y-3 pt-1">
          <div>
            <label
              htmlFor="mentor-preferred-date"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A9B8CA] mb-1"
            >
              Preferred Date
            </label>
            <input
              id="mentor-preferred-date"
              type="date"
              min={minDate}
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#162235] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-900 dark:text-[#F4F7FB] focus:outline-none focus:ring-2 focus:ring-[#007DCC]/40"
            />
          </div>

          {otherSlots.length > 0 && (
            <div>
              <label
                htmlFor="mentor-backup-slot"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A9B8CA] mb-1"
              >
                Backup Slot (Optional)
              </label>
              <select
                id="mentor-backup-slot"
                value={backupSlot}
                onChange={(e) => setBackupSlot(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#162235] border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-900 dark:text-[#F4F7FB] focus:outline-none focus:ring-2 focus:ring-[#007DCC]/40"
              >
                <option value="">No backup needed</option>
                {otherSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot} (IST)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Optional Pre-session Question */}
          <div>
            <label
              htmlFor="mentor-question-box"
              className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#A9B8CA] mb-1"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#007DCC]" />
              <span>Pre-session question (optional)</span>
            </label>
            <textarea
              id="mentor-question-box"
              rows={2}
              maxLength={240}
              value={studentNotes}
              onChange={(e) => setStudentNotes(e.target.value)}
              placeholder={`1 question for ${mentor.name} before the call...`}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#162235] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-[#F4F7FB] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#007DCC]/40 resize-none"
            />
          </div>
        </div>
      )}

      {/* Session Inclusions */}
      <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-white/10 text-xs text-slate-500 dark:text-[#71839A]">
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
      {bookedPayload ? (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 text-center space-y-1.5">
          <div className="flex items-center justify-center gap-2 font-bold text-sm">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>Session Booked!</span>
          </div>
          <p className="text-xs font-medium">
            {bookedPayload.duration} min • ₹{bookedPayload.price} •{' '}
            {formatReadableDate(bookedPayload.preferredDate)}
          </p>
          <p className="text-[11px] opacity-90">
            Meet link sent for {bookedPayload.slot} ({bookedPayload.timezone}).
          </p>
          {bookedPayload.studentNotes && (
            <p className="text-[11px] italic pt-1 border-t border-emerald-200/70 dark:border-emerald-700/40">
              “{bookedPayload.studentNotes}”
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            disabled={!selectedSlot}
            onClick={handleBooking}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#007DCC] hover:bg-[#006cb0] text-white font-extrabold text-sm transition-all shadow-md active:scale-95 text-center disabled:opacity-50 cursor-pointer"
          >
            Book {selectedDurationNum} min Session • ₹{sessionFee}
          </button>
          <p className="text-[11px] text-center text-slate-500 dark:text-[#71839A] leading-snug">
            Free reschedule up to 24 hrs before the call. Full refund if cancelled 12+ hrs in advance.
          </p>
        </div>
      )}
    </div>
  );
};