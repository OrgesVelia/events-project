export const INDUSTRIES = [
  'Technology',
  'Pharmaceuticals',
  'Financial Services',
  'Professional Associations',
  'Automotive',
  'Insurance',
  'Education',
  'Retail',
] as const;

export const CLIENT_TYPES = [
  'Repeat Client', 
  'Prospect', 
  'Agency'
] as const;

export const STATUS_TYPES = [
  'Inquiry', 
  'Tentative Hold', 
  'Contract Sent', 
  'Deposit Received', 
  'Completed', 
  'Cancelled'
] as const;

export type Industry = (typeof INDUSTRIES)[number];
export type ClientType = (typeof CLIENT_TYPES)[number];
export type BookingStatus = (typeof STATUS_TYPES)[number];

export interface Client{
    id: string;
    name: string;
    industry: Industry | null;
    type: ClientType;
    website: string | null;
    phone: string | null;
    annualEventBudget: number | null;
    createdAt: string;
    updatedAt: string;
}

export interface Planner{
    id: string;
    clientId: string;
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
    title: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface Booking{
    id: string;
    clientId: string;
    clientName: string;
    plannerId: string | null;
    name: string;
    status: BookingStatus;
    contractValue: number;
    eventDate: string;
    createdAt: string;
    updatedAt: string;
}

export interface Page<T> {
  count: number;   
  total: number;   
  limit: number;
  offset: number;
  items: T[];
}

export interface ItemList<T> {
  count: number;
  items: T[];
}

export interface ClientInput {
  name: string;
  industry?: Industry | null;
  type?: ClientType;                 
  website?: string | null;
  phone?: string | null;             
  annualEventBudget?: number | null; 
}

export interface PlannerInput {
  clientId: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  title?: string | null;
}

export interface BookingInput {
  clientId: string;
  plannerId?: string | null;
  name: string;
  status: BookingStatus;
  contractValue: number;             
  eventDate: string;                 
}

export interface PipelineStatus {
  status: BookingStatus;
  count: number;
  amount: number;
}

export interface BookingPipeline {
  statuses: PipelineStatus[];  
  open: { count: number; amount: number };  
}

export interface Paging { limit?: number; offset?: number }  
export interface ClientFilters extends Paging { q?: string; industry?: Industry; type?: ClientType }
export interface PlannerFilters extends Paging { q?: string; clientId?: string }
export interface BookingFilters extends Paging { status?: BookingStatus; clientId?: string }

export interface ClientDetail {
  client: Client;
  planners: Planner[];
  bookings: Booking[];
}
