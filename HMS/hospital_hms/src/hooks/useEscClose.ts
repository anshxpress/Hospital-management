import { useEffect } from "react";

const useEscClose = (
  open: boolean,
  onClose: () => void,
  disabled: boolean = false
) => {
  useEffect(() => {
    if (!open || disabled) return;

    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };

    document.addEventListener("keydown", handleEsc);

    return () => {
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open, disabled, onClose]);
};

export default useEscClose;