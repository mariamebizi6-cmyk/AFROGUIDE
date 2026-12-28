create or replace function public.write_audit_log()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_logs(actor_id,action,entity_type,entity_id,metadata)
  values (
    auth.uid(),
    tg_op,
    tg_table_name,
    coalesce(new.id::text, old.id::text),
    jsonb_build_object('old',to_jsonb(old),'new',to_jsonb(new))
  );
  return coalesce(new,old);
end;
$$;

create trigger procedures_audit after insert or update or delete on public.procedures
  for each row execute function public.write_audit_log();
create trigger articles_audit after insert or update or delete on public.articles
  for each row execute function public.write_audit_log();
create trigger countries_audit after insert or update or delete on public.countries
  for each row execute function public.write_audit_log();
