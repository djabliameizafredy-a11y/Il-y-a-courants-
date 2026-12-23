// Réduit une photo (1080 px max, JPEG) avant publication.
export function resizeImage(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onerror = () => rej(new Error("read"));
    r.onload = () => {
      const i = new window.Image();
      i.onerror = () => rej(new Error("img"));
      i.onload = () => {
        const k = Math.min(1, 1080 / Math.max(i.width, i.height));
        const c = document.createElement("canvas");
        c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
        c.getContext("2d")!.drawImage(i, 0, 0, c.width, c.height);
        res(c.toDataURL("image/jpeg", 0.8));
      };
      i.src = r.result as string;
    };
    r.readAsDataURL(file);
  });
}
