"use client";

import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";

import { authClient } from "@/lib/auth-client";
import {
  ProfileHeader,
  ProfileOverview,
} from "@/features/profile/components/profile-view";
import { ProfilePhoto } from "@/features/profile/components/profile-photo";
import { PageTitle } from "@/components/page-title";
import { TagInput } from "@/components/tag-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePermissions } from "@/features/permissions/hooks/use-permissions";
import { useMembers } from "@/features/organization/hooks/use-members";
import { useTeams } from "@/features/teams/hooks/use-teams";
import {
  NO_SELECTION_VALUE,
  updateProfile,
  useProfile,
} from "@/features/profile/hooks/use-profile";
import {
  updateProfileSchema,
  type UpdateProfileFormData,
} from "@/features/profile/schemas/profile-schema";

export function ProfilePage({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();

  const organizationId =
    session?.session.activeOrganizationId ?? undefined;
  const currentUserId = session?.user.id;

  const {
    data: profile,
    isPending,
    isError,
  } = useProfile(organizationId, userId);

  const { data: permissions } = usePermissions();
  const { data: teamsData } = useTeams(organizationId);
  const { data: membersData } = useMembers(organizationId);

  const [isEditing, setIsEditing] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isOwnProfile = currentUserId === userId;

  const canEdit =
    isOwnProfile ||
    (permissions?.permissions.profile?.includes("update") ?? false);

  const canEditEmployment =
    permissions?.permissions.profile?.includes("update") ?? false;

  const form = useForm<UpdateProfileFormData>({
    resolver: zodResolver(updateProfileSchema),
    values: profile
      ? {
          preferredName: profile.profile?.preferredName ?? "",
          photoUrl: profile.profile?.photoUrl ?? "",
          location: profile.profile?.location ?? "",
          timezone: profile.profile?.timezone ?? "",
          about: profile.profile?.about ?? "",
          skills: profile.profile?.skills ?? [],
          github: profile.profile?.github ?? "",
          linkedin: profile.profile?.linkedin ?? "",
          personalWebsite: profile.profile?.personalWebsite ?? "",
          otherLinks: profile.profile?.otherLinks ?? [],
          jobTitle: profile.employment?.jobTitle ?? "",
          workEmail: profile.employment?.workEmail ?? "",
          startDate: profile.employment?.startDate ?? "",
          teamId: profile.employment?.teamId ?? NO_SELECTION_VALUE,
          managerId: profile.employment?.managerId ?? NO_SELECTION_VALUE,
        }
      : undefined,
  });

  const otherLinksArray = useFieldArray({
    control: form.control,
    name: "otherLinks",
  });

  async function onSubmit(values: UpdateProfileFormData) {
    setSubmitError(null);

    const payload: Partial<UpdateProfileFormData> = canEditEmployment
      ? values
      : {
          preferredName: values.preferredName,
          location: values.location,
          timezone: values.timezone,
          about: values.about,
          skills: values.skills,
          github: values.github,
          linkedin: values.linkedin,
          personalWebsite: values.personalWebsite,
          otherLinks: values.otherLinks,
        };

    try {
      // The photo is changed from the photo menu, never by this form.
      const { photoUrl: _photoUrl, ...withoutPhoto } = payload;
      void _photoUrl;
      await updateProfile(userId, withoutPhoto);

      await queryClient.invalidateQueries({
        queryKey: ["profile", organizationId, userId],
      });

      setIsEditing(false);
    } catch {
      setSubmitError("We couldn't save your changes. Try again.");
    }
  }

  if (isPending) {
    return (
      <main className="flex min-h-full w-full flex-1 flex-col gap-10">
        <PageTitle
          title="Profile"
          description="View and manage your profile information."
        />

        <div className="space-y-4">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      </main>
    );
  }

  if (isError || !profile) {
    return (
      <main className="flex min-h-full w-full flex-1 flex-col gap-10">
        <PageTitle
          title="Profile"
          description="View and manage your profile information."
        />

        <p className="text-sm text-destructive">
          We couldn&apos;t load this profile.
        </p>
      </main>
    );
  }

  const displayName = profile.name;
  const preferredName = profile.profile?.preferredName;
  const avatarImage = profile.profile?.photoUrl || profile.image;

  return (
    <main className="flex min-h-full w-full min-w-0 flex-1 flex-col gap-8">
      <ProfileHeader
        profile={profile}
        displayName={displayName}
        preferredName={preferredName}
        photo={
          <ProfilePhoto userId={userId} name={displayName} image={avatarImage} canEdit={canEdit} />
        }
        onEdit={canEdit && !isEditing ? () => setIsEditing(true) : undefined}
      />

      {isEditing ? (
        <div className="max-w-4xl">
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="grid gap-6"
            >
              <div className="grid gap-6 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="preferredName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preferred name</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {canEditEmployment && (
                <>
                  <div className="grid gap-6 sm:grid-cols-3">
                    <FormField
                      control={form.control}
                      name="jobTitle"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Job title</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="workEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Work email</FormLabel>
                          <FormControl>
                            <Input type="email" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="startDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Start date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="teamId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Team</FormLabel>
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <FormControl>
                              <SelectTrigger className="w-full rounded-xl">
                                <SelectValue placeholder="No team" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value={NO_SELECTION_VALUE}>
                                No team
                              </SelectItem>

                              {teamsData?.data.map((team) => (
                                <SelectItem key={team.id} value={team.id}>
                                  {team.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="managerId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Manager</FormLabel>
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <FormControl>
                              <SelectTrigger className="w-full rounded-xl">
                                <SelectValue placeholder="No manager" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value={NO_SELECTION_VALUE}>
                                No manager
                              </SelectItem>

                              {membersData?.members
                                .filter(
                                  (member) => member.userId !== userId,
                                )
                                .map((member) => (
                                  <SelectItem
                                    key={member.id}
                                    value={member.id}
                                  >
                                    {member.user.name}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </>
              )}

              <div className="grid gap-6 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Location</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="City, Country"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="timezone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Timezone</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="America/Sao_Paulo"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="about"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>About</FormLabel>
                    <FormControl>
                      <textarea
                        {...field}
                        rows={6}
                        placeholder="Tell people a little about yourself. Markdown is supported."
                        className="w-full rounded-xl border border-border/60 bg-transparent px-3 py-2 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="skills"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Skills</FormLabel>
                    <FormControl>
                      <TagInput
                        value={field.value}
                        onChange={field.onChange}
                        placeholder="Type a skill and press Enter"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-6 sm:grid-cols-3">
                <FormField
                  control={form.control}
                  name="github"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>GitHub</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://github.com/you"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="linkedin"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>LinkedIn</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://linkedin.com/in/you"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="personalWebsite"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Personal website</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://you.dev"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-3">
                <FormLabel>Other contact links</FormLabel>

                {otherLinksArray.fields.map((field, index) => (
                  <div key={field.id} className="flex items-start gap-3">
                    <FormField
                      control={form.control}
                      name={`otherLinks.${index}.label`}
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormControl>
                            <Input placeholder="Label" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name={`otherLinks.${index}.url`}
                      render={({ field }) => (
                        <FormItem className="flex-[2]">
                          <FormControl>
                            <Input
                              placeholder="https://..."
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => otherLinksArray.remove(index)}
                      aria-label="Remove link"
                      className="mt-1 shrink-0"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    otherLinksArray.append({ label: "", url: "" })
                  }
                  className="rounded-xl"
                >
                  <Plus className="size-4" />
                  Add link
                </Button>
              </div>

              {submitError && (
                <p role="alert" className="text-sm text-destructive">
                  {submitError}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-border/40 pt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditing(false)}
                  className="rounded-xl"
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  disabled={form.formState.isSubmitting}
                  className="rounded-xl"
                >
                  {form.formState.isSubmitting
                    ? "Saving..."
                    : "Save changes"}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      ) : (
        <ProfileOverview
          profile={profile}
          isOwnProfile={isOwnProfile}
          onEdit={canEdit ? () => setIsEditing(true) : undefined}
        />
      )}
    </main>
  );
}
