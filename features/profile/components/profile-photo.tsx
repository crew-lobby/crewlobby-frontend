"use client";

import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Camera, Link2, Trash2, Upload } from "lucide-react";

import { LoadingSpinner } from "@/components/loading-spinner";
import { PersonAvatar } from "@/components/person-avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  updateProfile,
  uploadProfilePhoto,
} from "@/features/profile/hooks/use-profile";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_BYTES = 2 * 1024 * 1024;

function errorMessage(error: unknown, fallback: string) {
  if (isAxiosError(error)) {
    const message = (error.response?.data as { message?: string } | undefined)?.message;
    if (error.response?.status === 403) return "You can't change this photo.";
    if (message && message !== "Validation error") return message;
    const issue = (error.response?.data as { issues?: { message?: string }[] } | undefined)
      ?.issues?.[0]?.message;
    if (issue) return issue;
  }
  return fallback;
}

type ProfilePhotoProps = {
  userId: string;
  name: string;
  image: string | null;
  canEdit: boolean;
};

/** The profile photo, with upload, link and remove for whoever may edit it. */
export function ProfilePhoto({ userId, name, image, canEdit }: ProfilePhotoProps) {
  const queryClient = useQueryClient();
  const { refetch: refetchSession } = authClient.useSession();
  const fileInput = useRef<HTMLInputElement>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);

  async function afterChange() {
    // The photo shows in many places (sidebar, members, teams): refresh them all.
    await Promise.all([queryClient.invalidateQueries(), refetchSession?.()]);
  }

  async function run(action: () => Promise<unknown>, fallback: string) {
    setIsSaving(true);
    setError(null);
    try {
      await action();
      await afterChange();
      return true;
    } catch (caught) {
      setError(errorMessage(caught, fallback));
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Choose a PNG, JPEG, WebP or GIF image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("The image must be 2 MB or smaller.");
      return;
    }

    await run(() => uploadProfilePhoto(userId, file), "We couldn't upload this photo.");
  }

  if (!canEdit) {
    return <PersonAvatar name={name} image={image} className="size-20" />;
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="group relative rounded-full focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            aria-label="Change profile photo"
            disabled={isSaving}
          >
            <PersonAvatar name={name} image={image} className="size-20" />
            <span
              className={cn(
                "absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white transition-opacity",
                isSaving ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
              )}
            >
              {isSaving ? <LoadingSpinner className="size-5 text-white" /> : <Camera className="size-5" />}
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuItem onSelect={() => fileInput.current?.click()}>
            <Upload /> Upload a photo
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setLinkOpen(true)}>
            <Link2 /> Use a link
          </DropdownMenuItem>
          {image && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={() =>
                  run(() => updateProfile(userId, { photoUrl: "" }), "We couldn't remove the photo.")
                }
              >
                <Trash2 /> Remove photo
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <input
        ref={fileInput}
        type="file"
        accept={ACCEPTED_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          void handleFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      {error && (
        <p role="alert" className="max-w-56 text-xs text-destructive">
          {error}
        </p>
      )}

      <PhotoLinkDialog
        open={linkOpen}
        onOpenChange={setLinkOpen}
        current={image}
        onSave={async (url) => {
          const ok = await run(
            () => updateProfile(userId, { photoUrl: url }),
            "We couldn't save this link.",
          );
          if (ok) setLinkOpen(false);
        }}
        isSaving={isSaving}
        error={error}
      />
    </div>
  );
}

function PhotoLinkDialog({
  open,
  onOpenChange,
  current,
  onSave,
  isSaving,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  current: string | null;
  onSave: (url: string) => void;
  isSaving: boolean;
  error: string | null;
}) {
  const [url, setUrl] = useState("");
  const [previewFailed, setPreviewFailed] = useState(false);

  const trimmed = url.trim();
  const isValid = /^https?:\/\/\S+\.\S+/i.test(trimmed);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setUrl(current?.startsWith("http") ? current : "");
          setPreviewFailed(false);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Use a photo from a link</DialogTitle>
          <DialogDescription>
            Paste the address of an image (it must start with https://).
          </DialogDescription>
        </DialogHeader>

        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (isValid) onSave(trimmed);
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="photo-link">Image URL</Label>
            <Input
              id="photo-link"
              type="url"
              autoFocus
              placeholder="https://example.com/me.jpg"
              value={url}
              onChange={(event) => {
                setUrl(event.target.value);
                setPreviewFailed(false);
              }}
            />
          </div>

          {isValid && (
            <div className="flex items-center gap-3">
              {previewFailed ? (
                <p className="text-sm text-destructive">
                  This link didn&apos;t load as an image. Check the address.
                </p>
              ) : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- external user URL, preview only */}
                  <img
                    src={trimmed}
                    alt="Preview"
                    referrerPolicy="no-referrer"
                    className="size-16 rounded-full object-cover"
                    onError={() => setPreviewFailed(true)}
                  />
                  <span className="text-sm text-muted-foreground">Preview</span>
                </>
              )}
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!isValid || previewFailed || isSaving}>
              {isSaving ? "Saving" : "Save photo"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
