export async function prepareImage(file: File, maxSide = 3000, quality = 0.9): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      const isHeic = /\.heic$|\.heif$/i.test(file.name) || /heic|heif/i.test(file.type);
      throw new Error(
        isHeic
          ? 'This browser cannot open HEIC photos. Take a photo directly or choose a JPEG/PNG.'
          : 'Could not read that image file. Try a JPEG or PNG photo.',
      );
    }

    const longest = Math.max(image.naturalWidth, image.naturalHeight);
    const scale = Math.min(1, maxSide / longest);
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('This browser cannot process images.');
    }
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Could not prepare the photo.'))),
        'image/jpeg',
        quality,
      );
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
