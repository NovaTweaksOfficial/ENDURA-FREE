-- ENDURA AI scanner accuracy test.
-- Sends meals with known official nutrition to the scan-food function and compares the answer.
-- Run in the Supabase SQL editor: part 1 fires the requests, wait ~30 s, then run part 2.

-- part 1 ---------------------------------------------------------------
create table if not exists public._ai_cases (label text primary key, txt text, truth jsonb);
create table if not exists public._ai_eval (run text, label text, req bigint, truth jsonb, created timestamptz default now());
alter table public._ai_cases enable row level security;
alter table public._ai_eval enable row level security;
insert into public._ai_cases values
 ('bigmac','McDonald''s Big Mac','{"cal":590,"p":25,"f":34,"c":46}'),
 ('fries','Medium McDonald''s french fries','{"cal":320,"p":5,"f":15,"c":43}'),
 ('nuggets','Chick-fil-A 8 count chicken nuggets','{"cal":250,"p":27,"f":11,"c":11}'),
 ('latte','Starbucks grande caffe latte with 2% milk','{"cal":190,"p":13,"f":7,"c":19}'),
 ('eggs','2 large eggs scrambled in 1 tbsp butter','{"cal":245,"p":12.6,"f":21,"c":0.8}'),
 ('ricechicken','1 cup cooked white rice and 6 oz grilled chicken breast','{"cal":485,"p":57,"f":6.5,"c":44.5}'),
 ('bananapb','a medium banana with 2 tbsp peanut butter','{"cal":295,"p":8.3,"f":16.4,"c":35}'),
 ('chipotle','Chipotle chicken burrito bowl with white rice, black beans, chicken, fajita veggies, fresh tomato salsa, cheese and sour cream','{"cal":785,"p":53,"f":30,"c":74}'),
 ('coke','12 oz can of Coca-Cola','{"cal":140,"p":0,"f":0,"c":39}'),
 ('cereal','1 cup of Cheerios with 1 cup of 2% milk','{"cal":222,"p":11,"f":6.8,"c":32}'),
 ('yogurt','Chobani plain nonfat greek yogurt 5.3 oz cup with 1/2 cup blueberries and 1 tbsp honey','{"cal":186,"p":15.5,"f":0.3,"c":34}'),
 ('clif','Clif Bar chocolate chip','{"cal":250,"p":10,"f":5,"c":44}'),
 ('dave','Wendy''s Dave''s Single burger','{"cal":590,"p":29,"f":37,"c":39}'),
 ('crunchwrap','Taco Bell Crunchwrap Supreme','{"cal":530,"p":16,"f":21,"c":71}'),
 ('cfasandwich','Chick-fil-A Chicken Sandwich','{"cal":420,"p":29,"f":17,"c":41}'),
 ('frapp','Starbucks grande caramel frappuccino with whipped cream','{"cal":380,"p":5,"f":15,"c":57}'),
 ('oatmeal','1 cup of cooked oatmeal made with water and 1 tbsp brown sugar','{"cal":218,"p":6,"f":3.6,"c":42}')
on conflict do nothing;
-- Send in small batches (free Gemini keys have low per-minute limits). Replace <ANON_KEY>.
insert into public._ai_eval(run,label,req,truth)
select 'run1', label, net.http_post(
  url := 'https://bubcrqpdatpekpmxrqsx.supabase.co/functions/v1/scan-food',
  headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer <ANON_KEY>'),
  body := jsonb_build_object('text', txt), timeout_milliseconds := 58000), truth
from (select * from public._ai_cases order by label limit 6) c;

-- part 2 ---------------------------------------------------------------
select e.label, (e.truth->>'cal')::int as true_kcal, (x.content::jsonb->>'calories')::int as ai_kcal,
  round(100*abs((x.content::jsonb->>'calories')::numeric-(e.truth->>'cal')::numeric)/(e.truth->>'cal')::numeric) as err_pct,
  x.content::jsonb->>'model' as model, x.status_code
from public._ai_eval e left join net._http_response x on x.id = e.req where e.run = 'run1' order by err_pct desc nulls first;
