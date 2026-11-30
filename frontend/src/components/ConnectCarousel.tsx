
import React, { useState } from 'react';
import { ArrowRight, ShieldCheck, UserPlus } from 'lucide-react';
import { MENTORS_DATA } from '../data/mentorsData';

interface ConnectCarouselProps {
  onNavigate: (path: string) => void;
}

// Only display the two real mentors.
const visibleMentors = MENTORS_DATA.filter((mentor) => {
  const name = mentor.name.toLowerCase();

  return (
    name.includes('riddhi') ||
    (name.includes('devang') && name.includes('manjrekar'))
  );
});

// Three distinct tiles repeated to create a seamless marquee.
const carouselItems = Array.from({ length: 3 }, (_, copyIndex) => [
  ...visibleMentors.map((mentor) => ({
    type: 'mentor' as const,
    mentor,
    key: `${copyIndex}-${mentor.id}`,
  })),
  {
    type: 'comingSoon' as const,
    key: `${copyIndex}-coming-soon`,
  },
]).flat();

export const ConnectCarousel: React.FC<ConnectCarouselProps> = ({ onNavigate }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <section className="w-full py-10 bg-transparent text-slate-900 dark:text-[#F4F7FB] transition-colors duration-200 overflow-hidden relative select-none">

      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-33.333%); }
        }

        .animate-marquee-smooth {
          animation: marquee 32s linear infinite;
        }

        .paused-marquee {
          animation-play-state: paused !important;
        }
      `}</style>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10 text-left">
          <div className="max-w-2xl">

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-900/20 border border-amber-200/60 dark:border-amber-700/40 text-amber-700 dark:text-amber-400 text-[11px] font-extrabold uppercase tracking-widest mb-2.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>INFOSTAAN CONNECT</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-[#F8FAFC]">
              Personal Guidance
            </h2>

            <p className="text-xs sm:text-base text-slate-600 dark:text-[#A9B8CA] mt-1.5 leading-relaxed">
              Talk to experienced people who can help you with your education, career or next step.
            </p>
          </div>

          {/* Action Button */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-white hover:text-amber-600 dark:hover:text-amber-400 transition-colors group"
            >
              <span>View all mentors</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>

        {/* Marquee Track */}
        <div
          className="relative w-full overflow-hidden py-2"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onTouchStart={() => setIsHovered(true)}
          onTouchEnd={() => setIsHovered(false)}
        >
          <div
            className={`flex gap-3 sm:gap-4 w-max animate-marquee-smooth ${
              isHovered ? 'paused-marquee' : ''
            }`}
          >
            {carouselItems.map((item) => {

              {/* Coming Soon Tile */}
              if (item.type === 'comingSoon') {
                return (
                  <div
                    key={item.key}
                    className="w-[min(78vw,280px)] sm:w-[min(42vw,280px)] md:w-[calc((100vw-5rem)/3)] lg:w-[calc((100%-4rem)/5)] xl:w-52 shrink-0 min-h-[220px] flex flex-col items-center justify-center p-5 rounded-2xl bg-slate-50 dark:bg-[#111A28] border border-dashed border-slate-300 dark:border-white/20 text-center"
                  >
                    <div className="w-14 h-14 rounded-full bg-slate-200 dark:bg-white/5 flex items-center justify-center mb-4">
                      <UserPlus className="w-6 h-6 text-slate-400 dark:text-[#71839A]" />
                    </div>

                    <h3 className="text-sm font-extrabold text-slate-700 dark:text-[#F8FAFC] mb-2">
                      More Mentors Coming Soon
                    </h3>

                    <p className="text-[11px] text-slate-500 dark:text-[#71839A] leading-relaxed">
                      New professionals joining Infostaan Connect.
                    </p>

                    <span className="mt-4 px-3 py-1 rounded-full bg-slate-200 dark:bg-white/5 text-slate-500 dark:text-[#A9B8CA] text-[9px] font-bold uppercase tracking-widest">
                      Coming Soon
                    </span>
                  </div>
                );
              }

              const m = item.mentor;

              return (
                <div
                  key={item.key}
                  onClick={() => onNavigate(`/mentor/${m.id}`)}
                  className="w-[min(78vw,280px)] sm:w-[min(42vw,280px)] md:w-[calc((100vw-5rem)/3)] lg:w-[calc((100%-4rem)/5)] xl:w-52 shrink-0 flex flex-col justify-between p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-[#111A28] border border-slate-200 dark:border-white/10 hover:border-amber-400/50 transition-all duration-200 shadow-sm hover:shadow-md text-left cursor-pointer group"
                >
                  <div>
                    {/* Avatar + Name */}
                    <div className="flex items-center gap-3 mb-3">
                      <div className="relative shrink-0">
                        <img
                          src={m.avatar}
                          alt={m.name}
                          className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover transition-all"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#F8FAFC] line-clamp-2 break-words leading-tight group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                          {m.name}
                        </h3>

                        <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 line-clamp-2 break-words leading-tight mt-0.5">
                          {m.role}
                        </p>
                      </div>
                    </div>

                    {/* Specialty */}
                    <div className="mb-2.5">
                      <span className="block max-w-full px-2.5 py-1 rounded-md bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-[#A9B8CA] text-[10px] font-semibold line-clamp-2 break-words leading-snug">
                        {m.area}
                      </span>
                    </div>

                    {/* Description */}
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#71839A] line-clamp-2 leading-snug mb-4">
                      {m.desc}
                    </p>
                  </div>

                  {/* Connect CTA */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate(`/mentor/${m.id}`);
                    }}
                    className="w-full py-2 rounded-xl bg-slate-950 hover:bg-black text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 active:scale-95"
                  >
                    <span>Connect</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
