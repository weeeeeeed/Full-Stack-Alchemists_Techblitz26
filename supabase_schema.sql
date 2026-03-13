-- 1. Create custom profiles table that links to Supabase Auth
create table public.profiles (
  id uuid references auth.users not null primary key,
  name text not null,
  email text not null,
  role text check (role in ('Doctor', 'Receptionist', 'Patient')) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Create doctors table
create table public.doctors (
  id uuid default gen_random_uuid() primary key,
  profile_id uuid references public.profiles(id),
  name text not null,
  specialization text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Create appointments table
create table public.appointments (
  id uuid default gen_random_uuid() primary key,
  patient_id uuid references public.profiles(id),
  patient_name text not null,
  patient_email text,
  patient_phone text,
  doctor_id uuid references public.doctors(id) not null,
  date date not null,
  time_slot text not null,
  notes text,
  status text check (status in ('Scheduled', 'Completed', 'Cancelled', 'Rescheduled')) default 'Scheduled',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.doctors enable row level security;
alter table public.appointments enable row level security;

-- 5. Create basic RLS policies (Allowing read/write for authenticated users for now)
create policy "Allow full access to authenticated users on profiles" on public.profiles for all to authenticated using (true);
create policy "Allow full access to authenticated users on doctors" on public.doctors for all to authenticated using (true);
create policy "Allow full access to authenticated users on appointments" on public.appointments for all to authenticated using (true);
create policy "Allow public access to check appointments" on public.appointments for select to anon using (true);
create policy "Allow public access to read doctors" on public.doctors for select to anon using (true);

-- Enable realtime for appointments
alter publication supabase_realtime add table public.appointments;

-- ==========================================
-- RUN THESE ALTER COMMANDS IF UPDATING AN EXISTING DATABASE:
-- ==========================================
-- ALTER TABLE public.profiles DROP CONSTRAINT profiles_role_check;
-- ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('Doctor', 'Receptionist', 'Patient'));
-- ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS patient_id uuid references public.profiles(id);
