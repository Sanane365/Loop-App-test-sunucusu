import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { ImagePlus, Loader2, Palette, Save, Sparkles, X } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";

const stickerBackgrounds = [
  { label: "Şeffaf", value: "transparent" },
  { label: "Mor", value: "#7c3aed" },
  { label: "Pembe", value: "#ec4899" },
  { label: "Turkuaz", value: "#0891b2" },
  { label: "Sarı", value: "#f59e0b" },
  { label: "Beyaz", value: "#ffffff" },
];

export default function StickerStudio() {
  const { user } = useAuth();
  const { toast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [emoji, setEmoji] = useState("✨");
  const [background, setBackground] = useState("transparent");
  const [textColor, setTextColor] = useState("#ffffff");
  const [fontSize, setFontSize] = useState(42);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");

  useEffect(() => {
    if (!imageFile) {
      setImageUrl(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      setPreviewError("Sticker önizlemesi başlatılamadı.");
      return;
    }

    setPreviewError("");
    let cancelled = false;
    const drawSticker = (image?: HTMLImageElement) => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.save();
      context.beginPath();
      context.arc(256, 256, 224, 0, Math.PI * 2);
      if (background !== "transparent") {
        context.fillStyle = background;
        context.fill();
      }

      if (image) {
        context.save();
        context.beginPath();
        context.arc(256, 256, 216, 0, Math.PI * 2);
        context.clip();
        const scale = Math.max(432 / image.width, 432 / image.height);
        const width = image.width * scale;
        const height = image.height * scale;
        context.drawImage(image, 256 - width / 2, 256 - height / 2, width, height);
        context.restore();
      }

      context.lineWidth = 9;
      context.strokeStyle = "rgba(255,255,255,0.96)";
      context.stroke();
      context.restore();

      context.textAlign = "center";
      context.textBaseline = "middle";
      context.shadowColor = "rgba(0,0,0,0.45)";
      context.shadowBlur = 7;
      if (emoji.trim()) {
        context.font = `${Math.round(fontSize * 1.65)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        context.fillText(emoji.trim(), 256, text.trim() ? 175 : 256, 360);
      }

      const words = text.trim().split(/\s+/).filter(Boolean);
      if (words.length) {
        const wrapText = (size: number) => {
          context.font = `700 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
          const wrappedLines: string[] = [];
          let currentLine = "";
          for (const word of words) {
            const nextLine = currentLine ? `${currentLine} ${word}` : word;
            if (currentLine && context.measureText(nextLine).width > 370) {
              wrappedLines.push(currentLine);
              currentLine = word;
            } else {
              currentLine = nextLine;
            }
          }
          if (currentLine) wrappedLines.push(currentLine);
          return wrappedLines;
        };
        let drawFontSize = fontSize;
        let lines = wrapText(drawFontSize);
        while (lines.length > 5 && drawFontSize > 18) {
          drawFontSize -= 2;
          lines = wrapText(drawFontSize);
        }

        const lineHeight = drawFontSize * 1.12;
        const centerY = emoji.trim() ? 315 : 256;
        const firstY = centerY - ((lines.length - 1) * lineHeight) / 2;
        context.lineWidth = Math.max(4, drawFontSize * 0.12);
        context.lineJoin = "round";
        context.strokeStyle = "rgba(0,0,0,0.68)";
        context.fillStyle = textColor;
        lines.slice(0, 5).forEach((lineText, index) => {
          const y = firstY + index * lineHeight;
          context.strokeText(lineText, 256, y, 390);
          context.fillText(lineText, 256, y, 390);
        });
      }
      context.shadowBlur = 0;
    };

    if (imageUrl) {
      const image = new Image();
      image.onload = () => { if (!cancelled) drawSticker(image); };
      image.onerror = () => {
        if (cancelled) return;
        setPreviewError("Seçilen görsel önizlemede açılamadı.");
        drawSticker();
      };
      image.src = imageUrl;
    } else {
      drawSticker();
    }
    return () => { cancelled = true; };
  }, [background, emoji, fontSize, imageUrl, text, textColor]);

  const saveSticker = async () => {
    if (!user) return;
    const stickerName = name.trim();
    if (!stickerName) {
      toast({ title: "Sticker için bir ad yazın.", variant: "destructive" });
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) {
      toast({ title: "Sticker önizlemesi hazır değil.", variant: "destructive" });
      return;
    }

    setSaving(true);
    setSaveStatus("");
    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(result => result ? resolve(result) : reject(new Error("Sticker görseli oluşturulamadı.")), "image/png");
      });
      const formData = new FormData();
      formData.append("file", blob, `${stickerName.slice(0, 50)}.png`);
      formData.append("name", stickerName);
      const response = await fetch("/api/dm/stickers", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(result?.error || "Sticker kaydedilemedi.");
      setSaveStatus("Sticker DM sticker koleksiyonuna eklendi.");
      toast({ title: "Sticker koleksiyonuna eklendi." });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Sticker kaydedilemedi.";
      toast({ title: message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <AppLayout>
        <div className="mx-4 mt-8 rounded-2xl border border-border bg-card p-6 text-center">
          <h1 className="text-xl font-bold">Sticker Stüdyosu</h1>
          <p className="mt-2 text-sm text-muted-foreground">Sticker tasarlamak için önce giriş yapın.</p>
          <Link href="/login" className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Giriş yap</Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-5 px-4 py-6">
        <header className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Palette className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Sticker Stüdyosu</h1>
            <p className="mt-1 text-sm text-muted-foreground">Kendi sticker’ını tasarla ve DM koleksiyonuna ekle.</p>
          </div>
        </header>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <section className="order-2 space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5 lg:order-1">
            <div>
              <label htmlFor="sticker-name" className="mb-1.5 block text-sm font-semibold">Sticker adı</label>
              <Input id="sticker-name" value={name} onChange={event => setName(event.target.value)} maxLength={60} placeholder="Örn. Günaydın" />
            </div>
            <div>
              <label htmlFor="sticker-emoji" className="mb-1.5 block text-sm font-semibold">Emoji</label>
              <Input id="sticker-emoji" value={emoji} onChange={event => setEmoji(event.target.value)} maxLength={12} placeholder="✨" />
            </div>
            <div>
              <label htmlFor="sticker-text" className="mb-1.5 block text-sm font-semibold">Sticker yazısı</label>
              <textarea
                id="sticker-text"
                value={text}
                onChange={event => setText(event.target.value)}
                maxLength={90}
                rows={3}
                placeholder="Kısa bir mesaj yaz..."
                className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold">Arka plan</p>
              <div className="flex flex-wrap gap-2">
                {stickerBackgrounds.map(option => (
                  <button
                    key={option.value}
                    type="button"
                    aria-label={`${option.label} arka plan`}
                    aria-pressed={background === option.value}
                    onClick={() => setBackground(option.value)}
                    className={`h-9 w-9 rounded-full border-2 ${background === option.value ? "border-primary ring-2 ring-primary/20" : "border-border"}`}
                    style={{
                      background: option.value === "transparent"
                        ? "conic-gradient(#ddd 25%, white 0 50%, #ddd 0 75%, white 0) 0 / 12px 12px"
                        : option.value,
                    }}
                  />
                ))}
                <label className="flex h-9 items-center gap-2 rounded-full border border-border px-3 text-xs font-medium">
                  Yazı rengi
                  <input aria-label="Sticker yazı rengi" type="color" value={textColor} onChange={event => setTextColor(event.target.value)} className="h-6 w-6 cursor-pointer border-0 bg-transparent p-0" />
                </label>
              </div>
            </div>
            <div>
              <label htmlFor="sticker-size" className="mb-1.5 flex items-center justify-between text-sm font-semibold">
                Yazı boyutu <span className="text-xs font-normal text-muted-foreground">{fontSize}px</span>
              </label>
              <Input id="sticker-size" type="range" min={28} max={64} value={fontSize} onChange={event => setFontSize(Number(event.target.value))} className="cursor-pointer" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={event => {
                  const file = event.target.files?.[0];
                  if (file && file.size > 8 * 1024 * 1024) {
                    toast({ title: "Görsel 8 MB'dan küçük olmalı.", variant: "destructive" });
                  } else {
                    setImageFile(file ?? null);
                  }
                  event.target.value = "";
                }}
              />
              <Button type="button" variant="outline" onClick={() => imageInputRef.current?.click()}>
                <ImagePlus className="h-4 w-4" /> Görsel ekle
              </Button>
              {imageFile && (
                <Button type="button" variant="ghost" size="sm" onClick={() => setImageFile(null)}>
                  <X className="h-4 w-4" /> Görseli kaldır
                </Button>
              )}
            </div>
            <Button className="w-full" onClick={() => void saveSticker()} disabled={saving || !name.trim() || Boolean(previewError)}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? "Kaydediliyor..." : "Sticker’ı kaydet"}
            </Button>
            <p role="status" aria-live="polite" className="min-h-5 text-center text-xs text-muted-foreground">{saveStatus}</p>
          </section>

          <section className="order-1 flex flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card/70 p-4 sm:p-6 lg:order-2">
            <div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-primary" /> Canlı önizleme</div>
            <div
              className="w-full max-w-[360px] rounded-3xl border border-border p-3"
              style={{ background: "conic-gradient(#e5e7eb 25%, white 0 50%, #e5e7eb 0 75%, white 0) 0 / 20px 20px" }}
            >
              <canvas ref={canvasRef} width={512} height={512} aria-label="Tasarlanan sticker önizlemesi" className="block h-auto w-full" />
            </div>
            {previewError && <p role="alert" className="text-center text-sm text-destructive">{previewError}</p>}
            <p className="text-center text-xs text-muted-foreground">Şeffaf arka planla PNG olarak kaydedilir.</p>
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
