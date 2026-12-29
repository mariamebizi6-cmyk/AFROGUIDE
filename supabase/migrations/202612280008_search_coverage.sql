create or replace function public.search_procedures(
  search_query text default '',
  country_uuid uuid default null,
  category_uuid uuid default null,
  result_limit integer default 20
)
returns table (
  id uuid,
  title text,
  slug text,
  country_name text,
  category_name text,
  rank real
) language sql stable security definer set search_path = public as $$
  select p.id, p.title, p.slug, c.name, ca.name,
         (
           ts_rank(
             to_tsvector('french', unaccent(concat_ws(' ',p.title,p.description,i.name))),
             plainto_tsquery('french', unaccent(coalesce(search_query,'')))
           )
           + greatest(
             similarity(unaccent(p.title), unaccent(coalesce(search_query,''))),
             similarity(unaccent(coalesce(p.description,'')), unaccent(coalesce(search_query,''))),
             similarity(unaccent(ca.name), unaccent(coalesce(search_query,''))),
             similarity(unaccent(c.name), unaccent(coalesce(search_query,''))),
             similarity(unaccent(coalesce(i.name,'')), unaccent(coalesce(search_query,'')))
           )
         )::real as rank
  from public.procedures p
  join public.countries c on c.id = p.country_id
  join public.categories ca on ca.id = p.category_id
  left join public.institutions i on i.id = p.institution_id
  where p.status = 'published'
    and (country_uuid is null or p.country_id = country_uuid)
    and (category_uuid is null or p.category_id = category_uuid)
    and (
      coalesce(search_query,'') = ''
      or to_tsvector('french', unaccent(concat_ws(' ',p.title,p.description,i.name)))
         @@ plainto_tsquery('french', unaccent(search_query))
      or similarity(unaccent(p.title), unaccent(search_query)) > 0.15
      or similarity(unaccent(ca.name), unaccent(search_query)) > 0.15
      or similarity(unaccent(c.name), unaccent(search_query)) > 0.15
      or similarity(unaccent(coalesce(i.name,'')), unaccent(search_query)) > 0.15
      or exists (
        select 1 from public.required_documents d
        where d.procedure_id = p.id and (
          to_tsvector('french', unaccent(d.name)) @@ plainto_tsquery('french', unaccent(search_query))
          or similarity(unaccent(d.name), unaccent(search_query)) > 0.15
        )
      )
      or exists (
        select 1 from public.procedure_sources ps
        join public.official_sources s on s.id = ps.source_id
        where ps.procedure_id = p.id and (
          to_tsvector('french', unaccent(s.title)) @@ plainto_tsquery('french', unaccent(search_query))
          or similarity(unaccent(s.title), unaccent(search_query)) > 0.15
        )
      )
    )
  order by rank desc, p.title
  limit least(greatest(result_limit,1),100);
$$;

create or replace function public.get_my_roles()
returns table (role_name text, country_id uuid)
language sql stable security definer set search_path = public as $$
  select r.name, ur.country_id
  from public.user_roles ur
  join public.roles r on r.id = ur.role_id
  where ur.user_id = auth.uid();
$$;
revoke all on function public.get_my_roles() from public, anon;
grant execute on function public.get_my_roles() to authenticated;
