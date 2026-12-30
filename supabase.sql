create table members (
  room text not null,
  id uuid not null,
  name text not null check (char_length(name) <= 20),
  reps int not null default 0 check (reps between 0 and 5000),
  cheers int not null default 0,
  week date not null,
  primary key (room, id, week)
);

alter table members enable row level security;
grant select, insert, update on members to anon;
create policy "read" on members for select to anon using (true);
create policy "join" on members for insert to anon with check (true);
create policy "update" on members for update to anon using (true) with check (true)