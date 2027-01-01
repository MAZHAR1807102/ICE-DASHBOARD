// The API returns at most 1000 rows per request, silently. Lists that can grow past that (students
// with alumni, CT marks, results) are read page by page here. `query` builds a fresh query each
// time; end it with an order on a unique column (e.g. .order('id')) so pages don't overlap or skip.
// Returns { data, error } like a single query, so callers read it the same way.
const PAGE = 1000;

type Page = { data: unknown; error: { message: string } | null };

export async function fetchAll<T>(query: () => { range: (from: number, to: number) => PromiseLike<Page> }) {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query().range(from, from + PAGE - 1);
    if (error) return { data: null, error };
    const page = (data ?? []) as T[];
    rows.push(...page);
    if (page.length < PAGE) return { data: rows, error: null };
  }
}
