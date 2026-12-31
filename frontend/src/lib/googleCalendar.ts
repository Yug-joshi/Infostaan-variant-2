import type { MentorBookingPayload } from '../components/MentorBookingCard';

export function downloadBookingIcs(booking: MentorBookingPayload, zoomJoinUrl?: string) {
    const timeMatch = booking.slot.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    let hours = 20;
    let minutes = 0;

    if (timeMatch) {
        hours = parseInt(timeMatch[1], 10);
        minutes = parseInt(timeMatch[2], 10);
        const meridiem = timeMatch[3].toUpperCase();
        if (meridiem === 'PM' && hours < 12) hours += 12;
        if (meridiem === 'AM' && hours === 12) hours = 0;
    }

    const [year, month, day] = booking.preferredDate.split('-').map(Number);
    const startUtc = new Date(Date.UTC(year, month - 1, day, hours - 5, minutes - 30));
    const endUtc = new Date(startUtc.getTime() + booking.duration * 60 * 1000);

    const fmt = (d: Date) =>
        d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

    const description = [
        `1:1 Mentoring Session (${booking.duration} min) with ${booking.mentorName}`,
        `Fee: Rs. ${booking.price}`,
        booking.studentNotes ? `Pre-session question: ${booking.studentNotes}` : '',
        zoomJoinUrl ? `Zoom Link: ${zoomJoinUrl}` : 'Zoom link will be shared before the call.',
    ]
        .filter(Boolean)
        .join('\\n');

    const ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Infostaan//Mentor Booking//EN',
        'BEGIN:VEVENT',
        `UID:${booking.slotId}-${Date.now()}@infostaan`,
        `DTSTAMP:${fmt(new Date())}`,
        `DTSTART:${fmt(startUtc)}`,
        `DTEND:${fmt(endUtc)}`,
        `SUMMARY:Infostaan 1:1 (Zoom): ${booking.mentorName}`,
        `DESCRIPTION:${description}`,
        zoomJoinUrl ? `LOCATION:${zoomJoinUrl}` : 'LOCATION:Zoom (link pending)',
        'END:VEVENT',
        'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `infostaan-${booking.mentorId}-${booking.preferredDate}.ics`;
    a.click();
    URL.revokeObjectURL(url);
}