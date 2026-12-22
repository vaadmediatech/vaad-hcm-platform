/**
 * Crops an image to a centred square and scales it to `size` px, as JPEG.
 * Phone photos are often 3–10 MB; this keeps profile photos small and sharp.
 */
export const resizeToSquare = (file: File, size = 512, quality = 0.88): Promise<File> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      const target = Math.min(size, side);
      const canvas = document.createElement("canvas");
      canvas.width = target;
      canvas.height = target;

      const context = canvas.getContext("2d");
      if (!context) return reject(new Error("Canvas not supported"));

      context.imageSmoothingQuality = "high";
      context.drawImage(
        image,
        (image.naturalWidth - side) / 2,
        (image.naturalHeight - side) / 2,
        side,
        side,
        0,
        0,
        target,
        target
      );

      canvas.toBlob(
        (blob) => {
          if (!blob) return reject(new Error("Couldn't process the image"));
          resolve(new File([blob], "avatar.jpg", { type: "image/jpeg" }));
        },
        "image/jpeg",
        quality
      );
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Couldn't read the image"));
    };

    image.src = url;
  });
