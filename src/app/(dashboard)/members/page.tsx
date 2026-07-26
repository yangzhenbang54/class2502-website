import { getCurrentUser } from "@/lib/auth"; import { getMembers } from "@/lib/queries/members";
import { MemberQuerySchema } from "@/lib/validations/profile";
import { MemberList } from "@/components/features/members/member-list";
import { MemberFilters } from "@/components/features/members/member-filters";
import { MemberPagination } from "@/components/features/members/member-pagination";

interface Props { searchParams: Promise<Record<string, string | string[] | undefined>>; }

export default async function MembersPage({ searchParams }: Props) {
  await getCurrentUser(); // auth gate
  const raw = await searchParams;
  const params = MemberQuerySchema.parse({ page: raw["page"], pageSize: raw["pageSize"], q: raw["q"], role: raw["role"] });
  const { items, total, page, totalPages } = await getMembers(params);

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-semibold">班级成员</h1><p className="mt-1 text-sm text-muted-foreground">共 {total} 名成员</p></div>
    <MemberFilters /><MemberList members={items} /><MemberPagination page={page} totalPages={totalPages} total={total} />
  </div>;
}
