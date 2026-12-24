import { BookingStatus, STATUS_TYPES } from "./models";

const bookingStatusClasses: Record<BookingStatus, string> = {
    'Inquiry': 'status-inquiry',
    'Tentative Hold': 'status-tentative-hold',
    'Contract Sent': 'status-contract-sent',
    'Deposit Received': 'status-deposit-received',
    'Completed': 'status-completed',
    'Cancelled': 'status-cancelled',
};

export function statusClass(bookingStatus: BookingStatus): string {
    return bookingStatusClasses[bookingStatus];
}
export function isBookingStatus(status: string): status is BookingStatus{
    return (STATUS_TYPES as readonly string[]).includes(status)
}
