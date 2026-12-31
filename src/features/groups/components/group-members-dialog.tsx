import { Loader2, Search, Trash2, UserPlus, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRemoteData } from "@/hooks/use-remote-data";
import { matchesSearch } from "@/lib/formatting/normalize";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  addGroupMember,
  addGroupMembersBulk,
  listGroupMembers,
  removeGroupMember,
  removeGroupMembersBulk,
} from "@/services/groups.service";
import { listUsers } from "@/services/users.service";
import type { GroupDto } from "@/types/groups";

export function GroupMembersDialog({
  open,
  onOpenChange,
  group,
  onChanged,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group: GroupDto | null;
  onChanged: () => void;
}) {
  const { t } = useI18n();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" className="flex max-h-[85dvh] flex-col">
        <DialogHeader>
          <DialogTitle>
            {t("groups.members.title", { name: group?.groupName ?? "" })}
          </DialogTitle>
          <DialogDescription>{t("groups.members.description")}</DialogDescription>
        </DialogHeader>

        {open && group ? (
          <GroupMembersBody key={group.id} group={group} onChanged={onChanged} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function GroupMembersBody({
  group,
  onChanged,
}: {
  group: GroupDto;
  onChanged: () => void;
}) {
  const { t, formatNumber } = useI18n();
  const { notifyError } = useApiError();

  const addSinglePerm = usePermission("Groups", "AddUser");
  const addBulkPerm = usePermission("Groups", "AddUsers");
  const removeSinglePerm = usePermission("Groups", "RemoveUser");
  const removeBulkPerm = usePermission("Groups", "RemoveUsers");

  const canAdd = addSinglePerm.allowed || addBulkPerm.allowed;
  const canRemove = removeSinglePerm.allowed || removeBulkPerm.allowed;

  const [tab, setTab] = useState("members");
  const [memberSearch, setMemberSearch] = useState("");
  const [selectedRemove, setSelectedRemove] = useState<string[]>([]);

  const [userSearchInput, setUserSearchInput] = useState("");
  const userSearch = useDebouncedValue(userSearchInput, 300);
  const [selectedAdd, setSelectedAdd] = useState<string[]>([]);
  const [pending, setPending] = useState(false);

  const membersRemote = useRemoteData(`group-members-${group.id}`, (signal) =>
    listGroupMembers(group.id, signal),
  );

  const usersRemote = useRemoteData(
    tab === "add" ? `group-candidates-${userSearch}` : null,
    (signal) =>
      listUsers(
        {
          pageNumber: 1,
          pageSize: 50,
          search: userSearch.trim() || undefined,
        },
        signal,
      ),
  );

  useEffect(() => {
    if (membersRemote.failed && membersRemote.error) {
      notifyError(membersRemote.error);
    }
  }, [membersRemote.failed, membersRemote.error, notifyError]);

  const members = useMemo(() => membersRemote.data ?? [], [membersRemote.data]);
  const candidates = useMemo(() => usersRemote.data?.items ?? [], [usersRemote.data]);
  const memberIds = useMemo(() => new Set(members.map((m) => m.userId)), [members]);

  const filteredMembers = useMemo(
    () =>
      members.filter((m) =>
        matchesSearch(memberSearch, m.userName, m.firstName, m.lastName, m.phoneNumber),
      ),
    [members, memberSearch],
  );

  async function handleRemoveSingle(userId: string) {
    setPending(true);
    try {
      await removeGroupMember(group.id, userId);
      toast.success(t("groups.toast.memberRemoved"));
      setSelectedRemove((cur) => cur.filter((id) => id !== userId));
      membersRemote.reload();
      onChanged();
    } catch (error) {
      notifyError(error);
    } finally {
      setPending(false);
    }
  }

  async function handleRemoveBulk() {
    if (selectedRemove.length === 0) return;
    setPending(true);
    try {
      await removeGroupMembersBulk(group.id, selectedRemove);
      toast.success(
        t("groups.toast.membersRemoved", { count: formatNumber(selectedRemove.length) }),
      );
      setSelectedRemove([]);
      membersRemote.reload();
      onChanged();
    } catch (error) {
      notifyError(error);
    } finally {
      setPending(false);
    }
  }

  async function handleAddSingle(userId: string) {
    setPending(true);
    try {
      await addGroupMember(group.id, userId);
      toast.success(t("groups.toast.memberAdded"));
      setSelectedAdd((cur) => cur.filter((id) => id !== userId));
      membersRemote.reload();
      onChanged();
    } catch (error) {
      notifyError(error);
    } finally {
      setPending(false);
    }
  }

  async function handleAddBulk() {
    if (selectedAdd.length === 0) return;
    setPending(true);
    try {
      await addGroupMembersBulk(group.id, selectedAdd);
      toast.success(
        t("groups.toast.membersAdded", { count: formatNumber(selectedAdd.length) }),
      );
      setSelectedAdd([]);
      membersRemote.reload();
      onChanged();
    } catch (error) {
      notifyError(error);
    } finally {
      setPending(false);
    }
  }

  return (
    <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col">
      <TabsList className="w-full">
        <TabsTrigger value="members">
          <Users className="size-4" aria-hidden />
          {t("groups.members.currentTab", { count: formatNumber(members.length) })}
        </TabsTrigger>
        {canAdd ? (
          <TabsTrigger value="add">
            <UserPlus className="size-4" aria-hidden />
            {t("groups.members.addTab")}
          </TabsTrigger>
        ) : null}
      </TabsList>

      <TabsContent value="members" className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-48 flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder={t("groups.members.searchMembers")}
              className="ps-9"
            />
          </div>

          {canRemove && selectedRemove.length > 0 ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={pending}
              onClick={() => void handleRemoveBulk()}
            >
              {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
              {t("groups.members.removeSelected", { count: formatNumber(selectedRemove.length) })}
            </Button>
          ) : null}
        </div>

        <div className="min-h-56 flex-1 overflow-y-auto rounded-lg border divide-y">
          {membersRemote.loading ? (
            <div className="space-y-2 p-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : filteredMembers.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {t("groups.members.emptyMembers")}
            </p>
          ) : (
            filteredMembers.map((member) => {
              const name =
                `${member.firstName ?? ""} ${member.lastName ?? ""}`.trim() || member.userName;
              const checked = selectedRemove.includes(member.userId);
              return (
                <div key={member.userId} className="flex items-center gap-3 px-3 py-2.5">
                  {canRemove ? (
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(next) =>
                        setSelectedRemove((cur) =>
                          next
                            ? [...cur, member.userId]
                            : cur.filter((id) => id !== member.userId),
                        )
                      }
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{name}</p>
                    <p className="truncate text-xs text-muted-foreground" dir="ltr">
                      @{member.userName} {member.phoneNumber ? `· ${member.phoneNumber}` : ""}
                    </p>
                  </div>
                  <StatusBadge active={member.isActive} />
                  {canRemove ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={pending}
                      onClick={() => void handleRemoveSingle(member.userId)}
                    >
                      {t("groups.members.removeSingle")}
                    </Button>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </TabsContent>

      <TabsContent value="add" className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-48 flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={userSearchInput}
              onChange={(e) => setUserSearchInput(e.target.value)}
              placeholder={t("groups.members.searchUsers")}
              className="ps-9"
            />
          </div>
          {selectedAdd.length > 0 ? (
            <Button
              type="button"
              size="sm"
              disabled={pending}
              onClick={() => void handleAddBulk()}
            >
              {pending ? <Loader2 className="size-3.5 animate-spin" /> : <UserPlus className="size-3.5" />}
              {t("groups.members.addSelected", { count: formatNumber(selectedAdd.length) })}
            </Button>
          ) : null}
        </div>

        <div className="min-h-56 flex-1 overflow-y-auto rounded-lg border divide-y">
          {usersRemote.loading ? (
            <div className="space-y-2 p-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : candidates.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {t("groups.members.emptyCandidates")}
            </p>
          ) : (
            candidates.map((u) => {
              const isMember = memberIds.has(u.id);
              const name = `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || u.userName;
              const checked = selectedAdd.includes(u.id);
              return (
                <div key={u.id} className="flex items-center gap-3 px-3 py-2.5">
                  <Checkbox
                    disabled={isMember}
                    checked={isMember || checked}
                    onCheckedChange={(next) =>
                      setSelectedAdd((cur) =>
                        next ? [...cur, u.id] : cur.filter((id) => id !== u.id),
                      )
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{name}</p>
                    <p className="truncate text-xs text-muted-foreground" dir="ltr">
                      @{u.userName} {u.phoneNumber ? `· ${u.phoneNumber}` : ""}
                    </p>
                  </div>
                  {isMember ? (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      {t("groups.members.alreadyMember")}
                    </span>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      disabled={pending}
                      onClick={() => void handleAddSingle(u.id)}
                    >
                      {t("groups.members.addSingle")}
                    </Button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </TabsContent>
    </Tabs>
  );
}
