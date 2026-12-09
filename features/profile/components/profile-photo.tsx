"use client";

import { useQueryClient } from "@tanstack/react-query";

import { ImagePicker } from "@/components/image-picker";
import { PersonAvatar } from "@/components/person-avatar";
import {
  updateProfile,
  uploadProfilePhoto,
} from "@/features/profile/hooks/use-profile";
import { authClient } from "@/lib/auth-client";

type ProfilePhotoProps = {
  userId: string;
  name: string;
  image: string | null;
  canEdit: boolean;
};

export function ProfilePhoto({ userId, name, image, canEdit }: ProfilePhotoProps) {
  const queryClient = useQueryClient();
  const { refetch: refetchSession } = authClient.useSession();

  // The photo shows in many places (sidebar, members, teams): refresh them all.
  async function change(action: () => Promise<unknown>) {
    await action();
    await Promise.all([queryClient.invalidateQueries(), refetchSession?.()]);
  }

  return (
    <ImagePicker
      noun="photo"
      image={image}
      canEdit={canEdit}
      onUpload={(file) => change(() => uploadProfilePhoto(userId, file))}
      onSetUrl={(url) => change(() => updateProfile(userId, { photoUrl: url }))}
    >
      <PersonAvatar name={name} image={image} className="size-28 text-2xl" />
    </ImagePicker>
  );
}
