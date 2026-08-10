-- Phase 4 & 5 — the representative-appointment stage.
--
-- The audit's most important workflow correction: between "Estate reported to
-- the Master" and "Estate administration" there must be an explicit APPOINTMENT
-- transition. Administration cannot begin until the Master appoints the estate's
-- representative and issues the appointing document. The old model jumped
-- straight from reporting to administration, which cannot happen in reality.
--
-- New order (10 stages):
--   1 Death registered
--   2 Death certificate issued
--   3 Funeral arrangements
--   4 Estate reported to the Master
--   5 Representative appointed        <-- NEW
--   6 Retirement & group benefits
--   7 Insurance & policy claims
--   8 Estate administration
--   9 Property transfer
--  10 Completion
--
-- LEGAL NOTE: the appointing document is Letters of Executorship, or Letters of
-- Authority for a small estate under section 18(3). The exact small-estate value
-- threshold is deliberately NOT stated here — it has changed over time and must
-- be verified against the Master's office / Administration of Estates Act 66 of
-- 1965 before being presented to a family.

create or replace function public.seed_journey_stages()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  insert into public.journey_stages (journey_id, position, title, owner, description, duration, next_step, documents, status)
  values
    (new.id, 1, 'Death registered', 'Department of Home Affairs',
     'A doctor or the funeral parlour issues the DHA-1663 notification of death, and Home Affairs registers it.',
     '1–3 days', 'Order at least six certified copies — most institutions keep one.',
     array['DHA-1663 notification of death','ID of the deceased','ID of the informant'], 'current'),
    (new.id, 2, 'Death certificate issued', 'Department of Home Affairs',
     'The abridged certificate is usually issued the same day; the unabridged version takes longer and is the one most institutions want.',
     'Same day – 8 weeks', 'Request the unabridged certificate early — most institutions require it.',
     array['Abridged death certificate','Unabridged death certificate'], 'upcoming'),
    (new.id, 3, 'Funeral arrangements', 'Funeral parlour · policy providers',
     'Burial or cremation, and any funeral policy claim. Funeral policies typically pay within 48 hours of a valid claim.',
     '48 hours', 'Keep the invoice — funeral costs are claimable against the estate.',
     array['Funeral policy schedule','Death certificate','Claimant ID'], 'upcoming'),
    (new.id, 4, 'Estate reported to the Master', 'Master of the High Court',
     'The J294 death notice and supporting documents are lodged so the Master can review the estate. Reporting is generally expected soon after death where the deceased left assets and/or a will.',
     '~14 days to report', 'Report to the Master office in the province where the deceased lived, not where you live.',
     array['J294 death notice','Original will, if there is one','Inventory of assets (J243)','Certified ID of the deceased'], 'upcoming'),
    (new.id, 5, 'Representative appointed', 'Master of the High Court',
     'The Master appoints the estate representative and issues the appointing document — Letters of Executorship, or Letters of Authority for a small estate. Administration can only begin once this has been issued.',
     '~21 working days', 'Wait for the Master''s appointment. Administration of the estate begins once it is issued.',
     array['Acceptance of trust as executor (J190)','Certified ID of the nominated representative','Bond of security, if the Master requires one'], 'upcoming'),
    (new.id, 6, 'Retirement & group benefits', 'Fund administrator · employer',
     'Retirement funds are distributed under Section 37C of the Pension Funds Act — the trustees decide, not the will. This runs on its own clock and can start now.',
     '4–6 months', 'Contact the fund now rather than waiting for the Master — the two processes run in parallel.',
     array['Fund membership number','Death certificate','Dependant declaration form','IDs of all dependants'], 'upcoming'),
    (new.id, 7, 'Insurance & policy claims', 'Insurers · UIF',
     'Life cover, credit life on any bonds or vehicle finance, and the UIF death benefit if the deceased was employed.',
     '2–8 weeks', 'Check for credit life cover on the bond — it is frequently forgotten and can settle the home loan.',
     array['Policy schedules','Death certificate','Beneficiary IDs','Bank confirmation letter'], 'upcoming'),
    (new.id, 8, 'Estate administration', 'Master of the High Court',
     'With the representative appointed, creditors are advertised, debts settled, and a liquidation and distribution account is submitted to the Master for approval.',
     '6–12 months', 'The estate must be advertised for creditors before the account can be lodged.',
     array['Liquidation & distribution account','Creditor advertisements','Estate bank account statements'], 'upcoming'),
    (new.id, 9, 'Property transfer', 'Deeds Office',
     'Transfer of fixed property to the heirs. A conveyancer is legally required for this stage.',
     '3–4 months', 'Appoint a conveyancer — this is the one stage that requires a legal professional.',
     array['Title deed','Rates clearance certificate','Approved L&D account','Transfer duty exemption'], 'upcoming'),
    (new.id, 10, 'Completion', 'Master of the High Court',
     'The estate is finalised, assets distributed, and the file is closed at the Master''s office.',
     '—', 'Your journey is archived, not deleted — it stays available as a record.',
     array['Master''s filing notice','Final distribution confirmations'], 'upcoming');

  insert into public.family_members (journey_id, user_id, full_name, role)
  select new.id, new.owner_id, coalesce(p.full_name, 'You'), 'executor'
    from public.profiles p where p.id = new.owner_id;

  -- Every journey gets a death_event and an estate up front, so the two
  -- processes have somewhere to live from the moment the journey is created —
  -- rather than a null the UI would have to special-case.
  insert into public.death_event (journey_id, province, date_of_death)
  values (new.id, new.province, new.date_of_death);

  insert into public.estate (journey_id, estate_reference)
  values (new.id, 'EST-' || to_char(new.date_of_death, 'YYYY') || '-' || upper(substr(new.id::text, 1, 4)));

  return new;
end;
$function$;

-- Migrate existing journeys: insert the appointment stage at position 5 and
-- shift the later stages up by one. The two-step +1000 / -999 offset avoids
-- transient collisions on the unique(journey_id, position) constraint.
do $$
declare j record;
begin
  for j in select id from public.journeys loop
    if not exists (select 1 from public.journey_stages s where s.journey_id = j.id and s.title = 'Representative appointed') then
      update public.journey_stages set position = position + 1000 where journey_id = j.id and position >= 5;

      insert into public.journey_stages (journey_id, position, title, owner, description, duration, next_step, documents, status)
      values (j.id, 5, 'Representative appointed', 'Master of the High Court',
        'The Master appoints the estate representative and issues the appointing document — Letters of Executorship, or Letters of Authority for a small estate. Administration can only begin once this has been issued.',
        '~21 working days', 'Wait for the Master''s appointment. Administration of the estate begins once it is issued.',
        array['Acceptance of trust as executor (J190)','Certified ID of the nominated representative','Bond of security, if the Master requires one'],
        'upcoming');

      update public.journey_stages set position = position - 999 where journey_id = j.id and position >= 1005;
    end if;
  end loop;
end $$;
