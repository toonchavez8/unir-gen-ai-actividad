import { FiX } from "react-icons/fi";
import { Button } from "@/components/ui/button";

type ErrorToastProps = {
  message: string;
  onClose: () => void;
};

export function ErrorToast({ message, onClose }: ErrorToastProps) {
  if (!message) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[80] flex max-w-[calc(100vw-2.5rem)] items-center gap-4 rounded-md border border-destructive/60 bg-card px-4 py-3 text-sm shadow-xl"
      role="alert"
    >
      {message}
      <Button
        aria-label="Cerrar mensaje"
        onClick={onClose}
        size="icon"
        variant="ghost"
      >
        <FiX aria-hidden="true" />
      </Button>
    </div>
  );
}
