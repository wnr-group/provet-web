"use client";

import { useCallback, useState } from "react";
import Pic from "@/components/ui/Pic";

// A Pic that shows `fallback` when `src` cannot be loaded (e.g. an uploaded
// file that is no longer in storage), instead of an empty broken-image box.
export default function FallbackPic({ src, fallback, ...rest }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const failed = !src || failedSrc === src;
  // An image can fail before React is listening, so also check on attach.
  const ref = useCallback(
    (img) => {
      if (img && img.complete && !img.naturalWidth) setFailedSrc(src);
    },
    [src]
  );

  return (
    <Pic
      key={failed ? "fallback" : "src"}
      {...rest}
      ref={failed ? undefined : ref}
      src={failed ? fallback : src}
      onError={failed ? undefined : () => setFailedSrc(src)}
    />
  );
}
