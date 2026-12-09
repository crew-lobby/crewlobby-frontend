"use client";

import { useRef, useState } from "react";
import { isAxiosError } from "axios";
import { Camera, Link2, Trash2, Upload } from "lucide-react";

import { LoadingSpinner } from "@/components/loading-spinner";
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
import { cn } from "@/lib/utils";

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_BYTES = 2 * 1024 * 1024;

function errorMessage(error: unknown, fallback: string) {
  if (isAxiosError(error)) {
    const message = (error.response?.data as { message?: string } | undefined)?.message;
    if (error.response?.status === 403) return "You can't change this image.";
    if (message && message !== "Validation error") return message;
    const issue = (error.response?.data as { issues?: { message?: string }[] } | undefined)
      ?.issues?.[0]?.message;
    if (issue) return issue;
  }
  return fallback;
}

type ImagePickerProps = {
  /** What the image is called on screen. */
  noun: "photo" | "logo";
  image: string | null;
  canEdit: boolean;
  /** The picture itself (avatar, logo tile...). */
  children: React.ReactNode;
  className?: string;
  onUpload: (file: File) => Promise<unknown>;
  /** An empty string removes the image. */
  onSetUrl: (url: string) => Promise<unknown>;
};

/** An image with upload, link and remove, for whoever may edit it. */
export function ImagePicker({
  noun,
  image,
  canEdit,
  children,
  className = "rounded-full",
  onUpload,
  onSetUrl,
}: ImagePickerProps) {
  const fileInput = useRef<HTMLInputElement>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);

  async function run(action: () => Promise<unknown>, fallback: string) {
    setIsSaving(true);
    setError(null);
    try {
      await action();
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

    await run(() => onUpload(file), `We couldn't upload this ${noun}.`);
  }

  if (!canEdit) return <>{children}</>;

  return (
    <div className="flex flex-col items-start gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={cn("group relative focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none", className)}
            aria-label={`Change ${noun}`}
            disabled={isSaving}
          >
            {children}
            <span
              className={cn(
                "absolute inset-0 flex items-center justify-center bg-black/45 text-white transition-opacity",
                className,
                isSaving ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
              )}
            >
              {isSaving ? <LoadingSpinner className="size-5 text-white" /> : <Camera className="size-5" />}
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuItem onSelect={() => fileInput.current?.click()}>
            <Upload /> Upload a {noun}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setLinkOpen(true)}>
            <Link2 /> Use a link
          </DropdownMenuItem>
          {image && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => run(() => onSetUrl(""), `We couldn't remove the ${noun}.`)}
              >
                <Trash2 /> Remove {noun}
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

      <ImageLinkDialog
        noun={noun}
        open={linkOpen}
        onOpenChange={setLinkOpen}
        current={image}
        onSave={async (url) => {
          const ok = await run(() => onSetUrl(url), "We couldn't save this link.");
          if (ok) setLinkOpen(false);
        }}
        isSaving={isSaving}
        error={error}
      />
    </div>
  );
}

function ImageLinkDialog({
  noun,
  open,
  onOpenChange,
  current,
  onSave,
  isSaving,
  error,
}: {
  noun: string;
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
          <DialogTitle>Use a {noun} from a link</DialogTitle>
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
            <Label htmlFor="image-link">Image URL</Label>
            <Input
              id="image-link"
              type="url"
              autoFocus
              placeholder="https://example.com/image.png"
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
              {isSaving ? "Saving" : `Save ${noun}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
