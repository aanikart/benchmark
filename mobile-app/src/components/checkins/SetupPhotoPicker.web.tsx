import { useRef } from "react";
import { SecondaryButton } from "../ui";
export function SetupPhotoPicker({
  onPhoto,
  onError,
}: {
  onPhoto: (uri: string) => void;
  onError: (message: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        hidden
        ref={input}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          if (!f.type.startsWith("image/") || f.size > 10 * 1024 * 1024) {
            onError(
              "Choose a photo under 10 MB, or continue with a placement note.",
            );
            return;
          }
          onPhoto(URL.createObjectURL(f));
        }}
      />
      <SecondaryButton
        label="Choose setup reference photo"
        onPress={() => input.current?.click()}
      />
    </>
  );
}
