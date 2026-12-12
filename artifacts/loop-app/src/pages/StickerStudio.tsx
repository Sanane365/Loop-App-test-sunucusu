import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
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

type StickerDesign = {
  text: string;
  emoji: string;
  background: string;
  textColor: string;
  fontSize: number;
  rotation: number;
  textX: number;
  textY: number;
};

type SavedSticker = {
  id: number;
  creatorId: number;
  name: string;
  mediaUrl: string;
  sourceMediaUrl: string | null;
  designData: Partial<StickerDesign> | null;
};

type TextBounds = { left: number; top: number; width: number; height: number };
type TextDragState = {
  pointerId: number;
  mode: "move" | "resize" | "rotate";
  startX: number;
  startY: number;
  textX: number;
  textY: number;
  fontSize: number;
  rotation: number;
  lastAngle: number;
};

function getStickerTextLayout(
  context: CanvasRenderingContext2D,
  text: string,
  fontSize: number,
  x: number,
  y: number,
) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return null;

  const wrapText = (size: number) => {
    context.font = `700 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    const lines: string[] = [];
    let currentLine = "";
    for (const word of words) {
      const nextLine = currentLine ? `${currentLine} ${word}` : word;
      if (currentLine && context.measureText(nextLine).width > 370) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = nextLine;
      }
    }
    if (currentLine) lines.push(currentLine);
    return lines;
  };

  let drawFontSize = fontSize;
  let lines = wrapText(drawFontSize);
  while (lines.length > 5 && drawFontSize > 18) {
    drawFontSize -= 2;
    lines = wrapText(drawFontSize);
  }
  lines = lines.slice(0, 5);
  context.font = `700 ${drawFontSize}px "Trebuchet MS", "Segoe UI", sans-serif`;
  const width = Math.min(390, Math.max(...lines.map(line => context.measureText(line).width)));
  const lineHeight = drawFontSize * 1.12;
  const firstY = y - ((lines.length - 1) * lineHeight) / 2;
  return {
    lines,
    fontSize: drawFontSize,
    lineHeight,
    firstY,
    left: x - width / 2,
    top: firstY - lineHeight / 2,
    width,
    height: lineHeight * lines.length,
  };
}

export default function StickerStudio() {
  const { user } = useAuth();
  const { toast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const previewImageRef = useRef<HTMLImageElement | null>(null);
  const textBoundsRef = useRef<TextBounds | null>(null);
  const textDragRef = useRef<TextDragState | null>(null);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [emoji, setEmoji] = useState("✨");
  const [background, setBackground] = useState("transparent");
  const [textColor, setTextColor] = useState("#ffffff");
  const [fontSize, setFontSize] = useState(42);
  const [rotation, setRotation] = useState(0);
  const [textPosition, setTextPosition] = useState({ x: 256, y: 315 });
  const [textSelected, setTextSelected] = useState(false);
  const [selectionBounds, setSelectionBounds] = useState<TextBounds | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [savedSourceUrl, setSavedSourceUrl] = useState<string | null>(null);
  const [clearSourceImage, setClearSourceImage] = useState(false);
  const [selectedStickerId, setSelectedStickerId] = useState<number | null>(null);
  const [stickers, setStickers] = useState<SavedSticker[]>([]);
  const [stickersLoading, setStickersLoading] = useState(false);
  const [imageReady, setImageReady] = useState(true);
  const [previewError, setPreviewError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const imageUrl = uploadedImageUrl ?? savedSourceUrl;

  useEffect(() => {
    if (!imageFile) {
      setUploadedImageUrl(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setUploadedImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    setStickersLoading(true);
    fetch("/api/dm/stickers?mine=true", { credentials: "include", cache: "no-store" })
      .then(async response => {
        const result = await response.json().catch(() => null);
        if (!response.ok) throw new Error(result?.error || "Stickerlar yüklenemedi.");
        if (!Array.isArray(result)) throw new Error("Sticker listesi geçersiz.");
        return result as SavedSticker[];
      })
      .then(result => { if (active) setStickers(result); })
      .catch(error => {
        if (active) toast({ title: error instanceof Error ? error.message : "Stickerlar yüklenemedi.", variant: "destructive" });
      })
      .finally(() => { if (active) setStickersLoading(false); });
    return () => { active = false; };
  }, [toast, user?.id]);

  useEffect(() => {
    previewImageRef.current = null;
    if (!imageUrl) {
      setImageReady(true);
      setPreviewError("");
      return;
    }

    let active = true;
    setImageReady(false);
    setPreviewError("");
    const image = new Image();
    image.onload = () => {
      if (!active) return;
      previewImageRef.current = image;
      setImageReady(true);
    };
    image.onerror = () => {
      if (!active) return;
      setPreviewError("Seçilen görsel önizlemede açılamadı.");
      setImageReady(true);
    };
    image.src = imageUrl;
    return () => { active = false; };
  }, [imageUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      setPreviewError("Sticker önizlemesi başlatılamadı.");
      return;
    }
    if (imageUrl && !imageReady) return;

    const drawSticker = (image?: HTMLImageElement) => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (background !== "transparent") {
        context.fillStyle = background;
        context.fillRect(0, 0, canvas.width, canvas.height);
      }

      if (image) {
        const scale = Math.max(canvas.width / image.width, canvas.height / image.height);
        const width = image.width * scale;
        const height = image.height * scale;
        context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
      }

      context.lineWidth = 8;
      context.strokeStyle = "rgba(255,255,255,0.96)";
      context.strokeRect(context.lineWidth / 2, context.lineWidth / 2, canvas.width - context.lineWidth, canvas.height - context.lineWidth);

      context.textAlign = "center";
      context.textBaseline = "middle";
      context.shadowColor = "rgba(0,0,0,0.45)";
      context.shadowBlur = 7;
      if (emoji.trim()) {
        context.font = `${Math.round(fontSize * 1.65)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        context.fillText(emoji.trim(), 256, text.trim() ? 175 : 256, 360);
      }

      const textLayout = getStickerTextLayout(context, text, fontSize, 0, 0);
      textBoundsRef.current = textLayout
        ? {
          left: textLayout.left - 10,
          top: textLayout.top - 10,
          width: textLayout.width + 20,
          height: textLayout.height + 20,
        }
        : null;
      setSelectionBounds(textSelected ? textBoundsRef.current : null);
      if (textLayout) {
        context.save();
        context.translate(textPosition.x, textPosition.y);
        context.rotate((rotation * Math.PI) / 180);
        context.font = `700 ${textLayout.fontSize}px "Trebuchet MS", "Segoe UI", sans-serif`;
        context.lineWidth = Math.max(4, textLayout.fontSize * 0.12);
        context.lineJoin = "round";
        context.strokeStyle = "rgba(0,0,0,0.68)";
        context.fillStyle = textColor;
        textLayout.lines.forEach((lineText, index) => {
          const lineY = textLayout.firstY + index * textLayout.lineHeight;
          context.strokeText(lineText, 0, lineY, 390);
          context.fillText(lineText, 0, lineY, 390);
        });
        context.restore();
      }
      context.shadowBlur = 0;
    };

    drawSticker(previewImageRef.current ?? undefined);
  }, [background, emoji, fontSize, imageReady, imageUrl, rotation, text, textColor, textPosition, textSelected]);

  const getCanvasPoint = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return null;
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * canvas.width,
      y: ((event.clientY - bounds.top) / bounds.height) * canvas.height,
    };
  };

  const startTextDrag = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!text.trim()) return;
    const point = getCanvasPoint(event);
    const bounds = textBoundsRef.current;
    if (!point || !bounds) return;
    const canvas = canvasRef.current;
    const canvasRect = canvas?.getBoundingClientRect();
    if (!canvas || !canvasRect?.width) return;
    const radians = (rotation * Math.PI) / 180;
    const deltaX = point.x - textPosition.x;
    const deltaY = point.y - textPosition.y;
    const localPoint = {
      x: textPosition.x + deltaX * Math.cos(radians) + deltaY * Math.sin(radians),
      y: textPosition.y - deltaX * Math.sin(radians) + deltaY * Math.cos(radians),
    };

    const canvasScale = canvas.width / canvasRect.width;
    const rotateHandleY = textPosition.y + bounds.top - 20 * canvasScale;
    const overRotateHandle = textSelected &&
      Math.hypot(localPoint.x - textPosition.x, localPoint.y - rotateHandleY) <= 28 * canvasScale;
    const overResizeHandle = !overRotateHandle && textSelected &&
      localPoint.x >= bounds.left + bounds.width - 32 &&
      localPoint.y >= bounds.top + bounds.height - 32 &&
      localPoint.x <= bounds.left + bounds.width + 8 &&
      localPoint.y <= bounds.top + bounds.height + 8;
    const overText = !overRotateHandle && localPoint.x >= bounds.left && localPoint.x <= bounds.left + bounds.width &&
      localPoint.y >= bounds.top && localPoint.y <= bounds.top + bounds.height;
    if (!overRotateHandle && !overResizeHandle && !overText) {
      setTextSelected(false);
      return;
    }

    event.preventDefault();
    textDragRef.current = {
      pointerId: event.pointerId,
      mode: overRotateHandle ? "rotate" : overResizeHandle ? "resize" : "move",
      startX: point.x,
      startY: point.y,
      textX: textPosition.x,
      textY: textPosition.y,
      fontSize,
      rotation,
      lastAngle: Math.atan2(point.y - textPosition.y, point.x - textPosition.x) * (180 / Math.PI),
    };
    setTextSelected(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveTextDrag = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const drag = textDragRef.current;
    const point = getCanvasPoint(event);
    if (!drag || drag.pointerId !== event.pointerId || !point) return;
    event.preventDefault();
    const deltaX = point.x - drag.startX;
    const deltaY = point.y - drag.startY;
    if (drag.mode === "move") {
      setTextPosition({
        x: Math.round(Math.max(0, Math.min(512, drag.textX + deltaX))),
        y: Math.round(Math.max(0, Math.min(512, drag.textY + deltaY))),
      });
    } else {
      if (drag.mode === "resize") {
        const radians = (rotation * Math.PI) / 180;
        const localDeltaX = deltaX * Math.cos(radians) + deltaY * Math.sin(radians);
        const localDeltaY = -deltaX * Math.sin(radians) + deltaY * Math.cos(radians);
        setFontSize(Math.round(Math.max(18, Math.min(64, drag.fontSize + (localDeltaX + localDeltaY) / 4))));
      } else {
        const angle = Math.atan2(point.y - drag.textY, point.x - drag.textX) * (180 / Math.PI);
        let deltaAngle = angle - drag.lastAngle;
        if (deltaAngle > 180) deltaAngle -= 360;
        if (deltaAngle < -180) deltaAngle += 360;
        drag.rotation = (drag.rotation + deltaAngle + 360) % 360;
        drag.lastAngle = angle;
        setRotation(Math.round(drag.rotation) % 360);
      }
    }
  };

  const finishTextDrag = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (textDragRef.current?.pointerId === event.pointerId) {
      textDragRef.current = null;
    }
  };

  const editSticker = (sticker: SavedSticker) => {
    const design = sticker.designData ?? {};
    const hasDesign = Object.keys(design).length > 0;
    setSelectedStickerId(sticker.id);
    setName(sticker.name);
    setText(design.text ?? "");
    setEmoji(hasDesign ? design.emoji ?? "" : "");
    setBackground(design.background ?? "transparent");
    setTextColor(design.textColor ?? "#ffffff");
    setFontSize(design.fontSize ?? 42);
    setRotation(design.rotation ?? 0);
    setTextPosition({ x: design.textX ?? 256, y: design.textY ?? 315 });
    setTextSelected(false);
    setImageFile(null);
    setSavedSourceUrl(sticker.sourceMediaUrl || (!hasDesign ? sticker.mediaUrl : null));
    setClearSourceImage(false);
    setSaveStatus(`“${sticker.name}” düzenleniyor.`);
  };

  const startNewSticker = () => {
    setSelectedStickerId(null);
    setName("");
    setText("");
    setEmoji("✨");
    setBackground("transparent");
    setTextColor("#ffffff");
    setFontSize(42);
    setRotation(0);
    setTextPosition({ x: 256, y: 315 });
    setTextSelected(false);
    setImageFile(null);
    setSavedSourceUrl(null);
    setClearSourceImage(false);
    setSaveStatus("");
  };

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
      formData.append("design", JSON.stringify({
        text,
        emoji,
        background,
        textColor,
        fontSize,
        rotation,
        textX: textPosition.x,
        textY: textPosition.y,
      }));
      formData.append("clearSource", String(clearSourceImage));
      if (imageFile) formData.append("sourceFile", imageFile, imageFile.name);
      const response = await fetch(
        selectedStickerId ? `/api/dm/stickers/${selectedStickerId}` : "/api/dm/stickers",
        {
        method: selectedStickerId ? "PATCH" : "POST",
        body: formData,
        credentials: "include",
        },
      );
      const result = await response.json().catch(() => null) as (SavedSticker & { error?: string }) | null;
      if (!response.ok) throw new Error(result?.error || `Sticker kaydedilemedi (HTTP ${response.status}).`);
      if (!result || typeof result.id !== "number") throw new Error("Sunucudan geçersiz sticker yanıtı alındı.");
      setSelectedStickerId(result.id);
      setStickers(current => selectedStickerId
        ? current.map(sticker => sticker.id === result.id ? result : sticker)
        : [result, ...current]);
      setImageFile(null);
      setSavedSourceUrl(result.sourceMediaUrl || null);
      setClearSourceImage(false);
      setSaveStatus(selectedStickerId ? "Sticker güncellendi." : "Sticker DM koleksiyonuna eklendi.");
      toast({ title: selectedStickerId ? "Sticker güncellendi." : "Sticker koleksiyonuna eklendi." });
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
              <input
                id="sticker-size"
                aria-label="Yazı boyutu"
                type="range"
                min={18}
                max={64}
                step={1}
                value={fontSize}
                onChange={event => setFontSize(Number(event.currentTarget.value))}
                className="h-9 w-full cursor-pointer accent-primary"
                style={{ touchAction: "pan-x" }}
              />
            </div>
            <div>
              <label htmlFor="sticker-rotation" className="mb-1.5 flex items-center justify-between text-sm font-semibold">
                Yazı açısı <span className="text-xs font-normal text-muted-foreground">{rotation}°</span>
              </label>
              <input
                id="sticker-rotation"
                aria-label="Yazı açısı"
                type="range"
                min={0}
                max={360}
                step={1}
                value={rotation}
                onChange={event => setRotation(Number(event.currentTarget.value))}
                className="h-9 w-full cursor-pointer accent-primary"
                style={{ touchAction: "pan-x" }}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label htmlFor="sticker-text-x" className="space-y-1 text-xs font-medium">
                <span className="flex justify-between">Yatay konum <span className="text-muted-foreground">{textPosition.x}</span></span>
                <input id="sticker-text-x" type="range" min={0} max={512} step={1} value={textPosition.x} onChange={event => setTextPosition(position => ({ ...position, x: Number(event.currentTarget.value) }))} className="h-8 w-full cursor-pointer accent-primary" style={{ touchAction: "pan-x" }} />
              </label>
              <label htmlFor="sticker-text-y" className="space-y-1 text-xs font-medium">
                <span className="flex justify-between">Dikey konum <span className="text-muted-foreground">{textPosition.y}</span></span>
                <input id="sticker-text-y" type="range" min={0} max={512} step={1} value={textPosition.y} onChange={event => setTextPosition(position => ({ ...position, y: Number(event.currentTarget.value) }))} className="h-8 w-full cursor-pointer accent-primary" style={{ touchAction: "pan-x" }} />
              </label>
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
                    setSavedSourceUrl(null);
                    setClearSourceImage(false);
                    setImageFile(file ?? null);
                  }
                  event.target.value = "";
                }}
              />
              <Button type="button" variant="outline" onClick={() => imageInputRef.current?.click()}>
                <ImagePlus className="h-4 w-4" /> Görsel ekle
              </Button>
              {imageFile || imageUrl ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => {
                  setImageFile(null);
                  setSavedSourceUrl(null);
                  setClearSourceImage(Boolean(selectedStickerId));
                }}>
                  <X className="h-4 w-4" /> Görseli kaldır
                </Button>
              ) : null}
            </div>
            <Button className="w-full" onClick={() => void saveSticker()} disabled={saving || !name.trim() || Boolean(previewError)}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? "Kaydediliyor..." : selectedStickerId ? "Değişiklikleri kaydet" : "Sticker’ı kaydet"}
            </Button>
            <p role="status" aria-live="polite" className="min-h-5 text-center text-xs text-muted-foreground">{saveStatus}</p>
          </section>

          <section className="order-1 flex flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card/70 p-4 sm:p-6 lg:order-2">
            <div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-primary" /> Canlı önizleme</div>
            <div
              className="w-full max-w-[360px] border border-border p-3"
              style={{ background: "conic-gradient(#e5e7eb 25%, white 0 50%, #e5e7eb 0 75%, white 0) 0 / 20px 20px" }}
            >
              <div className="relative">
                <canvas
                  ref={canvasRef}
                  width={512}
                  height={512}
                  aria-label={text.trim() ? "Yazıyı seçip sürükleyin; boyutlandırma tutamacını kullanın" : "Tasarlanan sticker önizlemesi"}
                  className={`block h-auto w-full ${text.trim() ? "cursor-grab active:cursor-grabbing" : ""}`}
                  style={{ touchAction: text.trim() ? "none" : "auto" }}
                  onPointerDown={startTextDrag}
                  onPointerMove={moveTextDrag}
                  onPointerUp={finishTextDrag}
                  onPointerCancel={finishTextDrag}
                  onLostPointerCapture={finishTextDrag}
                />
                {textSelected && selectionBounds && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute rounded-sm border-2 border-primary"
                    style={{
                      left: `${((textPosition.x + selectionBounds.left) / 512) * 100}%`,
                      top: `${((textPosition.y + selectionBounds.top) / 512) * 100}%`,
                      width: `${(selectionBounds.width / 512) * 100}%`,
                      height: `${(selectionBounds.height / 512) * 100}%`,
                      transform: `rotate(${rotation}deg)`,
                      transformOrigin: "center",
                    }}
                  >
                    <span className="absolute left-1/2 -top-3 h-3 w-0.5 -translate-x-1/2 bg-primary" />
                    <span className="absolute left-1/2 -top-7 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white bg-primary shadow" />
                    <span className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full border-2 border-white bg-primary shadow" />
                  </div>
                )}
              </div>
            </div>
            {previewError && <p role="alert" className="text-center text-sm text-destructive">{previewError}</p>}
            <p className="text-center text-xs text-muted-foreground">
              {text.trim()
                ? "Yazıyı sürükleyerek taşıyın; seçiliyken alt köşeden boyutlandırın, üst tutamaçtan döndürün."
                : "Şeffaf arka planla PNG olarak kaydedilir."}
            </p>
          </section>
        </div>

        <section className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold">Kayıtlı stickerlarım</h2>
              <p className="mt-1 text-xs text-muted-foreground">Bir stickerı seçerek düzenleyebilirsiniz.</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={startNewSticker}>Yeni sticker</Button>
          </div>
          {stickersLoading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Stickerlar yükleniyor...</p>
          ) : stickers.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Henüz tasarladığınız sticker yok.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {stickers.map(sticker => (
                <button
                  key={sticker.id}
                  type="button"
                  onClick={() => editSticker(sticker)}
                  aria-pressed={selectedStickerId === sticker.id}
                  className={`overflow-hidden rounded-xl border text-left transition hover:border-primary ${selectedStickerId === sticker.id ? "border-primary ring-2 ring-primary/20" : "border-border"}`}
                >
                  <span className="block aspect-square p-2" style={{ background: "conic-gradient(#e5e7eb 25%, white 0 50%, #e5e7eb 0 75%, white 0) 0 / 16px 16px" }}>
                    <img src={sticker.mediaUrl} alt="" loading="lazy" className="h-full w-full object-contain" />
                  </span>
                  <span className="block truncate px-2 pt-2 text-xs font-semibold">{sticker.name}</span>
                  <span className="block px-2 pb-2 pt-1 text-[11px] text-primary">Düzenle</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
