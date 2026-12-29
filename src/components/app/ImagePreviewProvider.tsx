import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";

type PreviewImage = {
  src: string;
  alt: string;
};

const findImage = (target: EventTarget | null): HTMLImageElement | null => {
  if (!(target instanceof Element)) return null;
  if (target instanceof HTMLImageElement) return target;

  const control = target.closest("a, button, [role='button']");
  return control?.querySelector("img") ?? null;
};

const ImagePreviewProvider = ({ children }: { children: ReactNode }) => {
  const [preview, setPreview] = useState<PreviewImage | null>(null);

  const openPreview = (
    event: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>,
  ) => {
    const image = findImage(event.target);
    if (!image || image.closest("[data-image-preview-dialog]")) return;

    const src = image.currentSrc || image.getAttribute("src");
    if (!src) return;

    event.preventDefault();
    event.stopPropagation();
    setPreview({
      src,
      alt: image.alt.trim() || "Image preview",
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    openPreview(event);
  };

  return (
    <>
      <div
        className="contents"
        onClickCapture={openPreview}
        onKeyDownCapture={handleKeyDown}
      >
        {children}
      </div>
      <Dialog
        open={preview !== null}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
      >
        <DialogContent
          data-image-preview-dialog
          overlayClassName="z-[2100]"
          className="z-[2101] max-h-[96vh] w-fit max-w-[96vw] overflow-visible border-0 bg-transparent p-0 shadow-none [&>button]:right-2 [&>button]:top-2 [&>button]:z-10 [&>button]:rounded-full [&>button]:bg-black/60 [&>button]:p-2 [&>button]:text-white [&>button]:opacity-100 [&>button]:hover:bg-black/80 [&>button]:hover:text-white"
        >
          {preview && (
            <>
              <DialogTitle className="sr-only">{preview.alt}</DialogTitle>
              <DialogDescription className="sr-only">
                Full-size image preview.
              </DialogDescription>
              <img
                src={preview.src}
                alt={preview.alt}
                className="max-h-[92vh] max-w-[96vw] rounded-lg object-contain shadow-2xl"
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ImagePreviewProvider;
