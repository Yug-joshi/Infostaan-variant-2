import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { MENTORS_DATA, Mentor } from '../data/mentorsData';
import { MentorBookingCard, type MentorBookingPayload } from './MentorBookingCard';

export const MENTOR_BOOKING_STORAGE_KEY = 'infostaan_pending_mentor_booking_v1';

interface MentorDetailScreenProps {
  onNavigate: (path: string) => void;
}

export const MentorDetailScreen: React.FC<MentorDetailScreenProps> = ({ onNavigate }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const mentor: Mentor =
    MENTORS_DATA.find((m) => m.id === id) || MENTORS_DATA[0];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id, mentor]);

  const handleBooking = (booking: MentorBookingPayload) => {
    try {
      sessionStorage.setItem(MENTOR_BOOKING_STORAGE_KEY, JSON.stringify(booking));
    } catch {
      // Fall back to router state if sessionStorage is unavailable
    }

    navigate('/checkout?type=mentor', {
      state: { mentorBooking: booking },
    });
  };

  return (
    <main className="w-full pt-20 sm:pt-24 pb-20 bg-slate-50 dark:bg-[#070D18] min-h-screen text-slate-900 dark:text-[#F4F7FB] transition-colors duration-200">
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Top Back Navigation */}
        <div className="flex items-center justify-between mb-8 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#0D1828] text-slate-700 dark:text-[#A9B8CA] border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-[#161c27] text-xs sm:text-sm font-bold transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Mentors</span>
          </button>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 text-[#007DCC] dark:text-[#86cfff] text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            <span>Infostaan Verified Mentor</span>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left">
          {/* Left 2 Cols: Mentor Details */}
          <div className="lg:col-span-2 space-y-8">
            <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#0D1828] border border-slate-200 dark:border-white/10 shadow-sm flex flex-col sm:flex-row items-start sm:items-center gap-6">
              <div className="relative shrink-0">
                <img
                  src={mentor.avatar}
                  alt={mentor.name}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover"
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-900/40 text-[#007DCC] dark:text-[#86cfff] text-xs font-bold">
                    {mentor.area}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-[#A9B8CA] text-xs font-medium">
                    {mentor.experience} Experience
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-[#F4F7FB]">
                  {mentor.name}
                </h1>

                <p className="text-sm font-semibold text-[#007DCC] dark:text-[#86cfff] flex items-center gap-2">
                  <Briefcase className="w-4 h-4 shrink-0" />
                  <span>{mentor.role} at {mentor.company}</span>
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#0D1828] border border-slate-200 dark:border-white/10 shadow-sm space-y-4">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-[#F4F7FB]">
                About {mentor.name}
              </h2>
              <p className="text-sm text-slate-600 dark:text-[#A9B8CA] leading-relaxed">
                {mentor.about}
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#0D1828] border border-slate-200 dark:border-white/10 shadow-sm space-y-5">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-[#F4F7FB]">
                What You Will Get in 1:1 Session
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {mentor.highlights.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-[#161c27] border border-slate-100 dark:border-white/5 flex items-start gap-3"
                  >
                    <CheckCircle2 className="w-5 h-5 text-[#007DCC] dark:text-[#86cfff] shrink-0 mt-0.5" />
                    <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-[#F4F7FB]">
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right 1 Col: Booking Card */}
          <div className="space-y-6">
            <MentorBookingCard mentor={mentor} onBookSession={handleBooking} />
          </div>
        </div>
      </div>
    </main>
  );
};