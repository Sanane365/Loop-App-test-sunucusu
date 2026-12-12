import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useParams, useLocation, Link } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Send, ImagePlus, ArrowLeft, MessageCircle,
  Search, SlidersHorizontal, Mic, StopCircle, Pin,
  MessageSquarePlus, X, MoreVertical,
  BellOff, Heart, Trash2, CheckCircle2, Circle,
  Camera, Users, Phone, Video, Info, Gamepad2, Reply,
  Bookmark, Palette, ChevronRight, Copy, ExternalLink, Archive,
  ImageIcon, ShieldAlert, ShieldOff, Flag, Pencil, Flame, Plus, Languages,
} from "lucide-react";
import GifPicker from "@/components/shared/GifPicker";
import CompanionMascot from "@/components/companion/CompanionMascot";
import GamePanel from "@/components/games/GamePanel";
import { UserNameWithDecorations } from "@/components/shared/UserNameWithDecorations";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useListStories, getListStoriesQueryKey } from "@workspace/api-client-react";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _mapGiphyResults = (data: any[]) =>
  (data ?? []).map((g: any) => ({
    id: g.id,
    url: g.images?.original?.url ?? g.images?.fixed_height?.url ?? "",
    preview: g.images?.fixed_height_still?.url ?? g.images?.downsized_still?.url ?? g.images?.fixed_height?.url ?? "",
  })).filter((g: any) => g.url);
import { useAuth } from "@/lib/auth";

// ── Favori sistemi ──────────────────────────────────────────────────────────
interface FavEntry { emoji?: string; color: string; glow: string }
const FAV_EMOJIS: { emoji: string; color: string; glow: string; label: string }[] = [
  { emoji: "🔥", color: "#ff4500", glow: "#ff4500", label: "Ateş" },
  { emoji: "⚡", color: "#facc15", glow: "#facc15", label: "Şimşek" },
  { emoji: "💜", color: "#a855f7", glow: "#a855f7", label: "Mor kalp" },
  { emoji: "💙", color: "#3b82f6", glow: "#3b82f6", label: "Mavi kalp" },
  { emoji: "💚", color: "#22c55e", glow: "#22c55e", label: "Yeşil kalp" },
  { emoji: "❤️", color: "#ef4444", glow: "#ef4444", label: "Kırmızı kalp" },
  { emoji: "🧡", color: "#f97316", glow: "#f97316", label: "Turuncu kalp" },
  { emoji: "💛", color: "#eab308", glow: "#eab308", label: "Sarı kalp" },
  { emoji: "🖤", color: "#64748b", glow: "#64748b", label: "Siyah kalp" },
  { emoji: "🤍", color: "#cbd5e1", glow: "#cbd5e1", label: "Beyaz kalp" },
  { emoji: "🤎", color: "#a16207", glow: "#a16207", label: "Kahverengi kalp" },
  { emoji: "💔", color: "#dc2626", glow: "#dc2626", label: "Kırık kalp" },
  { emoji: "💕", color: "#f472b6", glow: "#f472b6", label: "Çift kalp" },
  { emoji: "💖", color: "#ec4899", glow: "#ec4899", label: "Parlayan kalp" },
  { emoji: "💗", color: "#fb7185", glow: "#fb7185", label: "Büyüyen kalp" },
  { emoji: "💘", color: "#e11d48", glow: "#e11d48", label: "Kalp oku" },
  { emoji: "💝", color: "#db2777", glow: "#db2777", label: "Kurdeleli kalp" },
  { emoji: "😂", color: "#f59e0b", glow: "#f59e0b", label: "Kahkaha" },
  { emoji: "🤣", color: "#fb923c", glow: "#fb923c", label: "Yerlere yatan kahkaha" },
  { emoji: "😄", color: "#facc15", glow: "#facc15", label: "Neşeli" },
  { emoji: "😁", color: "#eab308", glow: "#eab308", label: "Sırıtma" },
  { emoji: "😊", color: "#f59e0b", glow: "#f59e0b", label: "Gülümseme" },
  { emoji: "🙂", color: "#fbbf24", glow: "#fbbf24", label: "Hafif gülümseme" },
  { emoji: "😎", color: "#0ea5e9", glow: "#0ea5e9", label: "Havalı" },
  { emoji: "🤩", color: "#f97316", glow: "#f97316", label: "Yıldız gözler" },
  { emoji: "🥳", color: "#d946ef", glow: "#d946ef", label: "Parti yüzü" },
  { emoji: "😭", color: "#3b82f6", glow: "#3b82f6", label: "Yüksek sesle ağlama" },
  { emoji: "😢", color: "#60a5fa", glow: "#60a5fa", label: "Üzgün" },
  { emoji: "😅", color: "#f59e0b", glow: "#f59e0b", label: "Tedirgin gülümseme" },
  { emoji: "😮", color: "#f97316", glow: "#f97316", label: "Şaşkın" },
  { emoji: "😱", color: "#a855f7", glow: "#a855f7", label: "Korku" },
  { emoji: "🤔", color: "#eab308", glow: "#eab308", label: "Düşünüyor" },
  { emoji: "🙄", color: "#64748b", glow: "#64748b", label: "Göz devirme" },
  { emoji: "😴", color: "#6366f1", glow: "#6366f1", label: "Uykulu" },
  { emoji: "😍", color: "#ec4899", glow: "#ec4899", label: "Kalpli gözler" },
  { emoji: "🥰", color: "#f43f5e", glow: "#f43f5e", label: "Sevgi" },
  { emoji: "😘", color: "#e11d48", glow: "#e11d48", label: "Öpücük" },
  { emoji: "🤗", color: "#fb7185", glow: "#fb7185", label: "Sarılma" },
  { emoji: "🤭", color: "#f472b6", glow: "#f472b6", label: "Kıkırdama" },
  { emoji: "🤯", color: "#ef4444", glow: "#ef4444", label: "Beyin patlaması" },
  { emoji: "😡", color: "#dc2626", glow: "#dc2626", label: "Kızgın" },
  { emoji: "👍", color: "#2563eb", glow: "#2563eb", label: "Beğeni" },
  { emoji: "👎", color: "#64748b", glow: "#64748b", label: "Beğenmeme" },
  { emoji: "👌", color: "#14b8a6", glow: "#14b8a6", label: "Tamam" },
  { emoji: "✌️", color: "#8b5cf6", glow: "#8b5cf6", label: "Barış" },
  { emoji: "🤞", color: "#f59e0b", glow: "#f59e0b", label: "Şans" },
  { emoji: "👏", color: "#d97706", glow: "#d97706", label: "Alkış" },
  { emoji: "🙌", color: "#14b8a6", glow: "#14b8a6", label: "Kutlama" },
  { emoji: "💪", color: "#f97316", glow: "#f97316", label: "Güç" },
  { emoji: "🙏", color: "#8b5cf6", glow: "#8b5cf6", label: "Dua" },
  { emoji: "👋", color: "#06b6d4", glow: "#06b6d4", label: "El sallama" },
  { emoji: "🤝", color: "#0ea5e9", glow: "#0ea5e9", label: "Tokalaşma" },
  { emoji: "🫶", color: "#f43f5e", glow: "#f43f5e", label: "Kalp eller" },
  { emoji: "🎉", color: "#e11d48", glow: "#e11d48", label: "Parti" },
  { emoji: "🎊", color: "#f97316", glow: "#f97316", label: "Konfeti" },
  { emoji: "🎁", color: "#ec4899", glow: "#ec4899", label: "Hediye" },
  { emoji: "🏆", color: "#eab308", glow: "#eab308", label: "Kupa" },
  { emoji: "🥇", color: "#f59e0b", glow: "#f59e0b", label: "Birincilik" },
  { emoji: "💥", color: "#f97316", glow: "#f97316", label: "Çarpışma" },
  { emoji: "💫", color: "#818cf8", glow: "#818cf8", label: "Baş döndürme" },
  { emoji: "🚀", color: "#0ea5e9", glow: "#0ea5e9", label: "Roket" },
  { emoji: "✅", color: "#22c55e", glow: "#22c55e", label: "Onay" },
  { emoji: "❌", color: "#ef4444", glow: "#ef4444", label: "Çarpı" },
  { emoji: "❗", color: "#ef4444", glow: "#ef4444", label: "Önemli" },
  { emoji: "❓", color: "#3b82f6", glow: "#3b82f6", label: "Soru" },
  { emoji: "💡", color: "#facc15", glow: "#facc15", label: "Fikir" },
  { emoji: "💯", color: "#ef4444", glow: "#ef4444", label: "Yüz" },
  { emoji: "👀", color: "#06b6d4", glow: "#06b6d4", label: "Gözler" },
  { emoji: "✨", color: "#facc15", glow: "#facc15", label: "Parıltı" },
  { emoji: "🐶", color: "#d97706", glow: "#d97706", label: "Köpek" },
  { emoji: "🐱", color: "#f97316", glow: "#f97316", label: "Kedi" },
  { emoji: "🐭", color: "#94a3b8", glow: "#94a3b8", label: "Fare" },
  { emoji: "🐹", color: "#f59e0b", glow: "#f59e0b", label: "Hamster" },
  { emoji: "🐰", color: "#f472b6", glow: "#f472b6", label: "Tavşan" },
  { emoji: "🦊", color: "#ea580c", glow: "#ea580c", label: "Tilki" },
  { emoji: "🐻", color: "#92400e", glow: "#92400e", label: "Ayı" },
  { emoji: "🐼", color: "#64748b", glow: "#64748b", label: "Panda" },
  { emoji: "🐨", color: "#94a3b8", glow: "#94a3b8", label: "Koala" },
  { emoji: "🐯", color: "#f97316", glow: "#f97316", label: "Kaplan" },
  { emoji: "🦁", color: "#eab308", glow: "#eab308", label: "Aslan" },
  { emoji: "🐮", color: "#a16207", glow: "#a16207", label: "İnek" },
  { emoji: "🐷", color: "#fb7185", glow: "#fb7185", label: "Domuz" },
  { emoji: "🐸", color: "#22c55e", glow: "#22c55e", label: "Kurbağa" },
  { emoji: "🐵", color: "#a16207", glow: "#a16207", label: "Maymun" },
  { emoji: "🙈", color: "#92400e", glow: "#92400e", label: "Görmeyen maymun" },
  { emoji: "🙉", color: "#92400e", glow: "#92400e", label: "Duymayan maymun" },
  { emoji: "🙊", color: "#92400e", glow: "#92400e", label: "Konuşmayan maymun" },
  { emoji: "🐔", color: "#ef4444", glow: "#ef4444", label: "Tavuk" },
  { emoji: "🐧", color: "#0f172a", glow: "#0f172a", label: "Penguen" },
  { emoji: "🐦", color: "#38bdf8", glow: "#38bdf8", label: "Kuş" },
  { emoji: "🐤", color: "#facc15", glow: "#facc15", label: "Civciv" },
  { emoji: "🦆", color: "#eab308", glow: "#eab308", label: "Ördek" },
  { emoji: "🦅", color: "#78350f", glow: "#78350f", label: "Kartal" },
  { emoji: "🦉", color: "#7c3aed", glow: "#7c3aed", label: "Baykuş" },
  { emoji: "🦇", color: "#4c1d95", glow: "#4c1d95", label: "Yarasa" },
  { emoji: "🐺", color: "#64748b", glow: "#64748b", label: "Kurt" },
  { emoji: "🐗", color: "#78350f", glow: "#78350f", label: "Yaban domuzu" },
  { emoji: "🐴", color: "#a16207", glow: "#a16207", label: "At" },
  { emoji: "🦄", color: "#d946ef", glow: "#d946ef", label: "Unicorn" },
  { emoji: "🐝", color: "#eab308", glow: "#eab308", label: "Arı" },
  { emoji: "🐛", color: "#84cc16", glow: "#84cc16", label: "Tırtıl" },
  { emoji: "🦋", color: "#c084fc", glow: "#c084fc", label: "Kelebek" },
  { emoji: "🐌", color: "#a16207", glow: "#a16207", label: "Salyangoz" },
  { emoji: "🐞", color: "#dc2626", glow: "#dc2626", label: "Uğur böceği" },
  { emoji: "🐜", color: "#78350f", glow: "#78350f", label: "Karınca" },
  { emoji: "🕷️", color: "#475569", glow: "#475569", label: "Örümcek" },
  { emoji: "🦂", color: "#b45309", glow: "#b45309", label: "Akrep" },
  { emoji: "🐢", color: "#16a34a", glow: "#16a34a", label: "Kaplumbağa" },
  { emoji: "🐍", color: "#65a30d", glow: "#65a30d", label: "Yılan" },
  { emoji: "🦎", color: "#22c55e", glow: "#22c55e", label: "Kertenkele" },
  { emoji: "🦖", color: "#15803d", glow: "#15803d", label: "T-Rex" },
  { emoji: "🐙", color: "#e11d48", glow: "#e11d48", label: "Ahtapot" },
  { emoji: "🦑", color: "#c026d3", glow: "#c026d3", label: "Kalamar" },
  { emoji: "🦀", color: "#ef4444", glow: "#ef4444", label: "Yengeç" },
  { emoji: "🐠", color: "#06b6d4", glow: "#06b6d4", label: "Tropik balık" },
  { emoji: "🐟", color: "#0ea5e9", glow: "#0ea5e9", label: "Balık" },
  { emoji: "🐬", color: "#0284c7", glow: "#0284c7", label: "Yunus" },
  { emoji: "🐳", color: "#2563eb", glow: "#2563eb", label: "Balina" },
  { emoji: "🦈", color: "#475569", glow: "#475569", label: "Köpek balığı" },
  { emoji: "🐊", color: "#15803d", glow: "#15803d", label: "Timsah" },
  { emoji: "🐘", color: "#64748b", glow: "#64748b", label: "Fil" },
  { emoji: "🦏", color: "#475569", glow: "#475569", label: "Gergedan" },
  { emoji: "🦛", color: "#64748b", glow: "#64748b", label: "Su aygırı" },
  { emoji: "🐪", color: "#d97706", glow: "#d97706", label: "Deve" },
  { emoji: "🦒", color: "#eab308", glow: "#eab308", label: "Zürafa" },
  { emoji: "🦓", color: "#475569", glow: "#475569", label: "Zebra" },
  { emoji: "🦘", color: "#a16207", glow: "#a16207", label: "Kanguru" },
  { emoji: "🦬", color: "#78350f", glow: "#78350f", label: "Bizon" },
  { emoji: "🦌", color: "#a16207", glow: "#a16207", label: "Geyik" },
  { emoji: "🦙", color: "#d97706", glow: "#d97706", label: "Lama" },
  { emoji: "🌙", color: "#818cf8", glow: "#818cf8", label: "Ay" },
  { emoji: "⭐", color: "#fbbf24", glow: "#fbbf24", label: "Yıldız" },
  { emoji: "🌊", color: "#06b6d4", glow: "#06b6d4", label: "Dalga" },
  { emoji: "🌸", color: "#f472b6", glow: "#f472b6", label: "Çiçek" },
  { emoji: "💎", color: "#67e8f9", glow: "#67e8f9", label: "Elmas" },
  { emoji: "🎯", color: "#fb923c", glow: "#fb923c", label: "Hedef" },
  { emoji: "🌈", color: "#f9a8d4", glow: "#f9a8d4", label: "Gökkuşağı" },
  { emoji: "🍀", color: "#4ade80", glow: "#4ade80", label: "Yonca" },
  { emoji: "🎸", color: "#fde68a", glow: "#fde68a", label: "Gitar" },
];
const DEFAULT_FAV: FavEntry = { color: "#a855f7", glow: "#a855f7" };

// ── DM Tema sistemi ─────────────────────────────────────────────────────────
interface DmTheme { bubble: string; bgStyle: string }
const BUBBLE_THEMES = [
  { id: "violet",  label: "Mor",      light: "#EAE4FF", dark: "rgba(109,40,217,0.28)",  dot: "#a78bfa" },
  { id: "blue",    label: "Mavi",     light: "#DBEAFE", dark: "rgba(37,99,235,0.28)",   dot: "#60a5fa" },
  { id: "rose",    label: "Gül",      light: "#FCE7F3", dark: "rgba(190,18,60,0.28)",   dot: "#fb7185" },
  { id: "green",   label: "Yeşil",    light: "#D1FAE5", dark: "rgba(5,150,105,0.28)",   dot: "#34d399" },
  { id: "orange",  label: "Turuncu",  light: "#FFEDD5", dark: "rgba(194,65,12,0.28)",   dot: "#fb923c" },
  { id: "teal",    label: "Turkuaz",  light: "#CCFBF1", dark: "rgba(13,148,136,0.28)",  dot: "#2dd4bf" },
  { id: "yellow",  label: "Sarı",     light: "#FEF9C3", dark: "rgba(161,98,7,0.28)",    dot: "#facc15" },
  { id: "zinc",    label: "Gri",      light: "#F4F4F5", dark: "rgba(82,82,91,0.35)",    dot: "#a1a1aa" },
];
const DM_BG_STYLES = [
  { id: "none",         label: "Sade",          css: {} },
  { id: "violet-glow",  label: "Mor Işık",      css: { background: "radial-gradient(ellipse at 50% 0%, rgba(139,92,246,0.09) 0%, transparent 70%)" } },
  { id: "ocean",        label: "Okyanus",        css: { background: "linear-gradient(180deg, rgba(14,165,233,0.06) 0%, rgba(20,184,166,0.06) 100%)" } },
  { id: "sunset",       label: "Gün Batımı",     css: { background: "linear-gradient(160deg, rgba(251,146,60,0.07) 0%, rgba(244,114,182,0.07) 100%)" } },
  { id: "stars",        label: "Yıldızlar",      css: { backgroundImage: "radial-gradient(circle, rgba(148,163,184,0.25) 1px, transparent 1px)", backgroundSize: "36px 36px" } },
];
import { formatDistanceToNow, format, isToday, isYesterday, isSameWeek } from "date-fns";
import { tr } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";
import { useCall } from "@/lib/callContext";
import { useLanguage } from "@/hooks/use-language";

interface DmUser {
  id: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  thought?: string | null;
  thoughtUpdatedAt?: string | null;
  badgeAssetUrl?: string | null;
  emblemAssetUrl?: string | null;
  badgeLabel?: string | null;
}

interface DmMessage {
  id: number;
  senderId: number;
  receiverId: number;
  content: string | null;
  mediaUrl: string | null;
  mediaType: string | null;
  voiceUrl: string | null;
  voiceDuration: number | null;
  isRead: boolean;
  likeCount?: number;
  isLiked?: boolean;
  likedEmoji?: string | null;
  reactionEmoji?: string | null;
  sender: DmUser | null;
  createdAt: string;
}

interface DmSticker {
  id: number;
  creatorId: number;
  name: string;
  mediaUrl: string;
  createdAt: string;
  isFavorite: boolean;
}

interface DmStreak {
  isCompanion: boolean;
  days: number;
  currentDayComplete: boolean;
  startDate: string | null;
  lastActiveDate: string | null;
  messageCount: number;
  voiceSeconds: number;
}

interface Conversation {
  user: DmUser | null;
  lastMessage: DmMessage;
  unreadCount: number;
}

interface IncomingMessageRequest {
  id: number;
  senderId: number;
  content: string;
  createdAt: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

type FilterTab = "tumu" | "okunmamis" | "requests" | "gruplar" | "sabitlenen" | "arsivlenen";

function streakAccent(days: number) {
  if (days >= 100) return "#a855f7";
  if (days >= 30) return "#ec4899";
  if (days >= 7) return "#ef4444";
  return "#f97316";
}

function formatVoiceTime(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours} sa ${minutes} dk ses`;
  if (minutes > 0) return `${minutes} dk ses`;
  return seconds > 0 ? `${seconds} sn ses` : "";
}

function formatMsgTime(dateStr: string) {
  const d = new Date(dateStr);
  if (isToday(d)) return format(d, "HH:mm");
  if (isYesterday(d)) return "Dün";
  if (isSameWeek(d, new Date(), { locale: tr }))
    return format(d, "EEE", { locale: tr }).charAt(0).toUpperCase() + format(d, "EEE", { locale: tr }).slice(1, 3);
  return format(d, "dd.MM");
}

function formatDmBanWarning(reason?: string, expiresAt?: string | null) {
  if (!expiresAt) return `${reason || "DM alanında mesajlaşma erişimin kısıtlandı."} Süre: Süresiz.`;
  const remaining = new Date(expiresAt).getTime() - Date.now();
  if (remaining <= 0) return reason || "DM alanında mesajlaşma erişimin kısıtlandı.";
  const minutes = Math.ceil(remaining / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  const duration = `${days > 0 ? `${days} gün ` : ""}${hours > 0 ? `${hours} saat ` : ""}${mins > 0 || (days === 0 && hours === 0) ? `${mins} dakika` : ""}`.trim();
  return `${reason || "DM alanında mesajlaşma erişimin kısıtlandı."} Kalan süre: ${duration}.`;
}

function SharedBookCard({ bookId, fallbackTitle, isMe, onOpen }: { bookId: string; fallbackTitle: string; isMe: boolean; onOpen: () => void }) {
  const [book, setBook] = useState<{ title?: string; cover?: string | null; author?: { displayName?: string } | null } | null>(null);

  useEffect(() => {
    fetch(`/api/books/${encodeURIComponent(bookId)}`, { credentials: "include", cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(data => setBook(data))
      .catch(() => {});
  }, [bookId]);

  return (
    <button type="button" onClick={onOpen} className={`group flex w-[240px] flex-col overflow-hidden rounded-[18px] text-left shadow-sm transition hover:scale-[1.01] ${isMe ? "bg-[#EAE4FF] dark:bg-violet-900/40" : "bg-white dark:bg-zinc-800/90"}`}>
      <div className="relative h-[190px] w-full overflow-hidden bg-violet-950/40">
        {book?.cover ? <img src={book.cover} alt={book.title || fallbackTitle} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center text-5xl">📖</div>}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/10" />
        <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2 py-1 text-[10px] font-bold text-white backdrop-blur">📚 Kitap</span>
      </div>
      <div className="p-3">
        <p className="line-clamp-2 text-[14px] font-black text-foreground">{book?.title || fallbackTitle}</p>
        {book?.author?.displayName && <p className="mt-1 truncate text-[11px] text-muted-foreground">{book.author.displayName}</p>}
        <p className="mt-2 text-[10px] font-semibold text-primary">Kitabı görüntüle <ExternalLink className="ml-1 inline h-3 w-3" /></p>
      </div>
    </button>
  );
}

function lastMsgPreview(msg: Pick<DmMessage, "content" | "mediaUrl" | "mediaType" | "voiceUrl">) {
  if (msg.voiceUrl) return "🎤 sesli mesaj gönderdi";
  if (msg.content) {
    if (msg.content.startsWith("__STORY_REACTION__:")) {
      const emoji = msg.content.split(":")[2] ?? "❤️";
      return `${emoji} hikayene tepki verdi`;
    }
    if (msg.content.startsWith("__STORY_REPLY__:")) {
      const text = msg.content.split(":").slice(2).join(":");
      return `📖 hikaye yanıtı: ${text}`;
    }
    if (msg.content.startsWith("__LOOP_HIGHLIGHT_REPLY__:")) {
      const text = msg.content.split(":").slice(2).join(":");
      return `✨ öne çıkanınıza yorum yaptı: ${text}`;
    }
    if (msg.content.startsWith("__LOOP_STORY_MENTION__:")) return "📖 Loopda sizden bahsetti";
    if (msg.content.startsWith("__LOOP_POST_SHARE__:")) {
      return "📎 bir gönderi paylaştı";
    }
    if (msg.content.startsWith("__LOOP_BOOK_SHARE__:") || msg.content.startsWith("_LOOP_BOOK_SHARE_:") || msg.content.startsWith("__LOOP_BOOK_SHARE_:")) {
      return "📚 bir kitap paylaştı";
    }
    if (msg.content.startsWith("__LOOP_VIDEO_SHARE__:")) return "🎬 bir Loop videosu paylaştı";
    if (msg.content.startsWith("__LOOP_GIF__:")) return "🖼 GIF gönderdi";
    if (msg.content.startsWith("__LOOP_STICKER__:")) return "🎨 Sticker gönderdi";
    if (msg.content.startsWith("__LOOP_FORWARD__:")) return "↪ İletilen mesaj";
    if (msg.content.startsWith("__LOOP_FORWARD_MEDIA__:")) return "↪ İletilen medya";
    if (msg.content.startsWith("__LOOP_CALL_VOICE__")) return "📞 sesli arama";
    if (msg.content.startsWith("__LOOP_CALL_VIDEO__")) return "📹 görüntülü arama";
    return msg.content;
  }
  if (msg.mediaUrl) {
    if (msg.mediaType === "video") return "video gönderdi";
    if (msg.mediaType === "audio") return "sesli mesaj gönderdi";
    return "fotoğraf gönderdi";
  }
  return "...";
}

function isSpecialPreview(msg: DmMessage) {
  return !msg.content && (!!msg.mediaUrl || !!msg.voiceUrl);
}

// Mock active users (decorative)
const ACTIVE_USERS = [
  { id: 0, initial: "S", color: "from-violet-500 to-purple-600" },
  { id: 1, initial: "A", color: "from-pink-500 to-rose-500" },
  { id: 2, initial: "E", color: "from-blue-500 to-indigo-500" },
  { id: 3, initial: "M", color: "from-green-500 to-emerald-500" },
];

// ── Sevimli Düşünce Balonu ──────────────────────────────────────────
type BubbleColor = "primary" | "violet" | "pink" | "sky" | "emerald" | "orange";

const BUBBLE_COLORS: Record<BubbleColor, { border: string; text: string }> = {
  primary: { border: "rgba(124,58,237,0.45)", text: "#7c3aed" },
  violet:  { border: "rgba(139,92,246,0.45)", text: "#8b5cf6" },
  pink:    { border: "rgba(236,72,153,0.45)", text: "#ec4899" },
  sky:     { border: "rgba(14,165,233,0.45)", text: "#0ea5e9" },
  emerald: { border: "rgba(16,185,129,0.45)", text: "#10b981" },
  orange:  { border: "rgba(249,115,22,0.45)", text: "#f97316" },
};

function ThoughtBubble({ text, color = "primary", isEmpty = false }: {
  text: string;
  color?: BubbleColor;
  isEmpty?: boolean;
}) {
  const c = BUBBLE_COLORS[color];
  return (
    <div className="relative w-full" style={{ paddingBottom: 5 }}>
      {/* Balon gövdesi — bg-card ile tam opak, kenarlık inline */}
      <div
        className="relative w-full rounded-[14px] bg-white px-2.5 py-1.5 pl-4 shadow-[0_7px_20px_rgba(0,0,0,0.24)] dark:bg-[#171027]"
        style={{ border: `1px solid ${c.border}`, borderLeft: `3px solid ${c.text}` }}
      >
        <span className="absolute left-1.5 top-1 text-[12px] font-black leading-none opacity-35" style={{ color: c.text }}>&ldquo;</span>
        <span className="mb-0.5 block text-[6px] font-black uppercase tracking-[0.18em] opacity-45" style={{ color: c.text }}>Düşünce</span>
        <p
          className={`text-[8px] font-medium leading-[1.25] line-clamp-2 tracking-tight ${isEmpty ? "italic" : ""}`}
          style={{ color: isEmpty ? `${c.text}80` : c.text }}
        >
          {text}
        </p>
      </div>
    </div>
  );
}

// ── Group avatar stack (overlapping half-circles) ─────────────────────────────
function GroupAvatarStack({ members }: { members: { id: number; displayName: string; avatarUrl: string | null }[] }) {
  const shown = members.slice(0, 3);
  const offsets = [0, 18, 36];
  const sizes = shown.length === 1 ? [52] : shown.length === 2 ? [34, 34] : [28, 28, 28];
  const totalWidth = shown.length === 1 ? 52 : shown.length === 2 ? 46 : 52;
  return (
    <div className="relative flex-shrink-0" style={{ width: 52, height: 52 }}>
      {shown.map((m, i) => {
        const size = sizes[i] ?? 28;
        const left = offsets[i] ?? 0;
        const top = shown.length === 3
          ? (i === 0 ? 12 : i === 1 ? 0 : 12)
          : (52 - size) / 2;
        return (
          <div
            key={m.id}
            className="absolute rounded-full border-2 border-background overflow-hidden bg-gradient-to-br from-primary/30 to-violet-400/30 flex items-center justify-center"
            style={{ width: size, height: size, left, top, zIndex: shown.length - i }}
          >
            {m.avatarUrl
              ? <img src={m.avatarUrl} className="w-full h-full object-cover" alt={m.displayName} />
              : <span className="text-primary font-bold" style={{ fontSize: size * 0.38 }}>{m.displayName.charAt(0)}</span>}
          </div>
        );
      })}
      {/* Grup rozeti */}
      <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-primary flex items-center justify-center border-2 border-background z-10">
        <Users className="w-2.5 h-2.5 text-white" />
      </div>
    </div>
  );
}

// ── Group row bileşeni (Gruplar ve Tümü sekmesinde kullanılır) ─────────────────
function GroupRow({ g, onClick }: { g: { id: number; name: string; members: any[]; lastMessage: any | null; createdAt: string }; onClick: () => void }) {
  return (
    <div
      className="flex items-center gap-3 px-4 py-3.5 border-b border-border/30 hover:bg-muted/40 active:bg-muted/60 transition-colors cursor-pointer"
      onClick={onClick}
    >
      <GroupAvatarStack members={g.members} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-bold text-[15px] truncate">{g.name}</span>
            <Users className="w-3 h-3 text-primary/50 flex-shrink-0" />
          </div>
          {g.lastMessage && (
            <span className="text-[11px] text-muted-foreground flex-shrink-0">
              {(() => {
                const d = new Date(g.lastMessage.createdAt);
                if (isToday(d)) return format(d, "HH:mm");
                if (isYesterday(d)) return "Dün";
                return format(d, "dd.MM");
              })()}
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground truncate">
          {g.lastMessage?.content
            ? `${g.members.find((m: any) => m.id === g.lastMessage.senderId)?.displayName?.split(" ")[0] ?? ""}: ${lastMsgPreview(g.lastMessage)}`
            : g.members.map((m: any) => m.displayName.split(" ")[0]).join(", ")}
        </p>
      </div>
    </div>
  );
}

// ── Group DM types ────────────────────────────────────────────────────────────
interface DmGroup {
  id: number;
  name: string;
  avatarUrl: string | null;
  createdBy: number;
  createdAt: string;
  members: { id: number; displayName: string; avatarUrl: string | null }[];
  lastMessage: DmGroupMessage | null;
}

interface DmGroupMessage {
  id: number;
  groupId: number;
  senderId: number;
  content: string | null;
  mediaUrl: string | null;
  mediaType: string | null;
  createdAt: string;
  likeCount?: number;
  isLiked?: boolean;
  likedEmoji?: string | null;
  reactionEmoji?: string | null;
  sender: { id: number; displayName: string; avatarUrl: string | null; username: string } | null;
}

export default function DirectMessages() {
  const { userId, groupId } = useParams<{ userId?: string; groupId?: string }>();
  const activeDmUserIdRef = useRef<number | null>(null);
  activeDmUserIdRef.current = userId ? Number(userId) : null;
  const [, setLocation] = useLocation();
  const { user: me } = useAuth();
  const { data: storyGroups } = useListStories({
    query: { queryKey: getListStoriesQueryKey(), refetchOnMount: "always" },
  });
  const storyUserIds = new Set((storyGroups ?? []).filter(group => group.hasUnviewed).map((group) => group.user.id));
  const { toast } = useToast();
  const { t } = useLanguage();
  const doubleTapEnabled = localStorage.getItem("loop-setting-doubleTap") !== "false";
  const doubleTapEmoji = localStorage.getItem("loop-setting-doubleTapEmoji") || "❤️";

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [incomingMessageRequests, setIncomingMessageRequests] = useState<IncomingMessageRequest[]>([]);
  const [messageRequestsLoading, setMessageRequestsLoading] = useState(false);
  const [messageRequestError, setMessageRequestError] = useState("");
  const [respondingRequestId, setRespondingRequestId] = useState<number | null>(null);
  const [conversationNames, setConversationNames] = useState<Record<number, { mine: string; theirs: string }>>({});
  const [messages, setMessages] = useState<DmMessage[]>([]);
  const [dmStreak, setDmStreak] = useState<DmStreak | null>(null);
  const [dmStreakError, setDmStreakError] = useState<string | null>(null);
  const [dmStreakOpen, setDmStreakOpen] = useState(false);
  const fetchedAcceptedFriendshipsRef = useRef<Set<string>>(new Set());
  const [otherUser, setOtherUser] = useState<DmUser | null>(null);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [stickerPanelOpen, setStickerPanelOpen] = useState(false);
  const [stickerTab, setStickerTab] = useState<"all" | "favorites">("all");
  const [stickers, setStickers] = useState<DmSticker[]>([]);
  const [stickersLoading, setStickersLoading] = useState(false);
  const [stickerSendingId, setStickerSendingId] = useState<number | null>(null);
  const stickerUploadRef = useRef<HTMLInputElement>(null);
  const [dmNames, setDmNames] = useState({ mine: "", theirs: "" });
  const [dmBanWarning, setDmBanWarning] = useState<string | null>(null);
  const [dmAccessMessage, setDmAccessMessage] = useState<string | null>(null);
  const [dmRequestPending, setDmRequestPending] = useState(false);
  const [nameDialogOpen, setNameDialogOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState({ mine: "", theirs: "" });
  const [savingNames, setSavingNames] = useState(false);

  // Swipe to reply
  const [dmReplyTo, setDmReplyTo] = useState<{ id: number; content: string; displayName: string } | null>(null);
  const [groupReplyTo, setGroupReplyTo] = useState<{ id: number; content: string; displayName: string } | null>(null);
  const swipeTouchStartX = useRef<number>(0);
  const swipeTouchMsgId = useRef<number | null>(null);
  const [swipingMsgId, setSwipingMsgId] = useState<number | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [dmComposerShift, setDmComposerShift] = useState(0);
  const [groupComposerShift, setGroupComposerShift] = useState(0);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Voice playback state (DM)
  const [playingVoiceId, setPlayingVoiceId] = useState<number | null>(null);
  const dmAudioRef = useRef<HTMLAudioElement | null>(null);

  // GIF picker state
  const [gifOpen, setGifOpen] = useState(false);

  useEffect(() => {
    if (!stickerPanelOpen) return;
    let cancelled = false;
    setStickersLoading(true);
    fetch("/api/dm/stickers", { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Stickerlar yüklenemedi.");
        return await response.json() as DmSticker[];
      })
      .then((items) => { if (!cancelled) setStickers(items); })
      .catch((error) => {
        if (!cancelled) toast({ title: error instanceof Error ? error.message : "Stickerlar yüklenemedi.", variant: "destructive" });
      })
      .finally(() => { if (!cancelled) setStickersLoading(false); });
    return () => { cancelled = true; };
  }, [stickerPanelOpen, toast]);

  // Friendship series state — { msgId: "accepted" | "rejected" | "pending" }
  const [friendshipStatus, setFriendshipStatus] = useState<Record<number, "accepted" | "rejected" | "pending">>({});
  const [gameInviteStatus, setGameInviteStatus] = useState<Record<number, "accepted" | "rejected">>({});
  const friendshipKey = userId ? `dm_friendship_${userId}` : null;

  // Companion (Yoldaş) state
  const [showCompanionPicker, setShowCompanionPicker] = useState(false);
  const [showGamePanel,       setShowGamePanel]       = useState(false);
  const initialXoxGameId = Number(new URLSearchParams(window.location.search).get("xoxGameId")) || null;
  const gamePanelMe = useMemo(
    () => me ? { id: me.id, displayName: me.displayName, avatarUrl: me.avatarUrl ?? null } : null,
    [me?.id, me?.displayName, me?.avatarUrl],
  );
  const gamePanelOther = useMemo(
    () => otherUser ? { id: otherUser.id, displayName: otherUser.displayName, avatarUrl: otherUser.avatarUrl ?? null } : null,
    [otherUser?.id, otherUser?.displayName, otherUser?.avatarUrl],
  );
  const closeGamePanel = useCallback(() => setShowGamePanel(false), []);
  useEffect(() => {
    if (initialXoxGameId) setShowGamePanel(true);
  }, [initialXoxGameId]);
  const [companion, setCompanion] = useState<string | null>(null); // slug e.g. "bear"
  const companionKey = userId ? `dm_companion_${userId}` : null;
  const [companionName, setCompanionName] = useState("Yoldaşım");
  const companionNameKey = userId ? `dm_companion_name_${userId}` : null;
  // toggled each time user sends a message → CompanionMascot triggers happy anim
  const [msgSentToggle, setMsgSentToggle] = useState(false);
  // API-fetched companion list
  interface CompanionData { id: number; slug: string; name: string; description: string | null; imageUrl: string; holdSceneUrl?: string | null; published: boolean; }
  const [companions, setCompanions] = useState<CompanionData[]>([]);
  // resolved imgUrl for active companion
  const companionImgUrl = companions.find(c => c.slug === companion)?.imageUrl ?? null;
  const companionSceneUrl = companions.find(c => c.slug === companion)?.holdSceneUrl ?? null;
  const [companionSceneOpen, setCompanionSceneOpen] = useState(false);

  const parseFriendshipResponse = (content: string | null) => {
    if (!content?.startsWith("__LOOP_FRIENDSHIP_RESPONSE__:")) return null;
    const [, requestId, status] = content.split(":");
    if (!requestId || (status !== "accepted" && status !== "rejected")) return null;
    return { requestId: Number(requestId), status } as const;
  };

  const parseGameInvite = (content: string | null) => {
    const match = content?.match(/^__LOOP_GAME_INVITE__:xox:(\d+)$/);
    return match ? Number(match[1]) : null;
  };

  const respondGameInvite = async (messageId: number, inviteId: number, response: "accepted" | "rejected") => {
    const result = await fetch(`/api/games/xox/invites/${inviteId}/respond`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ response }),
    });
    const data = await result.json();
    if (!result.ok) return;
    setGameInviteStatus(current => ({ ...current, [messageId]: response }));
    if (response === "accepted" && data.gameId && otherUser) {
      setLocation(`/dm/${otherUser.id}?xoxGameId=${data.gameId}`);
    }
  };

  // ── Info paneli & Tema & Kayıtlı Anlar ──────────────────────────────────
  const [showInfoPanel, setShowInfoPanel] = useState(false);
  const [infoSection, setInfoSection] = useState<"genel"|"tema"|"anlar"|"medya">("genel");
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Spam");
  const [reportSending, setReportSending] = useState(false);
  const [dmTheme, setDmTheme] = useState<DmTheme>({ bubble: "violet", bgStyle: "none" });
  const [savedMsgsCache, setSavedMsgsCache] = useState<DmMessage[]>([]);
  const [savedMsgIds, setSavedMsgIds] = useState<Set<number>>(new Set());
  const [msgCtxMenu, setMsgCtxMenu] = useState<{ msg: DmMessage; x: number; y: number } | null>(null);
  const [groupMsgCtxMenu, setGroupMsgCtxMenu] = useState<{ msg: DmGroupMessage; x: number; y: number } | null>(null);
  const [forwardDialogOpen, setForwardDialogOpen] = useState(false);
  const [forwardMessage, setForwardMessage] = useState<{ content: string; mediaUrl?: string | null } | null>(null);
  const [forwardSearch, setForwardSearch] = useState("");
  const [forwardSendingId, setForwardSendingId] = useState<number | null>(null);
  const [translateDialogOpen, setTranslateDialogOpen] = useState(false);
  const [translateText, setTranslateText] = useState("");
  const [translateTarget, setTranslateTarget] = useState("tr");
  const [pinnedMessageIds, setPinnedMessageIds] = useState<Set<number>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem("dm_pinned_messages") || "[]")); } catch { return new Set(); }
  });
  const [groupPinnedMessageIds, setGroupPinnedMessageIds] = useState<Set<number>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem("dm_group_pinned_messages") || "[]")); } catch { return new Set(); }
  });
  const msgLongPressRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [animatedLikeId, setAnimatedLikeId] = useState<number | null>(null);

  // ── Group DM state ─────────────────────────────────────────────────────────
  const [groups, setGroups] = useState<DmGroup[]>([]);
  const [groupMessages, setGroupMessages] = useState<DmGroupMessage[]>([]);
  const [groupContent, setGroupContent] = useState("");
  const [groupSending, setGroupSending] = useState(false);
  const groupScrollRef = useRef<HTMLDivElement>(null);

  const toggleDmLike = async (messageId: number) => {
    if (!doubleTapEnabled || !userId) return;
    const response = await fetch(`/api/dm/messages/${messageId}/like`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emoji: doubleTapEmoji }),
    });
    if (!response.ok) return;
    const result = await response.json() as { liked: boolean; likeCount: number; reactionEmoji: string | null };
    setMessages(current => current.map(message => message.id === messageId ? { ...message, isLiked: result.liked, likedEmoji: result.liked ? doubleTapEmoji : null, likeCount: result.likeCount, reactionEmoji: result.reactionEmoji } : message));
    if (result.liked) setAnimatedLikeId(messageId);
  };

  const toggleGroupLike = async (messageId: number) => {
    if (!doubleTapEnabled || !groupId) return;
    const response = await fetch(`/api/dm/groups/${groupId}/messages/${messageId}/like`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emoji: doubleTapEmoji }),
    });
    if (!response.ok) return;
    const result = await response.json() as { liked: boolean; likeCount: number; reactionEmoji: string | null };
    setGroupMessages(current => current.map(message => message.id === messageId ? { ...message, isLiked: result.liked, likedEmoji: result.liked ? doubleTapEmoji : null, likeCount: result.likeCount, reactionEmoji: result.reactionEmoji } : message));
    if (result.liked) setAnimatedLikeId(messageId);
  };

  // Group media state
  const [groupShowPlusMenu, setGroupShowPlusMenu] = useState(false);
  const [groupGifOpen, setGroupGifOpen] = useState(false);
  const groupFileInputRef = useRef<HTMLInputElement>(null);

  // Group creation dialog
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupMemberIds, setNewGroupMemberIds] = useState<Set<number>>(new Set());
  const [newGroupSelectedUsers, setNewGroupSelectedUsers] = useState<any[]>([]);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [groupMemberSearch, setGroupMemberSearch] = useState("");
  const [groupSearchResults, setGroupSearchResults] = useState<any[]>([]);
  const [groupSearchLoading, setGroupSearchLoading] = useState(false);

  const openGroupPanel = () => {
    setNewGroupName("");
    setNewGroupMemberIds(new Set());
    setNewGroupSelectedUsers([]);
    setGroupMemberSearch("");
    setGroupSearchResults([]);
    setNewGroupOpen(true);
  };

  const closeGroupPanel = () => {
    setNewGroupOpen(false);
    setNewGroupName("");
    setNewGroupMemberIds(new Set());
    setNewGroupSelectedUsers([]);
    setGroupMemberSearch("");
    setGroupSearchResults([]);
  };

  const toggleGroupMember = (user: any) => {
    const id = user.id;
    setNewGroupMemberIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        setNewGroupSelectedUsers(u => u.filter(x => x.id !== id));
      } else {
        next.add(id);
        setNewGroupSelectedUsers(u => [...u, user]);
      }
      return next;
    });
  };

  const searchGroupMembers = async (q: string) => {
    setGroupMemberSearch(q);
    if (!q.trim()) { setGroupSearchResults([]); return; }
    setGroupSearchLoading(true);
    try {
      const r = await fetch(`/api/users?q=${encodeURIComponent(q)}`);
      const data = await r.json();
      setGroupSearchResults(Array.isArray(data) ? data : []);
    } catch { setGroupSearchResults([]); }
    finally { setGroupSearchLoading(false); }
  };

  // Arama işlemleri global context'ten
  const call = useCall();

  const [activeTab, setActiveTab] = useState<FilterTab>("tumu");
  const [searchQuery, setSearchQuery] = useState("");
  const [userSearchResults, setUserSearchResults] = useState<DmUser[]>([]);
  const [userSearchLoading, setUserSearchLoading] = useState(false);
  const [userSearchError, setUserSearchError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef(true);
  const lastDmMessageIdRef = useRef<number | null>(null);
  const [animatedDmMessageId, setAnimatedDmMessageId] = useState<number | null>(null);
  const isAtGroupBottomRef = useRef(true);
  const lastGroupMessageIdRef = useRef<number | null>(null);
  const [animatedGroupMessageId, setAnimatedGroupMessageId] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 2 || activeTab === "arsivlenen") {
      setUserSearchResults([]);
      setUserSearchLoading(false);
      setUserSearchError("");
      return;
    }
    let cancelled = false;
    const timeout = window.setTimeout(async () => {
      setUserSearchLoading(true);
      setUserSearchError("");
      try {
        const response = await fetch(`/api/users?q=${encodeURIComponent(query)}`, {
          credentials: "include",
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Kullanıcılar aranamadı");
        const users = await response.json() as DmUser[];
        const existingIds = new Set(conversations.map(conversation => conversation.user?.id));
        if (!cancelled) {
          setUserSearchResults(
            (Array.isArray(users) ? users : []).filter(candidate =>
              candidate.id !== me?.id && !existingIds.has(candidate.id),
            ),
          );
        }
      } catch (error) {
        if (!cancelled) {
          setUserSearchResults([]);
          setUserSearchError(error instanceof Error ? error.message : "Kullanıcılar aranamadı");
        }
      } finally {
        if (!cancelled) setUserSearchLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [searchQuery, activeTab, conversations, me?.id]);

  // ── Grup ayarları paneli ──
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [editingGroupName, setEditingGroupName] = useState(false);
  const [groupNameDraft, setGroupNameDraft] = useState("");
  const [groupInfoMemberSearch, setGroupInfoMemberSearch] = useState("");
  const [groupInfoMemberResults, setGroupInfoMemberResults] = useState<any[]>([]);
  const [groupInfoMemberSearchLoading, setGroupInfoMemberSearchLoading] = useState(false);
  const groupPhotoInputRef = useRef<HTMLInputElement>(null);


  // ── Konuşma kart özellikleri (localStorage) ──
  const [pinnedIds, setPinnedIds] = useState<Set<number>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem("dm_pinned") || "[]")); } catch { return new Set(); }
  });
  const [favMap, setFavMap] = useState<Map<number, FavEntry>>(() => {
    try { return new Map(JSON.parse(localStorage.getItem("dm_favs2") || "[]")); } catch { return new Map(); }
  });
  const [favEmojiDialogId, setFavEmojiDialogId] = useState<number | null>(null);
  const [mutedMap, setMutedMap] = useState<Map<number, number>>(() => {
    try { return new Map(JSON.parse(localStorage.getItem("dm_muted") || "[]")); } catch { return new Map(); }
  });
  const [hiddenIds, setHiddenIds] = useState<Set<number>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem("dm_hidden") || "[]")); } catch { return new Set(); }
  });
  const [menuId, setMenuId]           = useState<number | null>(null);
  const [menuPos, setMenuPos]         = useState<{ top: number; right: number } | null>(null);
  const [muteDialogId, setMuteDialogId] = useState<number | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Loop Anlık Fotoğraf (Polaroid) — gerçek API ──────────────────────
  interface LoopPhoto {
    id: number;
    mediaUrl: string;
    mediaType?: "video" | "image";
    createdAt: string;
    viewed: boolean;
    archived?: boolean;
    sender: { id: number; displayName: string; avatarUrl: string | null; username: string } | null;
  }
  interface LoopPhotoDetail {
    id: number;
    mediaUrl: string;
    reactions: { emoji: string; user: { id: number; displayName: string; avatarUrl: string | null } | null }[];
    replies: { content: string; user: { id: number; displayName: string; avatarUrl: string | null } | null; createdAt: string }[];
  }

  const [loopPhotos,     setLoopPhotos]     = useState<LoopPhoto[]>([]);
  const [loopViewerOpen, setLoopViewerOpen] = useState(false);
  const [loopViewIdx,    setLoopViewIdx]    = useState(0);
  const [loopViewDetail, setLoopViewDetail] = useState<LoopPhotoDetail | null>(null);
  const [loopViewReply,  setLoopViewReply]  = useState("");
  const [loopShareOpen,  setLoopShareOpen]  = useState(false);
  const [loopSharePreview, setLoopSharePreview] = useState<string | null>(null);
  const [loopShareFile,  setLoopShareFile]  = useState<File | null>(null);
  const [loopSharing,    setLoopSharing]    = useState(false);
  const [storyMentionPreview, setStoryMentionPreview] = useState<{ url: string; type: string } | null>(null);
  const loopCamRef = useRef<HTMLInputElement>(null);

  const unviewedPhotos = loopPhotos.filter(p => !p.viewed);

  const fetchLoopPhotos = async () => {
    try {
      const res = await fetch("/api/dm/instant-shares", { cache: "no-store", credentials: "include" });
      if (res.ok) {
        const photos = await res.json() as LoopPhoto[];
        setLoopPhotos(photos.filter(photo => photo.mediaType === "image"));
      }
    } catch { /* silent */ }
  };

  const openLoopViewer = () => {
    if (unviewedPhotos.length === 0) return;
    setLoopViewIdx(0);
    setLoopViewDetail(null);
    setLoopViewReply("");
    setLoopViewerOpen(true);
    loadPhotoDetail(unviewedPhotos[0]!.id);
  };

  const loadPhotoDetail = async (photoId: number) => {
    try {
      const res = await fetch(`/api/dm/instant-shares/${photoId}`, { cache: "no-store", credentials: "include" });
      if (res.ok) setLoopViewDetail(await res.json());
    } catch { /* silent */ }
  };

  const markAndAdvance = async () => {
    const photo = unviewedPhotos[loopViewIdx];
    if (photo) {
      // Sunucuda görüldü olarak işaretle
      await fetch(`/api/dm/instant-shares/${photo.id}/view`, { method: "POST", credentials: "include" }).catch(() => {});
      setLoopPhotos(prev => prev.map(p => p.id === photo.id ? { ...p, viewed: true } : p));
    }
    if (loopViewIdx < unviewedPhotos.length - 1) {
      const nextIdx = loopViewIdx + 1;
      setLoopViewIdx(nextIdx);
      setLoopViewDetail(null);
      setLoopViewReply("");
      loadPhotoDetail(unviewedPhotos[nextIdx]!.id);
    } else {
      setLoopViewerOpen(false);
      setLoopViewDetail(null);
    }
  };

  const sendLoopReact = async (emoji: string) => {
    const photo = unviewedPhotos[loopViewIdx];
    if (!photo) return;
    await fetch(`/api/dm/instant-shares/${photo.id}/react`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ emoji }),
    }).catch(() => {});
    loadPhotoDetail(photo.id);
  };

  const sendLoopReply = async () => {
    const photo = unviewedPhotos[loopViewIdx];
    if (!photo || !loopViewReply.trim()) return;
    await fetch(`/api/dm/instant-shares/${photo.id}/reply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ content: loopViewReply.trim() }),
    }).catch(() => {});
    setLoopViewReply("");
    loadPhotoDetail(photo.id);
    toast({ title: "Yanıt gönderildi ✨" });
  };

  const toggleInstantShareArchive = async (photo: LoopPhoto) => {
    const archived = !photo.archived;
    try {
      const response = await fetch(`/api/dm/instant-shares/${photo.id}/archive`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Arşiv güncellenemedi");
      setLoopPhotos(current => current.map(item => item.id === photo.id ? { ...item, archived } : item));
      toast({ title: archived ? "DM anlık paylaşımı arşive eklendi" : "Arşivden çıkarıldı" });
    } catch (error) {
      toast({ title: "Hata", description: error instanceof Error ? error.message : "Arşiv güncellenemedi", variant: "destructive" });
    }
  };

  const handleLoopShareFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoopShareFile(file);
    setLoopSharePreview(URL.createObjectURL(file));
  };

  const submitLoopShare = async () => {
    if (!loopShareFile) return;
    setLoopSharing(true);
    try {
      const fd = new FormData();
      fd.append("file", loopShareFile);
      const res = await fetch("/api/dm/instant-shares", {
        method: "POST",
        body: fd,
        credentials: "include",
      });
      if (res.ok) {
        toast({ title: "Anlık fotoğraf paylaşıldı! 📸", description: "Arkadaşların tek seferlik görebilir." });
        await fetchLoopPhotos();
        setLoopShareOpen(false);
        setLoopSharePreview(null);
        setLoopShareFile(null);
      } else {
        const result = await res.json().catch(() => null) as { error?: string } | null;
        toast({ title: "Hata", description: result?.error || "Fotoğraf gönderilemedi.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Hata", description: "Fotoğraf gönderilemedi. Bağlantını kontrol edip tekrar dene.", variant: "destructive" });
    } finally {
      setLoopSharing(false);
    }
  };

  // ── Düşünce Beğeni sistemi ──────────────────────────────────────────
  interface ThoughtLiker { id: number; displayName: string; avatarUrl: string | null }
  // Kendi thought'ımı beğenenler
  const [myThoughtLikers, setMyThoughtLikers] = useState<ThoughtLiker[]>([]);
  // Arkadaşların thought'larını beğenenler { userId -> likers[] }
  const [friendThoughtLikers, setFriendThoughtLikers] = useState<Map<number, ThoughtLiker[]>>(new Map());
  // Hangi arkadaşın thought'ını beğendim { userId -> boolean }
  const [myLikes, setMyLikes] = useState<Set<number>>(new Set());
  // Thought yanıt sheet
  const [thoughtSheet, setThoughtSheet] = useState<{ userId: number; displayName: string; thought: string; avatarUrl: string | null } | null>(null);
  const [thoughtReply,  setThoughtReply]  = useState("");

  const fetchMyThoughtLikers = async () => {
    if (!me?.id) return;
    try {
      const res = await fetch(`/api/thoughts/${me.id}/likes`, { cache: "no-store", credentials: "include" });
      if (res.ok) setMyThoughtLikers(await res.json());
    } catch { /* silent */ }
  };

  const fetchFriendThoughtLikers = async (friendId: number) => {
    try {
      const res = await fetch(`/api/thoughts/${friendId}/likes`, { cache: "no-store", credentials: "include" });
      if (res.ok) {
        const likers: ThoughtLiker[] = await res.json();
        setFriendThoughtLikers(prev => new Map(prev).set(friendId, likers));
        // Benim beğeni durumumu güncelle
        if (me?.id && likers.some(l => l.id === me.id)) {
          setMyLikes(prev => new Set([...prev, friendId]));
        }
      }
    } catch { /* silent */ }
  };

  const toggleThoughtLike = async (friendId: number) => {
    const res = await fetch(`/api/thoughts/${friendId}/like`, { method: "POST", credentials: "include" }).catch(() => null);
    if (!res?.ok) return;
    const data = await res.json() as { liked: boolean };
    setMyLikes(prev => {
      const next = new Set(prev);
      data.liked ? next.add(friendId) : next.delete(friendId);
      return next;
    });
    fetchFriendThoughtLikers(friendId);
  };

  const sendThoughtReply = async () => {
    if (!thoughtSheet || !thoughtReply.trim()) return;
    // Düşünce yanıtı = DM olarak gönder
    await fetch(`/api/dm/${thoughtSheet.userId}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: `💭 "${thoughtSheet.thought}"\n\n${thoughtReply.trim()}` }),
    }).catch(() => {});
    setThoughtReply("");
    setThoughtSheet(null);
    toast({ title: "Yanıt gönderildi 💬" });
  };

  const startLongPress = (id: number) => {
    longPressTimer.current = setTimeout(() => {
      setIsSelecting(true);
      setSelectedIds(new Set([id]));
    }, 500);
  };
  const cancelLongPress = () => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
  };
  const toggleSelect = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const togglePin = (id: number) => {
    setPinnedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      localStorage.setItem("dm_pinned", JSON.stringify([...next]));
      return next;
    });
    setMenuId(null);
    setMenuPos(null);
  };
  const removeFav = (id: number) => {
    setFavMap(prev => {
      const next = new Map(prev);
      next.delete(id);
      localStorage.setItem("dm_favs2", JSON.stringify([...next]));
      return next;
    });
    setMenuId(null);
    setMenuPos(null);
  };
  const addFav = (id: number, entry: FavEntry) => {
    setFavMap(prev => {
      const next = new Map(prev);
      next.set(id, entry);
      localStorage.setItem("dm_favs2", JSON.stringify([...next]));
      return next;
    });
    setFavEmojiDialogId(null);
    setMenuId(null);
    setMenuPos(null);
  };
  const muteFor = (id: number, hours: number) => {
    setMutedMap(prev => {
      const next = new Map(prev);
      next.set(id, Date.now() + hours * 3600_000);
      localStorage.setItem("dm_muted", JSON.stringify([...next]));
      return next;
    });
    setMuteDialogId(null);
    setMenuId(null);
    setMenuPos(null);
  };
  const hideConvs = (ids: Set<number>) => {
    setHiddenIds(prev => {
      const next = new Set([...prev, ...ids]);
      localStorage.setItem("dm_hidden", JSON.stringify([...next]));
      return next;
    });
    setSelectedIds(new Set());
    setIsSelecting(false);
    setMenuId(null);
    setMenuPos(null);
  };

  const THOUGHT_TTL_MS = 24 * 60 * 60 * 1000;
  const THOUGHT_PROMPTS = [
    "Bugün ne düşünüyorsun? 🌙",
    "Nasıl hissediyorsun? 💫",
    "Aklında ne var? ✨",
    "Düşüncelerini Loop diye paylaş :)",
    "Bugün bir şey keşfettin mi? 🔍",
    "Şu an ne dinliyorsun? 🎵",
    "Bugün iyi bir şey oldu mu? 🌸",
    "Neler oluyor hayatında? 💜",
    "Bugün kendini nasıl tanımlarsın? 🌈",
    "Loop'a ne söylemek istersin? 🤍",
  ];
  const [thoughtPlaceholder] = useState(
    () => THOUGHT_PROMPTS[Math.floor(Math.random() * THOUGHT_PROMPTS.length)]
  );

  const isThoughtExpired = (updatedAt?: string | Date | null) => {
    if (!updatedAt) return false;
    const timestamp = updatedAt instanceof Date ? updatedAt.getTime() : new Date(updatedAt).getTime();
    if (!Number.isFinite(timestamp)) return false;
    return Date.now() - timestamp >= THOUGHT_TTL_MS;
  };

  // Düşünce balonu state — localStorage + server sync
  const [thought, setThought] = useState<string>(() => {
    const savedText = localStorage.getItem("loop_thought") ?? "";
    const savedAt = Number(localStorage.getItem("loop_thought_updated_at") || 0);
    if (savedText && savedAt && Date.now() - savedAt >= THOUGHT_TTL_MS) {
      localStorage.removeItem("loop_thought");
      localStorage.removeItem("loop_thought_updated_at");
      return "";
    }
    return savedText;
  });
  const [thoughtOpen, setThoughtOpen] = useState(false);
  const [thoughtDraft, setThoughtDraft] = useState("");
  const thoughtInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const open = Boolean(thoughtOpen || thoughtSheet);
    document.body.classList.toggle("mobile-sheet-open", open);
    return () => document.body.classList.remove("mobile-sheet-open");
  }, [thoughtOpen, thoughtSheet]);

  // Server'dan gelen thought ile senkronize et (localStorage yoksa)
  useEffect(() => {
    const serverThought = (me as { thought?: string | null } | null)?.thought;
    const serverThoughtUpdatedAt = (me as DmUser | null | undefined)?.thoughtUpdatedAt;

    if (serverThought && !localStorage.getItem("loop_thought")) {
      setThought(serverThought);
      localStorage.setItem("loop_thought", serverThought);
      localStorage.setItem("loop_thought_updated_at", serverThoughtUpdatedAt ? String(new Date(serverThoughtUpdatedAt).getTime()) : String(Date.now()));
    }

    if (isThoughtExpired(serverThoughtUpdatedAt)) {
      setThought("");
      localStorage.removeItem("loop_thought");
      localStorage.removeItem("loop_thought_updated_at");
      void fetch("/api/users/me/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thought: null }),
      }).catch(() => {});
    }
  }, [me]);

  const openThought = () => {
    setThoughtDraft(thought);
    setThoughtOpen(true);
    setTimeout(() => thoughtInputRef.current?.focus(), 50);
  };
  const saveThought = async () => {
    const val = thoughtDraft.trim();
    const now = Date.now();
    setThought(val);
    localStorage.setItem("loop_thought", val);
    localStorage.setItem("loop_thought_updated_at", String(now));
    setThoughtOpen(false);
    // persist to server so friends can see it
    try {
      await fetch("/api/users/me/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thought: val || null }),
      });
    } catch { /* silent */ }
  };
  const clearThought = async () => {
    setThought("");
    localStorage.removeItem("loop_thought");
    localStorage.removeItem("loop_thought_updated_at");
    setThoughtOpen(false);
    try {
      await fetch("/api/users/me/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thought: null }),
      });
    } catch { /* silent */ }
  };

  const fetchConversations = async () => {
    const res = await fetch("/api/dm/conversations", { cache: "no-store", credentials: "include" });
    if (res.status === 403) {
      const data = await res.json().catch(() => null) as { error?: string; reason?: string; expiresAt?: string | null } | null;
      if (data?.error === "dm_banned") setDmBanWarning(formatDmBanWarning(data.reason, data.expiresAt));
      return;
    }
    if (res.ok) {
      const data = await res.json() as Conversation[];
      setConversations(data);
      const names = await Promise.all(data.map(async conversation => {
        const id = conversation.user?.id;
        if (!id) return null;
        const namesResponse = await fetch(`/api/dm/${id}/names`, { credentials: "include", cache: "no-store" });
        if (!namesResponse.ok) return null;
        return { id, names: await namesResponse.json() as { mine?: string; theirs?: string } };
      }));
      setConversationNames(current => Object.fromEntries([
        ...Object.entries(current),
        ...names.filter(Boolean).map(item => [item!.id, { mine: item!.names.mine ?? "", theirs: item!.names.theirs ?? "" }]),
      ]));
    }
  };

  const fetchIncomingMessageRequests = async () => {
    setMessageRequestsLoading(true);
    try {
      const response = await fetch("/api/dm/requests/inbox", {
        credentials: "include",
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Mesaj istekleri yüklenemedi");
      setIncomingMessageRequests(Array.isArray(result) ? result as IncomingMessageRequest[] : []);
      setMessageRequestError("");
    } catch (error) {
      setMessageRequestError(error instanceof Error ? error.message : "Mesaj istekleri yüklenemedi");
    } finally {
      setMessageRequestsLoading(false);
    }
  };

  const respondToIncomingMessageRequest = async (request: IncomingMessageRequest, action: "accepted" | "rejected") => {
    setRespondingRequestId(request.id);
    try {
      const response = await fetch(`/api/dm/requests/${request.id}/respond`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Mesaj isteği yanıtlanamadı");
      await Promise.all([fetchIncomingMessageRequests(), fetchConversations()]);
      toast({
        title: action === "accepted" ? "Mesaj isteği kabul edildi" : "Mesaj isteği reddedildi",
      });
      if (action === "accepted") setLocation(`/dm/${request.senderId}`);
    } catch (error) {
      toast({
        title: error instanceof Error ? error.message : "Mesaj isteği yanıtlanamadı",
        variant: "destructive",
      });
    } finally {
      setRespondingRequestId(null);
    }
  };

  useEffect(() => {
    if (userId || groupId) return;
    void fetchIncomingMessageRequests();
    const interval = window.setInterval(() => void fetchIncomingMessageRequests(), 10000);
    return () => window.clearInterval(interval);
  }, [userId, groupId]);

  const fetchMessages = async (uid: number) => {
    const res = await fetch(`/api/dm/${uid}`, { credentials: "include", cache: "no-store" });
    if (activeDmUserIdRef.current !== uid) return;
    if (res.status === 403) {
      const data = await res.json().catch(() => null) as { error?: string; reason?: string; expiresAt?: string | null } | null;
      if (activeDmUserIdRef.current !== uid) return;
      if (data?.error === "dm_banned") {
        setDmBanWarning(formatDmBanWarning(data.reason, data.expiresAt));
        setDmAccessMessage(null);
      } else {
        setDmBanWarning(null);
        setDmAccessMessage(data?.error || "Bu kişiyle mesajlaşamazsın.");
      }
      setMessages([]);
      return;
    }
    if (res.ok) {
      const data = await res.json() as DmMessage[];
      if (activeDmUserIdRef.current !== uid) return;
      dmMessageCursorRef.current = data.reduce((latestId, message) => Math.max(latestId, message.id), 0);
      setDmBanWarning(null);
      setDmAccessMessage(null);
      const data = await res.json();
      if (activeDmUserIdRef.current !== uid) return;
      setMessages(current => {
        const unchanged = current.length === data.length && current.every((message, index) =>
          JSON.stringify(message) === JSON.stringify(data[index]));
        return unchanged ? current : data;
      });
      const other = data.find((m: DmMessage) => m.senderId !== me?.id);
      if (other?.sender) setOtherUser(other.sender);
    }
  };

  const fetchNewMessages = async (uid: number) => {
    const afterId = dmMessageCursorRef.current;
    const res = await fetch(`/api/dm/${uid}?afterId=${afterId}`, { credentials: "include", cache: "no-store" });
    if (activeDmUserIdRef.current !== uid) return;
    if (res.status === 403) {
      await fetchMessages(uid);
      return;
    }
    if (!res.ok) throw new Error(`Failed to refresh direct messages: ${res.status}`);
    const data = await res.json() as DmMessage[];
    if (activeDmUserIdRef.current !== uid || data.length === 0) return;
    dmMessageCursorRef.current = data.reduce(
      (latestId, message) => Math.max(latestId, message.id),
      dmMessageCursorRef.current,
    );
    setMessages(current => {
      const knownIds = new Set(current.map(message => message.id));
      const newMessages = data.filter(message => !knownIds.has(message.id));
      return newMessages.length ? [...current, ...newMessages] : current;
    });
  };

  const fetchDmRequestStatus = async (uid: number) => {
    const response = await fetch(`/api/dm/${uid}/request-status`, { credentials: "include", cache: "no-store" });
    if (activeDmUserIdRef.current !== uid) return;
    if (!response.ok) return;
    const result = await response.json() as { pending?: boolean };
    if (activeDmUserIdRef.current === uid) setDmRequestPending(Boolean(result.pending));
  };

  const fetchDmStreak = async (uid: number) => {
    try {
      const response = await fetch(`/api/dm/${uid}/streak`, { credentials: "include", cache: "no-store" });
      const result = await response.json() as DmStreak & { error?: string };
      if (!response.ok) throw new Error(result.error || "Seri bilgisi alınamadı");
      if (activeDmUserIdRef.current === uid) {
        setDmStreak(result);
        setDmStreakError(null);
      }
    } catch (error) {
      if (activeDmUserIdRef.current === uid) {
        setDmStreakError(error instanceof Error ? error.message : "Seri bilgisi alınamadı");
      }
    }
  };

  const fetchOtherUser = async (uid: number) => {
    const res = await fetch(`/api/users/${uid}`, { credentials: "include" });
    if (activeDmUserIdRef.current !== uid) return;
    if (res.ok) {
      const data = await res.json();
      if (activeDmUserIdRef.current !== uid) return;
      setOtherUser(data);
    }
  };

  const fetchDmNames = async (uid: number) => {
    const res = await fetch(`/api/dm/${uid}/names`, { credentials: "include", cache: "no-store" });
    if (activeDmUserIdRef.current !== uid) return;
    if (res.status === 403) {
      const data = await res.json().catch(() => null) as { error?: string; reason?: string; expiresAt?: string | null } | null;
      if (activeDmUserIdRef.current !== uid) return;
      if (data?.error === "message_request_required") return;
      if (data?.error === "dm_banned") {
        setDmBanWarning(formatDmBanWarning(data.reason, data.expiresAt));
        setDmAccessMessage(null);
      } else {
        setDmBanWarning(null);
        setDmAccessMessage(data?.error || "Bu kişiyle mesajlaşamazsın.");
      }
      return;
    }
    if (res.ok) {
      const names = await res.json() as { mine?: string; theirs?: string };
      if (activeDmUserIdRef.current !== uid) return;
      setDmNames({ mine: names.mine ?? "", theirs: names.theirs ?? "" });
    }
  };

  const saveDmNames = async () => {
    if (!userId || savingNames) return;
    setSavingNames(true);
    try {
      const res = await fetch(`/api/dm/${userId}/names`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nameDraft),
      });
      if (!res.ok) throw new Error("save failed");
      const data = await res.json() as { mine: string; theirs: string; message?: DmMessage };
      setDmNames({ mine: data.mine, theirs: data.theirs });
      setConversationNames(current => ({ ...current, [Number(userId)]: { mine: data.mine, theirs: data.theirs } }));
      if (data.message) setMessages(current => [...current, data.message!]);
      setNameDialogOpen(false);
      toast({ title: "Adlandırma kaydedildi", duration: 1400 });
    } catch {
      toast({ title: "Adlandırma kaydedilemedi", variant: "destructive" });
    } finally {
      setSavingNames(false);
    }
  };

  const fetchGroups = async () => {
    try {
      const res = await fetch("/api/dm/groups", { cache: "no-store" });
      if (res.ok) setGroups(await res.json());
    } catch { /* silent */ }
  };

  const fetchGroupMessages = async (gid: number) => {
    try {
      const res = await fetch(`/api/dm/groups/${gid}/messages`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setGroupMessages(current => {
          const unchanged = current.length === data.length && current.every((message, index) =>
            JSON.stringify(message) === JSON.stringify(data[index]));
          return unchanged ? current : data;
        });
      }
    } catch { /* silent */ }
  };

  const sendGroupMessage = async () => {
    if (!groupContent.trim() || !groupId) return;
    setGroupSending(true);
    const finalContent = groupReplyTo
      ? `__LOOP_REPLY__:${groupReplyTo.displayName}:${groupReplyTo.content.slice(0, 100)}\n${groupContent}`
      : groupContent;
    setGroupReplyTo(null);
    try {
      const res = await fetch(`/api/dm/groups/${groupId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: finalContent }),
      });
      if (res.ok) {
        setGroupContent("");
        fetchGroupMessages(parseInt(groupId));
        fetchGroups();
      } else {
        toast({ title: "Mesaj gönderilemedi", variant: "destructive" });
      }
    } catch {
      toast({ title: "Mesaj gönderilemedi", variant: "destructive" });
    } finally {
      setGroupSending(false);
    }
  };

  const handleGroupFileUpload = async (file: File) => {
    if (!groupId) return;
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`/api/dm/groups/${groupId}/media`, { method: "POST", body: formData });
      if (res.ok) {
        fetchGroupMessages(parseInt(groupId));
        fetchGroups();
      } else {
        toast({ title: "Hata", description: "Dosya gönderilemedi.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Hata", description: "Dosya gönderilemedi.", variant: "destructive" });
    }
  };


  const handleGroupSendGif = async (url: string) => {
    if (!groupId) return;
    setGroupGifOpen(false);
    try {
      const res = await fetch(`/api/dm/groups/${groupId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: `__LOOP_GIF__:${url}` }),
      });
      if (res.ok) {
        fetchGroupMessages(parseInt(groupId));
        fetchGroups();
      }
    } catch { /* sessiz */ }
  };

  const handleCreateGroup = async () => {
    if (!newGroupName.trim() || newGroupMemberIds.size === 0) return;
    setCreatingGroup(true);
    try {
      const memberIds = [...newGroupMemberIds];
      const res = await fetch("/api/dm/groups", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newGroupName.trim(), memberIds }),
      });
      const data = await res.json();
      if (res.ok) {
        closeGroupPanel();
        await fetchGroups();
        setLocation(`/dm/group/${data.id}`);
        toast({ title: "Grup oluşturuldu! 🎉" });
      } else {
        toast({ title: "Hata", description: data?.error || "Grup oluşturulamadı.", variant: "destructive" });
      }
    } catch (e: any) {
      toast({ title: "Bağlantı hatası", description: e?.message, variant: "destructive" });
    } finally {
      setCreatingGroup(false);
    }
  };

  useEffect(() => {
    if (!userId && !groupId) fetchConversations();
    fetchLoopPhotos();
    fetchGroups();
    if (me?.id) fetchMyThoughtLikers();
    const interval = setInterval(() => {
      if (!userId && !groupId) fetchConversations();
      fetchLoopPhotos();
      fetchGroups();
      if (me?.id) fetchMyThoughtLikers();
    }, 10000);
    return () => clearInterval(interval);
  }, [me?.id, userId, groupId]);

  // Konuşmalar gelince thought likerlarını da çek
  useEffect(() => {
    conversations.forEach(c => {
      if (c.user?.id && c.user.thought) {
        fetchFriendThoughtLikers(c.user.id);
      }
    });
  }, [conversations.map(c => c.user?.id).join(","), me?.id]);

  useEffect(() => {
    if (userId) {
      const uid = parseInt(userId);
      setMessages([]);
      setOtherUser(null);
      setDmNames({ mine: "", theirs: "" });
      let requestInFlight = false;
      let lastRefreshAt = 0;
      const refreshMessages = () => {
        if (requestInFlight) return;
        requestInFlight = true;
        void fetchMessages(uid)
          .catch(error => console.error("Failed to refresh direct messages", error))
          .finally(() => {
            requestInFlight = false;
            lastRefreshAt = Date.now();
          });
      };
      const eventSource = new EventSource("/api/dm/events", { withCredentials: true });
      eventSource.onopen = refreshMessages;
      eventSource.onmessage = event => {
        try {
          const payload = JSON.parse(event.data) as { type?: string; message?: DmMessage };
          const message = payload.message;
          if (activeDmUserIdRef.current !== uid || payload.type !== "message" || !message || (message.senderId !== uid && message.receiverId !== uid)) return;
          setMessages(current => current.some(item => item.id === message.id) ? current : [...current, message]);
        } catch (error) {
          console.error("Failed to process direct message event", error);
        }
      };
      eventSource.onerror = () => {
        if (eventSource.readyState !== EventSource.OPEN) refreshMessages();
      };
      lastDmMessageIdRef.current = null;
      isAtBottomRef.current = true;
      setAnimatedDmMessageId(null);
      setDmStreak(null);
      setDmStreakError(null);
      setDmStreakOpen(false);
      setDmBanWarning(null);
      setDmAccessMessage(null);
      setDmRequestPending(false);
      refreshMessages();
      void fetchOtherUser(uid).catch(error => console.error("Failed to load direct-message user", error));
      void fetchDmRequestStatus(uid);
      fetchDmNames(uid);
      void fetchDmStreak(uid);
      const interval = window.setInterval(() => {
        if (eventSource.readyState !== EventSource.OPEN || Date.now() - lastRefreshAt >= 15000) {
          refreshMessages();
        }
      }, 5000);
      const requestStatusInterval = setInterval(() => void fetchDmRequestStatus(uid), 5000);
      const streakInterval = setInterval(() => void fetchDmStreak(uid), 30000);
      return () => {
        clearInterval(interval);
        clearInterval(requestStatusInterval);
        clearInterval(streakInterval);
        eventSource.close();
      };
    }
    return undefined;
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    const uid = Number(userId);
    const conversation = conversations.find(item => item.user?.id === uid);
    if (conversation?.user && conversation.user.id !== me?.id) {
      setOtherUser(conversation.user);
    }
  }, [conversations, me?.id, userId]);

  // Kullanıcı değişince tema & kayıtlı anları yükle
  useEffect(() => {
    if (!userId) return;
    try {
      const t = JSON.parse(localStorage.getItem(`dm_theme_${userId}`) || "null");
      setDmTheme(t ?? { bubble: "violet", bgStyle: "none" });
    } catch { setDmTheme({ bubble: "violet", bgStyle: "none" }); }
    try {
      const saved: DmMessage[] = JSON.parse(localStorage.getItem(`dm_saved_msgs_${userId}`) || "[]");
      setSavedMsgsCache(saved);
      setSavedMsgIds(new Set(saved.map(m => m.id)));
    } catch { setSavedMsgsCache([]); setSavedMsgIds(new Set()); }
    setShowInfoPanel(false);
    setMsgCtxMenu(null);
    setNameDialogOpen(false);
  }, [userId]);

  useEffect(() => {
    if (groupId) {
      const gid = parseInt(groupId);
      let requestInFlight = false;
      const refreshGroupMessages = () => {
        if (requestInFlight) return;
        requestInFlight = true;
        void fetchGroupMessages(gid)
          .catch(error => console.error("Failed to refresh group messages", error))
          .finally(() => { requestInFlight = false; });
      };
      lastGroupMessageIdRef.current = null;
      isAtGroupBottomRef.current = true;
      setAnimatedGroupMessageId(null);
      setGroupMessages([]);
      refreshGroupMessages();
      const interval = window.setInterval(refreshGroupMessages, 1000);
      return () => clearInterval(interval);
    }
    return undefined;
  }, [groupId]);

  // Keep the initial load instant; slide in only newly appended messages.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const latestMessage = messages[messages.length - 1];
    if (!latestMessage) {
      lastDmMessageIdRef.current = null;
      return;
    }

    if (lastDmMessageIdRef.current === null) {
      lastDmMessageIdRef.current = latestMessage.id;
      el.scrollTo({ top: el.scrollHeight, behavior: "auto" });
      return;
    }

    if (lastDmMessageIdRef.current === latestMessage.id) return;
    lastDmMessageIdRef.current = latestMessage.id;
    setAnimatedDmMessageId(latestMessage.id);
    if (isAtBottomRef.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages]);

  // Group messages use the same near-bottom behavior as direct messages.
  useEffect(() => {
    const el = groupScrollRef.current;
    if (!el) return;
    const latestMessage = groupMessages[groupMessages.length - 1];
    if (!latestMessage) {
      lastGroupMessageIdRef.current = null;
      return;
    }

    if (lastGroupMessageIdRef.current === null) {
      lastGroupMessageIdRef.current = latestMessage.id;
      el.scrollTo({ top: el.scrollHeight, behavior: "auto" });
      return;
    }

    if (lastGroupMessageIdRef.current === latestMessage.id) return;
    lastGroupMessageIdRef.current = latestMessage.id;
    setAnimatedGroupMessageId(latestMessage.id);
    if (isAtGroupBottomRef.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [groupMessages]);

  // Fetch companions list from API
  useEffect(() => {
    fetch("/api/companions")
      .then(r => r.ok ? r.json() : [])
      .then(data => setCompanions(Array.isArray(data) ? data : []))
      .catch(() => setCompanions([]));
  }, []);

  // Friendship + companion localStorage sync
  useEffect(() => {
    if (!friendshipKey) return;
    try {
      const saved = JSON.parse(localStorage.getItem(friendshipKey) ?? "{}");
      setFriendshipStatus(saved);
    } catch { setFriendshipStatus({}); }
    if (companionKey) {
      const c = localStorage.getItem(companionKey);
      setCompanion(c ?? null);
    }
    if (companionNameKey) {
      const n = localStorage.getItem(companionNameKey);
      if (n) setCompanionName(n);
    }
  }, [friendshipKey, companionKey, companionNameKey]);

  // Friendship and companion choices are shared through the existing DM stream.
  useEffect(() => {
    if (!messages.length || !me) return;

    const nextStatuses: Record<number, "accepted" | "rejected" | "pending"> = {};
    let newlyAcceptedFriendship = false;
    for (const msg of messages) {
      if (msg.content === "__LOOP_FRIENDSHIP__") {
        // The recipient must keep this unset so the accept/reject buttons remain visible.
        if (msg.senderId === me.id) nextStatuses[msg.id] = "pending";
      }
      const response = parseFriendshipResponse(msg.content);
      if (response) {
        nextStatuses[response.requestId] = response.status;
        if (response.status === "accepted") {
          const acceptedKey = `${userId}:${response.requestId}`;
          if (!fetchedAcceptedFriendshipsRef.current.has(acceptedKey)) {
            fetchedAcceptedFriendshipsRef.current.add(acceptedKey);
            newlyAcceptedFriendship = true;
          }
        }
      }
    }

    const latestCompanion = messages
      .filter(msg => msg.content?.startsWith("__LOOP_COMPANION__:"))
      .sort((a, b) => new Date(String(b.createdAt ?? 0)).getTime() - new Date(String(a.createdAt ?? 0)).getTime())[0];
    if (latestCompanion?.content) {
      const [, slug, ...nameParts] = latestCompanion.content.split(":");
      if (slug) {
        setCompanion(slug);
        if (nameParts.join(":").trim()) setCompanionName(nameParts.join(":"));
      }
    }

    setFriendshipStatus(prev => {
      const requestIds = new Set(messages.filter(msg => msg.content === "__LOOP_FRIENDSHIP__").map(msg => msg.id));
      const merged = Object.fromEntries(
        Object.entries({ ...prev, ...nextStatuses }).filter(([id]) => !requestIds.has(Number(id)) || nextStatuses[Number(id)]),
      ) as Record<number, "accepted" | "rejected" | "pending">;
      if (friendshipKey) localStorage.setItem(friendshipKey, JSON.stringify(merged));
      return merged;
    });
    if (newlyAcceptedFriendship && userId) void fetchDmStreak(Number(userId));
  }, [messages, me, friendshipKey, userId]);

  const respondFriendship = async (msgId: number, response: "accepted" | "rejected") => {
    if (!userId) return;
    try {
      const savedResponse = await fetch(`/api/dm/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ content: `__LOOP_FRIENDSHIP_RESPONSE__:${msgId}:${response}` }),
      });
      if (!savedResponse.ok) throw new Error("Yoldaşlık yanıtı kaydedilemedi");
      setFriendshipStatus(prev => {
        const next = { ...prev, [msgId]: response };
        if (friendshipKey) localStorage.setItem(friendshipKey, JSON.stringify(next));
        return next;
      });
      if (response === "accepted") {
        fetchedAcceptedFriendshipsRef.current.add(`${userId}:${msgId}`);
        void fetchDmStreak(Number(userId));
        setTimeout(() => setShowCompanionPicker(true), 400);
      }
    } catch (error) {
      toast({
        title: "Yoldaşlık yanıtı gönderilemedi",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    }
  };

  const selectCompanion = (id: string) => {
    setCompanion(id);
    if (companionKey) localStorage.setItem(companionKey, id);
    if (userId) {
      void fetch(`/api/dm/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ content: `__LOOP_COMPANION__:${id}:${companionName}` }),
      });
    }
    setShowCompanionPicker(false);
    toast({ title: "🐾 Yoldaşın seçildi!", description: "Sohbet alanında seninle birlikte!", duration: 2500 });
  };

  const saveCompanionName = (n: string) => {
    setCompanionName(n);
    if (companionNameKey) localStorage.setItem(companionNameKey, n);
    if (userId && companion) {
      void fetch(`/api/dm/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ content: `__LOOP_COMPANION__:${companion}:${n}` }),
      });
    }
  };

  const handleSendFriendshipRequest = async () => {
    setShowPlusMenu(false);
    if (!userId || !me) return;
    const newMsgId = Date.now(); // temporary optimistic id
    try {
      const res = await fetch(`/api/dm/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "__LOOP_FRIENDSHIP__" }),
        credentials: "include",
      });
      if (res.ok) {
        const sent = await res.json();
        setFriendshipStatus(prev => {
          const next = { ...prev, [sent.id]: "pending" as const };
          if (friendshipKey) localStorage.setItem(friendshipKey, JSON.stringify(next));
          return next;
        });
      }
    } catch { /* silent */ void newMsgId; }
  };

  // ── Tema & Kayıtlı Anlar yardımcıları ──────────────────────────────────
  const saveDmTheme = (t: DmTheme) => {
    setDmTheme(t);
    if (userId) localStorage.setItem(`dm_theme_${userId}`, JSON.stringify(t));
  };
  const toggleSaveMsg = (msg: DmMessage) => {
    setSavedMsgsCache(prev => {
      const exists = prev.some(m => m.id === msg.id);
      const next = exists ? prev.filter(m => m.id !== msg.id) : [...prev, msg];
      if (userId) localStorage.setItem(`dm_saved_msgs_${userId}`, JSON.stringify(next));
      setSavedMsgIds(new Set(next.map(m => m.id)));
      return next;
    });
    setMsgCtxMenu(null);
    toast({ title: savedMsgIds.has(msg.id) ? "Anlardan çıkarıldı" : "Ana kayıt edildi ✨", duration: 1500 });
  };
  const togglePinnedMessage = (messageId: number, group = false) => {
    const key = group ? "dm_group_pinned_messages" : "dm_pinned_messages";
    const setter = group ? setGroupPinnedMessageIds : setPinnedMessageIds;
    setter((current) => {
      const next = new Set(current);
      if (next.has(messageId)) next.delete(messageId);
      else next.add(messageId);
      localStorage.setItem(key, JSON.stringify([...next]));
      return next;
    });
    setMsgCtxMenu(null);
    setGroupMsgCtxMenu(null);
  };
  const openForwardDialog = (message: DmMessage | DmGroupMessage) => {
    setForwardMessage({
      content: message.content ?? "",
      mediaUrl: message.mediaUrl ?? null,
    });
    setForwardSearch("");
    setForwardDialogOpen(true);
    setMsgCtxMenu(null);
    setGroupMsgCtxMenu(null);
  };
  const openTranslateDialog = (text: string) => {
    setTranslateText(text);
    setTranslateTarget("tr");
    setTranslateDialogOpen(true);
    setMsgCtxMenu(null);
    setGroupMsgCtxMenu(null);
  };
  const forwardToContact = async (contactId: number) => {
    if (!forwardMessage || forwardSendingId !== null) return;
    setForwardSendingId(contactId);
    try {
      const content = forwardMessage.content
        ? `__LOOP_FORWARD__:\n${forwardMessage.content.replace(/^__LOOP_REPLY__:[^\n]+\n/, "")}`
        : forwardMessage.mediaUrl
          ? `__LOOP_FORWARD_MEDIA__:${forwardMessage.mediaUrl}`
          : "";
      if (!content) throw new Error("İletilecek içerik bulunamadı");
      const response = await fetch(`/api/dm/${contactId}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(data.error || "Mesaj iletilemedi");
      }
      setForwardDialogOpen(false);
      setForwardMessage(null);
      toast({ title: "Mesaj iletildi", duration: 1500 });
    } catch (error) {
      toast({ title: "İletme başarısız", description: error instanceof Error ? error.message : "Tekrar dene.", variant: "destructive" });
    } finally {
      setForwardSendingId(null);
    }
  };
  const getBubbleBg = (): string => {
    const t = BUBBLE_THEMES.find(b => b.id === dmTheme.bubble) ?? BUBBLE_THEMES[0];
    const isDark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
    return isDark ? t.dark : t.light;
  };
  const getBgStyleCss = (): React.CSSProperties => {
    return DM_BG_STYLES.find(s => s.id === dmTheme.bgStyle)?.css ?? {};
  };

  // ── Arama başlat (header'daki telefon/video butonları) ──────────────────
  const handleStartCall = async (type: "voice" | "video") => {
    if (!userId || !otherUser) return;
    try {
      const callId = await call.startCall(type, parseInt(userId), otherUser);
      if (!callId) return;
      const marker = type === "voice"
        ? `__LOOP_CALL_VOICE__:${callId}`
        : `__LOOP_CALL_VIDEO__:${callId}`;
      await fetch(`/api/dm/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: marker }),
      }).catch(() => {});
      fetchMessages(parseInt(userId));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Bilinmeyen hata";
      toast({ title: "Arama başlatılamadı", description: msg, variant: "destructive" });
    }
  };

  // ── Aramaya katıl (sohbet balonundaki Katıl butonu) ───────────────────
  const handleJoinCall = async (callId: string, type: "voice" | "video") => {
    if (!otherUser) return;
    try {
      await call.joinCall(callId, type, otherUser);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Bilinmeyen hata";
      toast({ title: "Aramaya katılınamadı", description: msg, variant: "destructive" });
    }
  };

  const openGifPicker = () => {
    setShowPlusMenu(false);
    setGifOpen(true);
  };

  // ── Voice recording ────────────────────────────────────────────────────────
  const startRecording = async () => {
    if (!userId) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mr.ondataavailable = e => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      mr.start();
      mediaRecorderRef.current = mr;
      setIsRecording(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = setInterval(() => setRecordingSeconds(s => s + 1), 1000);
    } catch {
      toast({ title: "Mikrofon erişimi reddedildi", variant: "destructive" });
    }
  };

  const handlePlayDmVoice = (msgId: number, voiceUrl: string) => {
    if (playingVoiceId === msgId) {
      dmAudioRef.current?.pause();
      setPlayingVoiceId(null);
      return;
    }
    if (dmAudioRef.current) dmAudioRef.current.pause();
    const audio = new Audio(voiceUrl);
    dmAudioRef.current = audio;
    audio.play();
    setPlayingVoiceId(msgId);
    audio.onended = () => setPlayingVoiceId(null);
  };

  const prepareStreakShareDraft = () => {
    if (!dmStreak || dmStreak.days < 3 || !otherUser || !me) return;
    const voiceTime = formatVoiceTime(dmStreak.voiceSeconds);
    const draft = [
      `🔥 ${dmStreak.days} günlük yoldaşlık serimiz!`,
      `@${otherUser.username} ile ${dmStreak.messageCount} mesaj biriktirdik.`,
      voiceTime ? `Birbirimize ${voiceTime} sesli mesaj gönderdik.` : "",
      "Anılarımıza ortak ol ✨",
    ].filter(Boolean).join("\n");
    localStorage.setItem("loop_streak_share_draft", draft);
    setLocation("/create?streak=1");
  };

  const cancelRecording = () => {
    if (recordingTimerRef.current) { clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }
    const mr = mediaRecorderRef.current;
    if (mr) {
      mediaRecorderRef.current = null;
      try {
        mr.ondataavailable = null;
        mr.onstop = null;
        if (mr.state !== "inactive") mr.stop();
        mr.stream.getTracks().forEach(t => t.stop());
      } catch {}
    }
    audioChunksRef.current = [];
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  const stopRecording = async () => {
    if (!mediaRecorderRef.current || !userId) return;
    setIsRecording(false);
    if (recordingTimerRef.current) { clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }
    const mr = mediaRecorderRef.current;
    const duration = recordingSeconds;
    mediaRecorderRef.current = null;
    const mimeType = mr.mimeType || "audio/webm";
    mr.onstop = async () => {
      mr.stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(audioChunksRef.current, { type: mimeType });
      if (blob.size < 100) return;
      const formData = new FormData();
      formData.append("file", blob, "voice.webm");
      formData.append("duration", String(duration));
      try {
        const res = await fetch(`/api/dm/${userId}/voice`, { method: "POST", body: formData });
        if (res.ok) {
          fetchMessages(parseInt(userId));
          void fetchDmStreak(parseInt(userId));
          fetchConversations();
        } else {
          toast({ title: "Sesli mesaj gönderilemedi", variant: "destructive" });
        }
      } catch {
        toast({ title: "Sesli mesaj gönderilemedi", variant: "destructive" });
      }
    };
    if (mr.state !== "inactive") mr.stop();
  };

  const stopGroupRecording = async () => {
    if (!mediaRecorderRef.current || !groupId) return;
    setIsRecording(false);
    if (recordingTimerRef.current) { clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }
    const mr = mediaRecorderRef.current;
    const duration = recordingSeconds;
    const currentGroupId = groupId;
    mediaRecorderRef.current = null;
    const mimeType = mr.mimeType || "audio/webm";
    mr.onstop = async () => {
      mr.stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(audioChunksRef.current, { type: mimeType });
      if (blob.size < 100) return;
      const formData = new FormData();
      formData.append("file", blob, "voice.webm");
      formData.append("duration", String(duration));
      try {
        const res = await fetch(`/api/dm/groups/${currentGroupId}/voice`, { method: "POST", body: formData });
        if (res.ok) fetchGroupMessages(parseInt(currentGroupId));
        else toast({ title: "Sesli mesaj gönderilemedi", variant: "destructive" });
      } catch {
        toast({ title: "Sesli mesaj gönderilemedi", variant: "destructive" });
      }
    };
    if (mr.state !== "inactive") mr.stop();
  };

  const handleSendGif = async (url: string) => {
    if (!userId) return;
    setGifOpen(false);
    try {
      const response = await fetch(`/api/dm/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: `__LOOP_GIF__:${url}` }),
      });
      if (!response.ok) throw new Error("GIF gönderilemedi");
      fetchMessages(parseInt(userId));
      void fetchDmStreak(parseInt(userId));
      fetchConversations();
    } catch {
      toast({ title: "GIF gönderilemedi", variant: "destructive" });
    }
  };

  const handleSend = async () => {
    if (!content.trim() || !userId || !me?.id || dmBanWarning || dmAccessMessage) return;
    const uid = Number(userId);
    const draft = content;
    const optimisticId = -Date.now();
    const optimisticMessage: DmMessage = {
      id: optimisticId,
      senderId: me.id,
      receiverId: uid,
      content: "",
      mediaUrl: null,
      mediaType: null,
      voiceUrl: null,
      voiceDuration: null,
      isRead: false,
      likeCount: 0,
      isLiked: false,
      likedEmoji: null,
      reactionEmoji: "❤️",
      sender: {
        id: me.id,
        username: me.username,
        displayName: me.displayName,
        avatarUrl: me.avatarUrl ?? null,
      },
      createdAt: new Date().toISOString(),
    };
    setSending(true);
    const finalContent = dmReplyTo
      ? `__LOOP_REPLY__:${dmReplyTo.displayName}:${dmReplyTo.content.slice(0, 100)}\n${content}`
      : content;
    setDmReplyTo(null);
    optimisticMessage.content = finalContent;
    setMessages(current => [...current, optimisticMessage]);
    setContent("");
    try {
      const res = await fetch(`/api/dm/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: finalContent }),
      });
      if (res.ok) {
        if (res.status === 202) {
          if (activeDmUserIdRef.current === uid) {
            setMessages(current => current.filter(message => message.id !== optimisticId));
            setDmRequestPending(true);
          }
          toast({ title: "Mesaj isteğin gönderildi", description: "Kabul edildiğinde mesajın iletilecek." });
          return;
        }
        const savedMessage = await res.json() as DmMessage;
        if (activeDmUserIdRef.current === uid) {
          dmMessageCursorRef.current = Math.max(dmMessageCursorRef.current, savedMessage.id);
          lastDmMessageIdRef.current = savedMessage.id;
          setMessages(current => {
            const withoutOptimistic = current.filter(message => message.id !== optimisticId);
            return withoutOptimistic.some(message => message.id === savedMessage.id)
              ? withoutOptimistic.map(message => message.id === savedMessage.id ? savedMessage : message)
              : [...withoutOptimistic, savedMessage];
          });
          setMsgSentToggle(v => !v);
          void fetchDmStreak(uid);
          void fetchConversations();
        }
      } else if (res.status === 403 || res.status === 409) {
        const data = await res.json().catch(() => null) as { error?: string; reason?: string; expiresAt?: string | null } | null;
        if (activeDmUserIdRef.current === uid) {
          setMessages(current => current.filter(message => message.id !== optimisticId));
          setContent(current => current || draft);
        }
        if (res.status === 409) toast({ title: data?.error || "Bekleyen mesaj isteğin var." });
        else if (data?.error === "dm_banned") setDmBanWarning(formatDmBanWarning(data.reason, data.expiresAt));
        else {
          setDmBanWarning(null);
          setDmAccessMessage(data?.error || "Bu kişiyle mesajlaşamazsın.");
        }
      } else {
        const data = await res.json().catch(() => null) as { error?: string } | null;
        throw new Error(data?.error || "Mesaj gönderilemedi");
      }
    } catch (error) {
      console.error("Failed to send direct message", error);
      if (activeDmUserIdRef.current === uid) {
        setMessages(current => current.filter(message => message.id !== optimisticId));
        setContent(current => current || draft);
      }
      toast({ title: "Mesaj gönderilemedi", description: error instanceof Error ? error.message : "Bağlantını kontrol edip tekrar dene.", variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!userId) return;
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`/api/dm/${userId}/media`, { method: "POST", body: formData });
      if (res.ok) {
        fetchMessages(parseInt(userId));
        void fetchDmStreak(parseInt(userId));
        fetchConversations();
      }
    } catch {
      toast({ title: "Hata", description: "Dosya gönderilemedi.", variant: "destructive" });
    }
  };

  const handleStickerUpload = async (file: File) => {
    const name = file.name.replace(/\.[^.]+$/, "").trim().slice(0, 60) || "Sticker";
    const formData = new FormData();
    formData.append("file", file);
    formData.append("name", name);
    try {
      const response = await fetch("/api/dm/stickers", { method: "POST", body: formData, credentials: "include" });
      const result = await response.json().catch(() => null) as (DmSticker & { error?: string }) | null;
      if (!response.ok) throw new Error(result?.error || "Sticker eklenemedi.");
      if (!result || typeof result.id !== "number") throw new Error("Sunucudan geçersiz sticker yanıtı alındı.");
      setStickers(current => [result, ...current.filter(sticker => sticker.id !== result.id)]);
      setStickerTab("all");
      toast({ title: "Sticker koleksiyonuna eklendi." });
    } catch (error) {
      toast({ title: error instanceof Error ? error.message : "Sticker eklenemedi.", variant: "destructive" });
    }
  };

  const toggleStickerFavorite = async (sticker: DmSticker) => {
    const method = sticker.isFavorite ? "DELETE" : "POST";
    try {
      const response = await fetch(`/api/dm/stickers/${sticker.id}/favorite`, { method, credentials: "include" });
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(result?.error || "Favori durumu güncellenemedi.");
      setStickers(current => current.map(item => item.id === sticker.id ? { ...item, isFavorite: !sticker.isFavorite } : item));
    } catch (error) {
      toast({ title: error instanceof Error ? error.message : "Favori durumu güncellenemedi.", variant: "destructive" });
    }
  };

  const sendSticker = async (sticker: DmSticker) => {
    if (!userId || dmBanWarning) return;
    setStickerSendingId(sticker.id);
    try {
      const response = await fetch(`/api/dm/${userId}/stickers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ stickerId: sticker.id }),
      });
      const result = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) throw new Error(result?.error || "Sticker gönderilemedi.");
      setStickerPanelOpen(false);
      setMsgSentToggle(value => !value);
      void fetchMessages(parseInt(userId));
      void fetchConversations();
    } catch (error) {
      toast({ title: error instanceof Error ? error.message : "Sticker gönderilemedi.", variant: "destructive" });
    } finally {
      setStickerSendingId(null);
    }
  };

  // ── Group chat view ───────────────────────────────────────────────────────
  if (groupId) {
    const gid = parseInt(groupId);
    const activeGroup = groups.find(g => g.id === gid);

    return (
      <AppLayout fullHeight>
        <div className="flex min-h-0 flex-col overflow-hidden h-[calc(100dvh-3.5rem-4rem)] md:h-[calc(100vh-3.5rem-4rem)]">
          {/* Header */}
          <div className="relative flex items-center gap-2 px-2 py-2 bg-background border-b border-border/40 sticky top-0 z-10">
            <button
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-muted/60 transition-colors flex-shrink-0"
              onClick={() => { setShowGroupInfo(false); setActiveTab("gruplar"); setLocation("/dm"); }}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            {/* Avatar + isim — tıkla, grup bilgisi aç */}
            <button onClick={() => { setShowGroupInfo(v => !v); setGroupNameDraft(activeGroup?.name ?? ""); }} className="flex items-center gap-2.5 flex-1 min-w-0 text-left">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center flex-shrink-0 overflow-hidden">
                {activeGroup?.avatarUrl
                  ? <img src={activeGroup.avatarUrl} className="w-full h-full object-cover" alt="" />
                  : <Users className="w-5 h-5 text-white" />}
              </div>
              <div className="min-w-0">
                <span className="font-bold text-[15px] leading-tight truncate block">
                  {activeGroup?.name ?? "Grup"}
                </span>
                {activeGroup && (
                  <p className="text-[11px] text-muted-foreground leading-tight truncate">
                    {activeGroup.members.map(m => m.displayName.split(" ")[0]).join(", ")}
                  </p>
                )}
              </div>
            </button>
            {/* Sesli arama */}
            <button
              onClick={() => { if (activeGroup?.members[0]) call.startCall("voice", activeGroup.members.find(m => m.id !== me?.id)?.id ?? gid, { id: gid, displayName: activeGroup.name, avatarUrl: activeGroup.avatarUrl ?? null } as any); }}
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-muted/60 transition-colors flex-shrink-0"
            >
              <Phone className="w-5 h-5" />
            </button>
            {/* Görüntülü arama */}
            <button
              onClick={() => { if (activeGroup?.members[0]) call.startCall("video", activeGroup.members.find(m => m.id !== me?.id)?.id ?? gid, { id: gid, displayName: activeGroup.name, avatarUrl: activeGroup.avatarUrl ?? null } as any); }}
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-muted/60 transition-colors flex-shrink-0"
            >
              <Video className="w-5 h-5" />
            </button>
          </div>

          {/* ── Grup bilgi paneli — sağdan kayar ── */}
          {showGroupInfo && activeGroup && (
            <div className="absolute inset-0 z-30 flex">
              <div className="flex-1" onClick={() => setShowGroupInfo(false)} />
              <div
                className="w-[min(320px,90%)] h-full flex flex-col bg-background border-l border-border/50 shadow-2xl"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center gap-2 px-3 py-3 border-b border-border/40">
                  <button onClick={() => setShowGroupInfo(false)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-muted/60">
                    <X className="w-4 h-4" />
                  </button>
                  <span className="font-bold text-sm">Grup Bilgisi</span>
                </div>
                <div className="flex-1 overflow-y-auto">
                  {/* Fotoğraf */}
                  <div className="flex flex-col items-center py-6 gap-2 border-b border-border/40">
                    <button
                      onClick={() => groupPhotoInputRef.current?.click()}
                      className="relative w-20 h-20 rounded-full overflow-hidden bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center group"
                    >
                      {activeGroup.avatarUrl
                        ? <img src={activeGroup.avatarUrl} className="w-full h-full object-cover" alt="" />
                        : <Users className="w-9 h-9 text-white" />}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Camera className="w-6 h-6 text-white" />
                      </div>
                    </button>
                    <input ref={groupPhotoInputRef} type="file" accept="image/*" className="hidden" onChange={async e => {
                      const file = e.target.files?.[0]; if (!file) return;
                      const fd = new FormData(); fd.append("photo", file);
                      const r = await fetch(`/api/dm/groups/${gid}/photo`, { method: "POST", body: fd });
                      if (r.ok) { const updated = await r.json(); setGroups(prev => prev.map(g => g.id === gid ? { ...g, avatarUrl: updated.avatarUrl } : g)); }
                    }} />
                    {/* Grup adı */}
                    {editingGroupName ? (
                      <div className="flex items-center gap-2">
                        <input
                          value={groupNameDraft}
                          onChange={e => setGroupNameDraft(e.target.value)}
                          className="border border-primary/40 rounded-xl px-3 py-1.5 text-sm font-bold focus:outline-none"
                          onKeyDown={async e => {
                            if (e.key === "Enter") {
                              const r = await fetch(`/api/dm/groups/${gid}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: groupNameDraft }) });
                              if (r.ok) { setGroups(prev => prev.map(g => g.id === gid ? { ...g, name: groupNameDraft } : g)); setEditingGroupName(false); }
                            }
                            if (e.key === "Escape") setEditingGroupName(false);
                          }}
                          autoFocus
                        />
                        <button onClick={async () => {
                          const r = await fetch(`/api/dm/groups/${gid}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: groupNameDraft }) });
                          if (r.ok) { setGroups(prev => prev.map(g => g.id === gid ? { ...g, name: groupNameDraft } : g)); setEditingGroupName(false); }
                        }} className="text-xs text-primary font-semibold">Kaydet</button>
                      </div>
                    ) : (
                      <button onClick={() => setEditingGroupName(true)} className="font-bold text-base text-foreground hover:text-primary transition-colors flex items-center gap-1">
                        {activeGroup.name}
                        <span className="text-[11px] text-muted-foreground font-normal ml-1">düzenle</span>
                      </button>
                    )}
                    <p className="text-xs text-muted-foreground">{activeGroup.members.length} üye</p>
                  </div>

                  {/* Üye listesi */}
                  <div className="px-4 py-3">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Üyeler</p>
                    {activeGroup.members.map(m => (
                      <div key={m.id} className="flex items-center gap-3 py-2.5">
                        <div className="w-9 h-9 rounded-full overflow-hidden bg-primary/20 flex items-center justify-center flex-shrink-0">
                          {m.avatarUrl ? <img src={m.avatarUrl} className="w-full h-full object-cover" alt={m.displayName} /> : <span className="text-primary font-bold text-sm">{m.displayName.charAt(0)}</span>}
                        </div>
                        <span className="flex-1 text-sm font-medium">{m.displayName}</span>
                        {activeGroup.createdBy === me?.id && m.id !== me?.id && (
                          <button
                            onClick={async () => {
                              const r = await fetch(`/api/dm/groups/${gid}/members/${m.id}`, { method: "DELETE" });
                              if (r.ok) setGroups(prev => prev.map(g => g.id === gid ? { ...g, members: g.members.filter(x => x.id !== m.id) } : g));
                            }}
                            className="text-[11px] text-destructive font-semibold hover:opacity-80 transition-opacity"
                          >Çıkar</button>
                        )}
                      </div>
                    ))}

                    {/* Üye ekle */}
                    {activeGroup.createdBy === me?.id && (
                      <div className="mt-3">
                        <div className="relative mb-2">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                          <input
                            value={groupMemberSearch}
                            onChange={async e => {
                              setGroupInfoMemberSearch(e.target.value);
                              if (!e.target.value.trim()) { setGroupInfoMemberResults([]); return; }
                              setGroupInfoMemberSearchLoading(true);
                              try {
                                const r = await fetch(`/api/users/search?q=${encodeURIComponent(e.target.value)}`);
                                const data = await r.json();
                                setGroupInfoMemberResults((Array.isArray(data) ? data : []).filter((u: any) => !activeGroup.members.some(m => m.id === u.id)));
                              } finally { setGroupInfoMemberSearchLoading(false); }
                            }}
                            placeholder="Üye ekle..."
                            className="w-full pl-9 pr-3 py-2 rounded-xl bg-muted/60 text-sm focus:outline-none"
                          />
                        </div>
                        {groupInfoMemberResults.map((u: any) => (
                          <button key={u.id} onClick={async () => {
                            const r = await fetch(`/api/dm/groups/${gid}/members`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: u.id }) });
                            if (r.ok) {
                              setGroups(prev => prev.map(g => g.id === gid ? { ...g, members: [...g.members, { id: u.id, displayName: u.displayName, avatarUrl: u.avatarUrl }] } : g));
                              setGroupInfoMemberResults(prev => prev.filter(x => x.id !== u.id));
                              setGroupInfoMemberSearch("");
                            }
                          }} className="flex items-center gap-2.5 w-full px-2 py-2 hover:bg-muted/60 rounded-xl transition-colors">
                            <div className="w-8 h-8 rounded-full overflow-hidden bg-primary/20 flex items-center justify-center flex-shrink-0">
                              {u.avatarUrl ? <img src={u.avatarUrl} className="w-full h-full object-cover" alt={u.displayName} /> : <span className="text-primary text-xs font-bold">{u.displayName?.charAt(0)}</span>}
                            </div>
                            <span className="text-sm">{u.displayName}</span>
                            <span className="ml-auto text-xs text-primary font-semibold">Ekle</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Messages */}
          <div
            className="flex-1 overflow-x-hidden overflow-y-auto overscroll-contain bg-background px-3 py-2"
            ref={groupScrollRef}
            onScroll={() => {
              const el = groupScrollRef.current;
              if (!el) return;
              const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
              isAtGroupBottomRef.current = distanceFromBottom < 80;
            }}
          >
            {groupMessages.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <Users className="w-8 h-8 text-primary/40" />
                </div>
                <p className="text-sm font-medium">{t("noMessages")}</p>
                <p className="text-xs opacity-70">{t("firstMessage")} ✨</p>
              </div>
            )}
            {groupMessages.map((msg, idx) => {
              const isMe = msg.senderId === me?.id;
              const next = groupMessages[idx + 1];
              const isLastInRun = !next || next.senderId !== msg.senderId;
              const msgTime = format(new Date(msg.createdAt), "HH:mm");
              const groupMsgPreview = msg.content
                ? msg.content.replace(/^__LOOP_REPLY__:[^\n]+\n/, "").slice(0, 100)
                : msg.mediaUrl ? "Medya" : "";
              return (
                <div
                  key={msg.id}
                  className={`relative ${animatedGroupMessageId === msg.id ? (isMe ? "chat-message-enter-sent" : "chat-message-enter-received") : ""}`}
                >
                  <div className="absolute left-2 top-1/2 -translate-y-1/2 z-0 pointer-events-none"
                    style={{ opacity: swipingMsgId === msg.id ? Math.min(swipeOffset / 48, 1) : 0, transition: swipingMsgId === msg.id ? "none" : "opacity 0.15s" }}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${swipeOffset >= 48 && swipingMsgId === msg.id ? "bg-primary/20" : "bg-muted"}`}>
                      <Reply className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </div>
                  <div className={`relative z-10 flex items-end gap-1.5 ${isLastInRun ? "mb-3" : "mb-0.5"} ${isMe ? "flex-row-reverse" : "flex-row"}`}
                    style={swipingMsgId === msg.id ? { transform: `translateX(${swipeOffset}px)`, transition: "none" } : { transform: "translateX(0)", transition: "transform 0.2s ease" }}
                    onTouchStart={(e) => { swipeTouchStartX.current = e.touches[0].clientX; swipeTouchMsgId.current = msg.id; setSwipingMsgId(msg.id); setSwipeOffset(0); }}
                    onTouchMove={(e) => { if (swipeTouchMsgId.current !== msg.id) return; const dx = e.touches[0].clientX - swipeTouchStartX.current; if (dx > 4) setSwipeOffset(Math.min(dx, 72)); }}
                    onTouchEnd={() => { if (swipingMsgId === msg.id && swipeOffset >= 48) { setGroupReplyTo({ id: msg.id, content: groupMsgPreview, displayName: msg.sender?.displayName ?? "Kullanıcı" }); if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(25); } setSwipingMsgId(null); setSwipeOffset(0); swipeTouchMsgId.current = null; }}
                  >
                  <div className="w-8 flex-shrink-0 self-end">
                    {!isMe && isLastInRun ? (
                      <Avatar data-story-user-id={msg.senderId ?? undefined} className={`w-8 h-8 ${msg.senderId && storyUserIds.has(msg.senderId) ? "story-avatar-ring" : ""}`}>
                        <AvatarImage src={msg.sender?.avatarUrl || ""} />
                        <AvatarFallback className="text-[10px] font-bold bg-muted/80">
                          {msg.sender?.displayName?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                    ) : <div className="w-8" />}
                  </div>
                  <div
                    className={`dm-message-card relative flex min-w-0 max-w-[68%] flex-col ${isMe ? "items-end" : "items-start"}`}
                    onDoubleClick={() => void toggleGroupLike(msg.id)}
                    onContextMenu={(event) => { event.preventDefault(); setGroupMsgCtxMenu({ msg, x: event.clientX, y: event.clientY }); }}
                    onTouchStart={(event) => {
                      const x = event.touches[0].clientX;
                      const y = event.touches[0].clientY;
                      if (msgLongPressRef.current) clearTimeout(msgLongPressRef.current);
                      msgLongPressRef.current = setTimeout(() => {
                        msgLongPressRef.current = null;
                        setGroupMsgCtxMenu({ msg, x, y });
                        if (navigator.vibrate) navigator.vibrate(20);
                      }, 600);
                    }}
                    onTouchEnd={() => { if (msgLongPressRef.current) { clearTimeout(msgLongPressRef.current); msgLongPressRef.current = null; } }}
                    onTouchMove={() => { if (msgLongPressRef.current) { clearTimeout(msgLongPressRef.current); msgLongPressRef.current = null; } }}
                  >
                    {groupPinnedMessageIds.has(msg.id) && (
                      <span className={`absolute -top-2 z-10 rounded-full border border-amber-300/40 bg-amber-100 px-1.5 py-0.5 text-amber-700 shadow-sm ${isMe ? "-left-2" : "-right-2"}`} title="Sabitlenmiş mesaj"><Pin className="h-2.5 w-2.5 fill-current" /></span>
                    )}
                    {pinnedMessageIds.has(msg.id) && (
                      <span className={`absolute -top-2 z-10 rounded-full border border-amber-300/40 bg-amber-100 px-1.5 py-0.5 text-amber-700 shadow-sm ${isMe ? "-left-2" : "-right-2"}`} title="Sabitlenmiş mesaj"><Pin className="h-2.5 w-2.5 fill-current" /></span>
                    )}
                    {!isMe && isLastInRun && (
                      <span className="text-[10px] text-muted-foreground font-medium mb-0.5 ml-1">
                        <UserNameWithDecorations user={msg.sender} />
                      </span>
                    )}
                    {/* GIF */}
                    {msg.content?.startsWith("__LOOP_GIF__:") ? (
                      <div className="overflow-hidden rounded-[16px] shadow-sm" style={{ maxWidth: 220 }}>
                        <img src={msg.content.slice("__LOOP_GIF__:".length)} alt="GIF" className="w-full h-auto block" loading="lazy" />
                      </div>
                    ) : msg.content?.startsWith("__STORY_REACTION__:") ? (
                      /* Hikaye emoji tepkisi */
                      <div className={`flex items-center gap-2 px-3 py-2 rounded-[16px] ${isMe ? "bg-[#EAE4FF] dark:bg-violet-900/40" : "bg-white dark:bg-zinc-800/90 shadow-[0_1px_4px_rgba(0,0,0,0.08)]"}`} style={{ maxWidth: 200 }}>
                        <span className="text-2xl">{msg.content.split(":")[2]}</span>
                        <span className="text-xs text-muted-foreground">hikayene tepki verdi</span>
                      </div>
                    ) : msg.content?.startsWith("__LOOP_HIGHLIGHT_REPLY__:") ? (
                      <div className={`max-w-[260px] rounded-[18px] border border-amber-200/70 px-3 py-2.5 ${isMe ? "bg-amber-50 dark:bg-amber-950/30" : "bg-white dark:bg-zinc-800/90 shadow-[0_1px_4px_rgba(0,0,0,0.08)]"}`}>
                        <p className="mb-1 text-[10px] font-semibold text-amber-600 dark:text-amber-300">✨ Öne çıkanınıza yorum yaptı</p>
                        <p className="break-words text-[14px] leading-[1.5] text-foreground">{msg.content.split(":").slice(2).join(":")}</p>
                      </div>
                    ) : msg.content?.startsWith("__STORY_REPLY__:") ? (
                      /* Hikaye metin yanıtı */
                      <div className={`px-3 py-2 rounded-[16px] ${isMe ? "bg-[#EAE4FF] dark:bg-violet-900/40" : "bg-white dark:bg-zinc-800/90 shadow-[0_1px_4px_rgba(0,0,0,0.08)]"}`} style={{ maxWidth: 220 }}>
                        <p className="text-[10px] text-muted-foreground font-medium mb-1">📖 Hikaye yanıtı</p>
                        <p className="text-[14px] text-foreground break-words">{msg.content.split(":").slice(2).join(":")}</p>
                      </div>
                    ) : msg.content?.startsWith("__LOOP_BOOK_SHARE__:") ? (
                      (() => {
                        const parts = msg.content.split(":");
                        const bookId = parts[1];
                        const title = parts.slice(2).join(":") || "Kitabı görüntüle";
                        return <SharedBookCard bookId={bookId} fallbackTitle={title} isMe={isMe} onOpen={() => setLocation(`/kitap/${encodeURIComponent(bookId)}`)} />;
                      })()
                    ) : msg.content?.startsWith("__LOOP_POST_SHARE__:") ? (
                      /* Paylaşılan gönderi kartı — overlay açar */
                      (() => {
                        const parts = msg.content.split(":");
                        const postId = parseInt(parts[1]);
                        const snippet = parts.slice(2).join(":");
                        return (
                          <button onClick={() => setLocation(`/?post=${postId}`)} className={`flex flex-col px-3 py-2.5 rounded-[16px] hover:opacity-90 transition-opacity text-left ${isMe ? "bg-[#EAE4FF] dark:bg-violet-900/40" : "bg-white dark:bg-zinc-800/90 shadow-[0_1px_4px_rgba(0,0,0,0.08)]"}`} style={{ maxWidth: 220 }}>
                            <p className="text-[10px] text-primary font-semibold mb-0.5">📎 Gönderi</p>
                            <p className="text-[13px] text-foreground line-clamp-3 break-words">{snippet || "Gönderiyi görüntüle"}</p>
                            <p className="text-[10px] text-muted-foreground mt-1">Görüntülemek için dokun</p>
                          </button>
                        );
                      })()
                    ) : msg.content?.startsWith("__LOOP_FORWARD__:") ? (
                      <div className={`max-w-[260px] rounded-[16px] px-3 py-2.5 ${isMe ? "bg-[#EAE4FF] dark:bg-violet-900/40" : "bg-white dark:bg-zinc-800/90 shadow-[0_1px_4px_rgba(0,0,0,0.08)]"}`}>
                        <p className="mb-1 text-[10px] font-bold text-violet-500">↪ İletilen mesaj</p>
                        <p className="break-words whitespace-pre-wrap text-[14px] leading-[1.5] text-foreground">{msg.content.slice("__LOOP_FORWARD__:\n".length)}</p>
                      </div>
                    ) : msg.content ? (
                      <div
                        className={`min-w-0 max-w-full px-4 py-2.5 text-[14px] leading-[1.5] break-words whitespace-pre-wrap ${
                          isMe
                            ? "bg-[#EAE4FF] dark:bg-violet-900/40 text-foreground"
                            : "bg-white dark:bg-zinc-800/90 text-foreground shadow-[0_1px_4px_rgba(0,0,0,0.08)]"
                        }`}
                        style={{ borderRadius: "18px", overflowWrap: "anywhere" }}
                      >
                        {(() => {
                          const c = msg.content;
                          if (c.startsWith("__LOOP_REPLY__:")) {
                            const wp = c.slice("__LOOP_REPLY__:".length);
                            const nl = wp.indexOf("\n");
                            const header = nl !== -1 ? wp.slice(0, nl) : wp;
                            const actual = nl !== -1 ? wp.slice(nl + 1) : "";
                            const ci = header.indexOf(":");
                            const refName = ci !== -1 ? header.slice(0, ci) : header;
                            const refSnippet = ci !== -1 ? header.slice(ci + 1) : "";
                            return (<><div className={`mb-2 min-w-0 max-w-full overflow-hidden rounded-sm border-l-2 border-primary/60 py-0.5 pl-2 ${isMe ? "bg-[#d8c8ff]/40 dark:bg-violet-700/20" : "bg-muted/50"}`}><p className="text-[10px] font-bold text-primary leading-none truncate">{refName}</p><p className="mt-0.5 min-w-0 overflow-hidden text-[10px] leading-snug text-muted-foreground" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflowWrap: "anywhere", wordBreak: "break-word" }}>{refSnippet}</p></div>{actual}</>);
                          }
                          return c;
                        })()}
                      </div>
                    ) : null}
                    {/* Image / Video */}
                    {msg.mediaUrl && (
                      <div className="overflow-hidden rounded-[16px] shadow-sm" style={{ maxWidth: 220 }}>
                        {msg.mediaType === "video"
                          ? <video src={msg.mediaUrl} controls className="w-full block" />
                          : <img src={msg.mediaUrl} alt="medya" className="w-full h-auto block" />
                        }
                      </div>
                    )}
                    {isLastInRun && (
                      <div className="dm-message-time flex items-center gap-1 mt-0.5 mx-1">
                        <span className="text-[10px] text-muted-foreground">{msgTime}</span>
                                {(msg.likeCount ?? 0) > 0 && <span className={`dm-like-badge pointer-events-none inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold shadow-sm ${msg.isLiked && animatedLikeId === msg.id ? "animate-dm-heart-pop" : ""}`} onAnimationEnd={() => setAnimatedLikeId(current => current === msg.id ? null : current)}><span className="text-sm leading-none">{msg.reactionEmoji || doubleTapEmoji}</span>{(msg.likeCount ?? 0) > 1 && <span className="text-muted-foreground">{msg.likeCount}</span>}</span>}
                      </div>
                    )}
                  </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Input */}
          <div className="relative">
            {/* Reply preview bar — group */}
            {groupReplyTo && (
              <div className="px-4 py-2 bg-muted/40 border-t border-border flex items-center gap-3">
                <div className="w-0.5 h-9 bg-primary rounded-full flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-primary truncate leading-tight">{groupReplyTo.displayName}</p>
                  <p className="text-xs text-muted-foreground truncate leading-tight">{groupReplyTo.content}</p>
                </div>
                <button onClick={() => setGroupReplyTo(null)} className="text-muted-foreground p-1 hover:text-foreground transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            {/* GIF picker — grup */}
            {groupGifOpen && (
              <GifPicker
                onSelect={(url) => { handleGroupSendGif(url); setGroupGifOpen(false); }}
                onClose={() => setGroupGifOpen(false)}
              />
            )}

            {/* + popup menü */}
            {groupShowPlusMenu && (
              <>
                <div className="absolute inset-x-0 bottom-full z-20" onClick={() => setGroupShowPlusMenu(false)} />
                <div className="absolute bottom-[calc(100%+8px)] left-3 z-30 bg-card border border-border/50 rounded-2xl shadow-xl overflow-hidden w-44 animate-in slide-in-from-bottom-2">
                  <button
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium hover:bg-muted/60 transition-colors"
                    onClick={() => { setGroupShowPlusMenu(false); groupFileInputRef.current?.click(); }}
                  >
                    <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                      <ImagePlus className="w-4 h-4 text-primary" />
                    </div>
                    Görüntü
                  </button>
                  <div className="h-px bg-border/40 mx-3" />
                  <button
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium hover:bg-muted/60 transition-colors"
                    onClick={() => { setGroupShowPlusMenu(false); setGroupGifOpen(true); }}
                  >
                    <div className="w-8 h-8 rounded-xl bg-pink-500/10 flex items-center justify-center">
                      <span className="text-pink-500 text-[11px] font-black tracking-tight">GIF</span>
                    </div>
                    GIF
                  </button>
                </div>
              </>
            )}

            <div
              className="relative z-[30] border-t border-border/40 bg-background/95 backdrop-blur-sm px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]"
            >
              <input ref={groupFileInputRef} type="file" accept="image/*,video/*" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleGroupFileUpload(f); e.target.value = ""; }} />
              <div className="flex items-center gap-2">
                {isRecording ? (
                  /* ── Grup kayıt modu ── */
                  <>
                    <button
                      onClick={cancelRecording}
                      className="w-10 h-10 rounded-full bg-muted flex items-center justify-center flex-shrink-0 hover:bg-muted/70 active:scale-95 transition-all"
                    >
                      <X className="w-4 h-4 text-muted-foreground" />
                    </button>
                    <div className="flex-1 flex items-center gap-3 bg-red-500/8 border border-red-500/25 rounded-full px-4 h-10">
                      <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0 animate-pulse" />
                      <span className="text-sm font-semibold text-red-500 tabular-nums min-w-[2.2rem]">
                        {Math.floor(recordingSeconds / 60)}:{String(recordingSeconds % 60).padStart(2, "0")}
                      </span>
                      <div className="flex items-center gap-[3px] flex-1">
                        {[0.6,1,0.75,1,0.5,0.85,1,0.65,0.9,0.7].map((h, i) => (
                          <span key={i} className="rounded-full bg-red-400/70 flex-shrink-0 animate-pulse"
                            style={{ width: 3, height: `${h * 18}px`, animationDelay: `${i * 80}ms` }} />
                        ))}
                      </div>
                      <span className="text-xs text-muted-foreground flex-shrink-0">Kayıt yapılıyor</span>
                    </div>
                    <button
                      onClick={stopGroupRecording}
                      className="w-10 h-10 rounded-full bg-primary flex items-center justify-center flex-shrink-0 shadow hover:bg-primary/90 active:scale-95 transition-all"
                    >
                      <Send className="w-4 h-4 text-white" />
                    </button>
                  </>
                ) : (
                  /* ── Normal grup modu ── */
                  <>
                    {/* + butonu */}
                    <button
                      onClick={() => { setGroupShowPlusMenu(v => !v); setGroupGifOpen(false); }}
                      className="w-10 h-10 rounded-full bg-primary flex items-center justify-center flex-shrink-0 shadow hover:bg-primary/90 active:scale-95 transition-all"
                    >
                      <span className="text-primary-foreground text-[22px] font-light leading-none" style={{ marginTop: -2 }}>+</span>
                    </button>
                    <div className="flex-1 flex items-center bg-muted/50 rounded-full px-4 h-10 border border-border/30">
                      <input
                        value={groupContent}
                        onChange={e => { setGroupContent(e.target.value); if (groupShowPlusMenu) setGroupShowPlusMenu(false); }}
                        onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendGroupMessage(); } }}
                        placeholder="Mesaj yaz…"
                        className="flex-1 bg-transparent text-[14px] text-foreground placeholder:text-muted-foreground focus:outline-none"
                      />
                    </div>
                    {groupContent.trim() ? (
                      <button
                        onClick={sendGroupMessage}
                        disabled={!groupContent.trim() || groupSending}
                        className="w-10 h-10 rounded-full bg-primary flex items-center justify-center disabled:opacity-40 hover:bg-primary/90 active:scale-95 transition-all flex-shrink-0"
                      >
                        <Send className="w-4 h-4 text-white" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-0.5 flex-shrink-0">
                        <button
                          onClick={startRecording}
                          className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-muted text-muted-foreground transition-colors"
                        >
                          <Mic className="w-5 h-5" />
                        </button>
                        <button
                          onClick={sendGroupMessage}
                          disabled={!groupContent.trim() || groupSending}
                          className="w-10 h-10 rounded-full bg-primary flex items-center justify-center disabled:opacity-40 hover:bg-primary/90 active:scale-95 transition-all flex-shrink-0"
                        >
                          <Send className="w-4 h-4 text-white" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  // ── Chat view ──────────────────────────────────────────────────────────────
  if (userId) {
    // Mesajları tarihe göre grupla
    type MsgGroup = { dateLabel: string; messages: DmMessage[] };
    const grouped: MsgGroup[] = [];
    messages.forEach(msg => {
      const d = new Date(msg.createdAt);
      const label = isToday(d) ? "Bugün" : isYesterday(d) ? "Dün" : format(d, "d MMMM", { locale: tr });
      const last = grouped[grouped.length - 1];
      if (last && last.dateLabel === label) last.messages.push(msg);
      else grouped.push({ dateLabel: label, messages: [msg] });
    });

    // İlk okunmamış mesajın indexi (karşıdan gelen)
    const firstUnreadIdx = messages.findIndex(m => m.senderId !== me?.id && !m.isRead);

    return (
      <AppLayout fullHeight>
        <div className="flex min-h-0 flex-col overflow-hidden h-[calc(100dvh-3.5rem-4rem)] md:h-[calc(100vh-3.5rem-4rem)]">

          {/* ── Header ── */}
          <div className="relative flex items-center gap-2 px-2 py-2 bg-background border-b border-border/40 sticky top-0 z-10">
            {/* Geri */}
            <button
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-muted/60 transition-colors flex-shrink-0"
              onClick={() => setLocation("/dm")}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            {/* Avatar + İsim */}
            {otherUser && (
              <button
                className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
                onClick={() => setLocation(`/profile/${otherUser.id}`)}
              >
                <div className="relative flex-shrink-0">
                  <Avatar data-story-user-id={otherUser.id} className={`w-10 h-10 ${storyUserIds.has(otherUser.id) ? "story-avatar-ring" : ""}`}>
                    <AvatarImage src={otherUser.avatarUrl || ""} />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm">
                      {(dmNames.theirs || otherUser.displayName).charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <UserNameWithDecorations user={{ ...otherUser, displayName: dmNames.theirs || otherUser.displayName }} className="font-bold text-[15px] leading-tight truncate" />
                  </div>
                  <p className="text-[11px] text-green-500 font-semibold leading-tight">Çevrimiçi</p>
                </div>
              </button>
            )}

            {otherUser && (
              <button
                type="button"
                aria-label={dmStreakError ? "Yoldaşlık serisi yüklenemedi" : `Yoldaşlık serisi: ${dmStreak?.isCompanion ? dmStreak.days : 0} gün`}
                aria-expanded={dmStreakOpen}
                title="Yoldaşlık serisi"
                onClick={() => setDmStreakOpen(open => !open)}
                className="flex h-9 shrink-0 items-center gap-1 rounded-full border border-orange-400/25 bg-orange-500/[0.08] px-2 text-xs font-black text-orange-500 transition hover:bg-orange-500/[0.14]"
              >
                <Flame className="h-4 w-4" />
                {dmStreakError ? "!" : dmStreak?.isCompanion ? dmStreak.days : 0}
              </button>
            )}

            {/* Sağ aksiyonlar */}
            <div className="flex items-center flex-shrink-0">
              <button
                onClick={() => handleStartCall("voice")}
                className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-primary/10 transition-colors text-primary"
              >
                <Phone style={{ width: 18, height: 18 }} />
              </button>
              <button
                onClick={() => handleStartCall("video")}
                className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-primary/10 transition-colors text-primary"
              >
                <Video style={{ width: 20, height: 20 }} />
              </button>
              <button
                onClick={() => { setShowInfoPanel(true); setInfoSection("genel"); }}
                className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-primary/10 transition-colors text-primary"
              >
                <Info style={{ width: 20, height: 20 }} />
              </button>
            </div>
          </div>

          <Dialog open={dmStreakOpen} onOpenChange={setDmStreakOpen}>
            <DialogContent className="w-[calc(100vw-2rem)] max-w-sm rounded-2xl border-orange-300/20 p-5">
              <DialogHeader className="pr-6 text-left">
                <DialogTitle>Yoldaşlık serisi</DialogTitle>
                <DialogDescription>
                  {otherUser ? `${dmNames.theirs || otherUser.displayName} ile mesajlaşma seriniz` : "Mesajlaşma seriniz"}
                </DialogDescription>
              </DialogHeader>
              {dmStreakError ? (
                <div className="text-sm text-destructive">
                  <p>{dmStreakError}</p>
                  <button type="button" onClick={() => void fetchDmStreak(Number(userId))} className="mt-2 font-bold underline">Yeniden dene</button>
                </div>
              ) : dmStreak?.isCompanion ? (
                <>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl" style={{ backgroundColor: `${streakAccent(dmStreak.days)}18` }}>
                      <Flame className="h-6 w-6" style={{ color: streakAccent(dmStreak.days), fill: `${streakAccent(dmStreak.days)}35` }} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-black" style={{ color: streakAccent(dmStreak.days) }}>{dmStreak.days} günlük yoldaşlık serisi</p>
                      <p className="text-[11px] text-muted-foreground">{dmStreak.currentDayComplete ? "Bugün karşılıklı mesajlaştınız" : "Seriyi sürdürmek için bugün ikiniz de yazın"}</p>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {dmStreak.messageCount} mesaj
                    {dmStreak.voiceSeconds > 0 ? ` · ${formatVoiceTime(dmStreak.voiceSeconds)}` : ""}
                    {dmStreak.days < 3 ? " · Anı şablonu 3. günde açılır" : ""}
                  </p>
                  {dmStreak.days >= 3 && (
                    <button
                      type="button"
                      onClick={prepareStreakShareDraft}
                      className="w-full rounded-full px-3 py-2 text-[11px] font-bold text-white shadow-sm transition active:scale-95"
                      style={{ backgroundColor: streakAccent(dmStreak.days) }}
                    >
                      Anılarımıza ortak et
                    </button>
                  )}
                </>
              ) : dmStreak ? (
                <div className="flex items-start gap-3">
                  <Flame className="mt-0.5 h-5 w-5 shrink-0 text-orange-500" />
                  <div>
                    <p className="text-sm font-black">Yoldaşlık serisi henüz başlamadı</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Yoldaşlık isteği kabul edildiğinde sayım başlar. Seriyi sürdürmek için kabulden sonra her gün ikiniz de mesajlaşın.
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Yoldaşlık serisi yükleniyor…</p>
              )}
            </DialogContent>
          </Dialog>

            {/* ── Mesajlar + Floating Companion ── */}
            <div className="relative flex-1 min-h-0 overflow-hidden bg-background">
          {companionSceneOpen && companionSceneUrl && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-[11] h-[52%] overflow-hidden border-t border-white/10 bg-black/20"
              aria-hidden="true"
              style={{
                bottom: "calc(4.25rem + env(safe-area-inset-bottom))",
                height: "min(48%, 360px)",
              }}
            >
              <img
                src={companionSceneUrl}
                alt=""
                draggable={false}
                className="h-full w-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-background/40" />
            </div>
          )}
          {/* Floating yoldaÅŸ, isolated from message layout and scrolling */}
          {companion && companionImgUrl && (
            <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" style={{ contain: "layout paint" }}>
              <CompanionMascot
                imgUrl={companionImgUrl}
                name={companionName}
                isTyping={content.length > 0}
                onMessageSent={msgSentToggle}
                onRename={saveCompanionName}
                onHoldStart={() => { if (companionSceneUrl) setCompanionSceneOpen(true); }}
                onHoldEnd={() => setCompanionSceneOpen(false)}
              />
            </div>
          )}
          <div
            className="h-full overflow-x-hidden overflow-y-auto overscroll-contain bg-background pb-[calc(5rem+env(safe-area-inset-bottom))]"
            ref={scrollRef}
            style={getBgStyleCss()}
            onScroll={() => {
              const el = scrollRef.current;
              if (!el) return;
              const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
              isAtBottomRef.current = distanceFromBottom < 80;
            }}
          >
            <div className="px-3 py-2">

              {dmBanWarning && (
                <div role="alert" className="mx-auto my-4 max-w-md rounded-2xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-center shadow-sm">
                  <div className="mb-1 flex items-center justify-center gap-2 text-destructive">
                    <ShieldAlert className="h-4 w-4" />
                    <p className="text-sm font-bold">Sistem mesajı</p>
                  </div>
                  <p className="text-sm font-semibold text-foreground">DM erişimi kısıtlandı</p>
                  <p className="mt-1 text-xs text-muted-foreground">{dmBanWarning}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Bu alanda mesaj gönderemezsin.</p>
                </div>
              )}

              {dmAccessMessage && (
                <div role="alert" className="mx-auto my-4 max-w-md rounded-2xl border border-border bg-muted/60 px-4 py-3 text-center">
                  <p className="text-sm font-semibold text-foreground">{dmAccessMessage}</p>
                </div>
              )}

              {dmRequestPending && (
                <div role="status" className="mx-auto my-4 max-w-md rounded-2xl border border-primary/25 bg-primary/5 px-4 py-3 text-center">
                  <p className="text-sm font-bold">Mesaj isteğin bekliyor</p>
                  <p className="mt-1 text-xs text-muted-foreground">Karşı taraf kabul ederse mesajın iletilecek.</p>
                </div>
              )}

              {messages.length === 0 && !dmAccessMessage && (
                <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <MessageCircle className="w-8 h-8 text-primary/40" />
                  </div>
                    <p className="text-sm font-medium">{t("noMessages")}</p>
                    <p className="text-xs text-muted-foreground/60">{t("firstMessage")} ✨</p>
                </div>
              )}

              {grouped.map(group => (
                <div key={group.dateLabel}>
                  {/* Tarih bölücü */}
                  <div className="flex items-center gap-3 my-4">
                    <div className="flex-1 h-px bg-border/50" />
                    <span className="text-[11px] text-muted-foreground font-medium">{group.dateLabel}</span>
                    <div className="flex-1 h-px bg-border/50" />
                  </div>

                  {group.messages.map((msg, idx) => {
                    const isMe = msg.senderId === me?.id;
                    const nextMsg = group.messages[idx + 1];
                    const isLastInRun = !nextMsg || nextMsg.senderId !== msg.senderId;
                    const msgTime = format(new Date(msg.createdAt), "HH:mm");
                    const globalIdx = messages.indexOf(msg);
                    const showUnread = firstUnreadIdx !== -1 && globalIdx === firstUnreadIdx;

                    // WhatsApp tik mantığı: isRead → ✓✓ mor, değilse → ✓ gri
                    const tickEl = isMe ? (
                      msg.isRead
                        ? <span className="text-[12px] text-primary font-bold leading-none">✓✓</span>
                        : <span className="text-[12px] text-muted-foreground/60 leading-none">✓</span>
                    ) : null;

                    const dmMsgPreview = msg.content
                      ? msg.content.replace(/^__LOOP_REPLY__:[^\n]+\n/, "").slice(0, 100)
                      : msg.mediaUrl ? "Medya" : msg.voiceUrl ? "Sesli mesaj" : "";
                    return (
                      <div
                        key={msg.id}
                        className={`relative ${animatedDmMessageId === msg.id ? (isMe ? "chat-message-enter-sent" : "chat-message-enter-received") : ""}`}
                      >
                        {/* Reply icon (fixed, revealed behind sliding row) */}
                        <div className="absolute left-2 top-1/2 -translate-y-1/2 z-0 pointer-events-none"
                          style={{ opacity: swipingMsgId === msg.id ? Math.min(swipeOffset / 48, 1) : 0, transition: swipingMsgId === msg.id ? "none" : "opacity 0.15s" }}>
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${swipeOffset >= 48 && swipingMsgId === msg.id ? "bg-primary/20" : "bg-muted"}`}>
                            <Reply className="w-4 h-4 text-muted-foreground" />
                          </div>
                        </div>
                        {showUnread && (
                          <div className="flex items-center gap-2 my-4">
                            <div className="flex-1 h-px bg-muted-foreground/20" />
                            <span className="text-[11px] text-muted-foreground/70 font-medium">
                              — {messages.filter(m => m.senderId !== me?.id && !m.isRead).length} okunmamış mesaj —
                            </span>
                            <div className="flex-1 h-px bg-muted-foreground/20" />
                          </div>
                        )}

                        {/* Satır: avatar + (balon + saat/tik altında) */}
                        <div className={`relative z-10 flex items-end gap-1.5 ${isLastInRun ? "mb-3" : "mb-0.5"} ${isMe ? "flex-row-reverse" : "flex-row"}`}
                          style={swipingMsgId === msg.id ? { transform: `translateX(${swipeOffset}px)`, transition: "none" } : { transform: "translateX(0)", transition: "transform 0.2s ease" }}
                          onTouchStart={(e) => { swipeTouchStartX.current = e.touches[0].clientX; swipeTouchMsgId.current = msg.id; setSwipingMsgId(msg.id); setSwipeOffset(0); }}
                          onTouchMove={(e) => { if (swipeTouchMsgId.current !== msg.id) return; const dx = e.touches[0].clientX - swipeTouchStartX.current; if (dx > 4) setSwipeOffset(Math.min(dx, 72)); }}
                          onTouchEnd={() => { if (swipingMsgId === msg.id && swipeOffset >= 48) { const dn = msg.senderId === me?.id ? (me?.displayName ?? "Sen") : (msg.sender?.displayName ?? "Kullanıcı"); setDmReplyTo({ id: msg.id, content: dmMsgPreview, displayName: dn }); if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(25); } setSwipingMsgId(null); setSwipeOffset(0); swipeTouchMsgId.current = null; }}
                        >

                          {/* Avatar — karşı taraf, serinin son mesajı */}
                          <div className="w-8 flex-shrink-0 self-end">
                            {!isMe && isLastInRun ? (
                              <Avatar data-story-user-id={msg.senderId ?? undefined} className={`w-8 h-8 ${msg.senderId && storyUserIds.has(msg.senderId) ? "story-avatar-ring" : ""}`}>
                                <AvatarImage src={msg.sender?.avatarUrl || ""} />
                                <AvatarFallback className="text-[10px] font-bold bg-muted/80">
                                  {msg.sender?.displayName?.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                            ) : (
                              <div className="w-8" />
                            )}
                          </div>

                          {/* Balon + saat-tik altında */}
                          <div
                            className={`dm-message-card relative flex min-w-0 max-w-[68%] flex-col ${isMe ? "items-end" : "items-start"}`}
                            onDoubleClick={() => void toggleDmLike(msg.id)}
                            onContextMenu={(e) => { e.preventDefault(); setMsgCtxMenu({ msg, x: e.clientX, y: e.clientY }); }}
                            onTouchStart={(e) => {
                              const sx = e.touches[0].clientX; const sy = e.touches[0].clientY;
                              if (msgLongPressRef.current) clearTimeout(msgLongPressRef.current);
                              msgLongPressRef.current = setTimeout(() => { msgLongPressRef.current = null; setMsgCtxMenu({ msg, x: sx, y: sy }); if (navigator.vibrate) navigator.vibrate(20); }, 600);
                            }}
                            onTouchEnd={() => { if (msgLongPressRef.current) { clearTimeout(msgLongPressRef.current); msgLongPressRef.current = null; } }}
                            onTouchMove={() => { if (msgLongPressRef.current) { clearTimeout(msgLongPressRef.current); msgLongPressRef.current = null; } }}
                          >
                            {!isMe && isLastInRun && (
                              <UserNameWithDecorations user={msg.sender ? { ...msg.sender, displayName: dmNames.theirs || msg.sender.displayName } : null} className="mb-0.5 ml-1 text-[10px] font-medium text-muted-foreground" />
                            )}
                            {/* Kayıtlı an rozeti */}
                            {savedMsgIds.has(msg.id) && (
                              <div className={`absolute -top-1 z-20 ${isMe ? "-left-5" : "-right-5"}`}>
                                <Bookmark className="w-3.5 h-3.5 text-primary fill-primary drop-shadow-sm" />
                              </div>
                            )}
                            {msg.content && (() => {
                              const voiceMatch = msg.content.match(/^__LOOP_CALL_VOICE__(?::(.+))?$/);
                              const videoMatch = msg.content.match(/^__LOOP_CALL_VIDEO__(?::(.+))?$/);
                              const isCallMsg  = !!(voiceMatch || videoMatch);

                              if (msg.content?.startsWith("__LOOP_DM_NAMES__:")) {
                                const payload = msg.content.slice("__LOOP_DM_NAMES__:".length);
                                try {
                                  const names = JSON.parse(payload) as { mine?: string; theirs?: string };
                                  const senderName = msg.senderId === me?.id ? (me?.displayName || "Kullanıcı") : (otherUser?.displayName || "Kullanıcı");
                                  const recipientName = msg.senderId === me?.id ? (otherUser?.displayName || "Kullanıcı") : (me?.displayName || "Kullanıcı");
                                  const details = msg.senderId === me?.id
                                    ? [
                                        names.mine ? `${recipientName}, ${senderName}'i “${names.mine}” olarak görecek` : "",
                                        names.theirs ? `${senderName}, ${recipientName}'ı “${names.theirs}” olarak görecek` : "",
                                      ].filter(Boolean).join(" · ")
                                    : [
                                        names.mine ? `${senderName}, ${recipientName}'ı “${names.mine}” olarak görecek` : "",
                                        names.theirs ? `${recipientName}, ${senderName}'i “${names.theirs}” olarak görecek` : "",
                                      ].filter(Boolean).join(" · ");
                                  return <div className="my-2 max-w-[280px] rounded-full border border-primary/15 bg-primary/5 px-4 py-2 text-center text-[11px] font-medium text-muted-foreground">{details || "DM adlandırması güncellendi"}</div>;
                                } catch {
                                  return null;
                                }
                              }

                              if (isCallMsg) {
                                const callType  = voiceMatch ? "voice" : "video" as "voice" | "video";
                                const callId    = (voiceMatch?.[1] ?? videoMatch?.[1]) ?? "";
                                const callIcon  = callType === "voice"
                                  ? <Phone className="w-5 h-5" />
                                  : <Video className="w-5 h-5" />;
                                const callLabel = callType === "voice" ? "Sesli Arama" : "Görüntülü Arama";
                                return (
                                  <div
                                    className={`flex items-center gap-3 px-4 py-3 min-w-[200px] ${isMe ? "" : "bg-white dark:bg-zinc-800/90 shadow-[0_1px_4px_rgba(0,0,0,0.08)]"}`}
                                    style={{ borderRadius: "18px", ...(isMe ? { background: getBubbleBg() } : {}) }}
                                  >
                                    <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0 text-primary">
                                      {callIcon}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-[13px] font-semibold text-foreground leading-tight">{callLabel}</p>
                                      <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
                                        {isMe ? "Başlattın" : "Seni arıyor"}
                                      </p>
                                    </div>
                                    {!isMe && callId && (
                                      <button
                                        onClick={() => handleJoinCall(callId, callType)}
                                        className="flex-shrink-0 px-3 py-1.5 rounded-full bg-primary text-primary-foreground text-[12px] font-bold hover:bg-primary/90 active:scale-95 transition-all"
                                      >
                                        Katıl
                                      </button>
                                    )}
                                  </div>
                                );
                              }

                              const gameInviteId = parseGameInvite(msg.content);
                              if (gameInviteId) {
                                const response = gameInviteStatus[msg.id];
                                const canRespond = !isMe && !response;
                                return (
                                  <div className="w-[230px] rounded-2xl border border-amber-300/50 bg-amber-50 px-4 py-3 text-center shadow-sm dark:bg-amber-950/30">
                                    <Gamepad2 className="mx-auto h-7 w-7 text-amber-500" />
                                    <p className="mt-1 text-sm font-black text-amber-900 dark:text-amber-100">XOX oyun daveti</p>
                                    <p className="mt-1 text-xs text-amber-700/80 dark:text-amber-200/70">{isMe ? "Rakibinin yanıtı bekleniyor" : "Seninle oynamak istiyor"}</p>
                                    {response === "accepted" && <p className="mt-2 text-xs font-bold text-emerald-600">Kabul edildi</p>}
                                    {response === "rejected" && <p className="mt-2 text-xs font-bold text-rose-500">Reddedildi</p>}
                                    {canRespond && (
                                      <div className="mt-3 flex gap-2">
                                        <button type="button" className="flex-1 rounded-xl bg-emerald-500 px-2 py-2 text-xs font-bold text-white" onClick={() => void respondGameInvite(msg.id, gameInviteId, "accepted")}>Kabul Et</button>
                                        <button type="button" className="flex-1 rounded-xl bg-rose-500 px-2 py-2 text-xs font-bold text-white" onClick={() => void respondGameInvite(msg.id, gameInviteId, "rejected")}>Reddet</button>
                                      </div>
                                    )}
                                  </div>
                                );
                              }

                              // Arkadaşlık Serisi teklifi
                              if (msg.content === "__LOOP_FRIENDSHIP__") {
                                const status = friendshipStatus[msg.id];
                                const canRespond = !isMe && !status;
                                return (
                                  <div className="flex flex-col items-center select-none" style={{ maxWidth: 220 }}>
                                    {/* Köpek görseli */}
                                    <div className="relative">
                                      <img
                                        src="/friendship-pup.png"
                                        alt="Arkadaşlık köpeği"
                                        className="w-44 h-44 object-contain drop-shadow-xl"
                                        style={{ filter: "drop-shadow(0 8px 24px rgba(251,191,36,0.35))" }}
                                      />
                                      {/* Parlayan halka efekti */}
                                      <div className="absolute inset-0 rounded-full pointer-events-none animate-ping opacity-10"
                                        style={{ background: "radial-gradient(circle, #fbbf24 0%, transparent 70%)", animationDuration: "2.5s" }} />
                                    </div>

                                    {/* Animasyonlu levha */}
                                    <div
                                      className="relative -mt-3 w-[210px] rounded-2xl border-2 border-amber-400/60 shadow-lg overflow-hidden animate-in fade-in-0 slide-in-from-top-2"
                                      style={{
                                        background: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 50%, #fde68a 100%)",
                                        boxShadow: "0 4px 20px rgba(251,191,36,0.3), inset 0 1px 0 rgba(255,255,255,0.8)",
                                      }}
                                    >
                                      {/* Üst dekorasyon şeridi */}
                                      <div className="h-1.5 w-full" style={{ background: "repeating-linear-gradient(90deg, #f59e0b 0px, #f59e0b 8px, #fbbf24 8px, #fbbf24 16px)" }} />

                                      <div className="px-4 py-3 text-center">
                                        <p className="text-[11px] font-black uppercase tracking-widest text-amber-600/70 mb-0.5">🐾 Teklif</p>
                                        <p className="text-sm font-black text-amber-900 leading-snug">
                                          {isMe ? "Arkadaşlık Serisi" : `${otherUser?.displayName ?? "Biri"} Arkadaşlık`}
                                        </p>
                                        <p className="text-[11px] text-amber-700/80 font-medium mt-0.5">
                                          {isMe ? "Teklifin gönderildi 🐕" : "Seriye davet ediyor!"}
                                        </p>

                                        {/* Durum / Butonlar — fixed min-height prevents layout jump */}
                                        <div className="mt-2.5" style={{ minHeight: 52 }}>
                                        {status === "accepted" && (
                                          <div className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 border border-emerald-300">
                                            <span className="text-sm">🎉</span>
                                            <span className="text-xs font-bold text-emerald-700">Kabul Edildi!</span>
                                          </div>
                                        )}
                                        {status === "rejected" && (
                                          <div className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200">
                                            <span className="text-sm">😔</span>
                                            <span className="text-xs font-bold text-rose-500">Reddedildi</span>
                                          </div>
                                        )}
                                        {(status === "pending" || (isMe && !status)) && (
                                          <div className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 border border-amber-300">
                                            <span className="text-xs">⏳</span>
                                            <span className="text-xs font-bold text-amber-700">Yanıt bekleniyor…</span>
                                          </div>
                                        )}
                                        {canRespond && (
                                          <div className="flex gap-2">
                                            <button
                                              className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl font-bold text-xs transition-all active:scale-95 shadow-sm"
                                              style={{ background: "linear-gradient(135deg,#10b981,#059669)", color: "#fff", boxShadow: "0 2px 8px rgba(16,185,129,0.4)" }}
                                              onClick={() => respondFriendship(msg.id, "accepted")}
                                            >
                                              <span>✅</span> Kabul Et
                                            </button>
                                            <button
                                              className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl font-bold text-xs transition-all active:scale-95 shadow-sm"
                                              style={{ background: "linear-gradient(135deg,#f87171,#ef4444)", color: "#fff", boxShadow: "0 2px 8px rgba(239,68,68,0.4)" }}
                                              onClick={() => respondFriendship(msg.id, "rejected")}
                                            >
                                              <span>❌</span> Reddet
                                            </button>
                                          </div>
                                        )}
                                        </div>
                                      </div>

                                      {/* Alt dekorasyon şeridi */}
                                      <div className="h-1.5 w-full" style={{ background: "repeating-linear-gradient(90deg, #fbbf24 0px, #fbbf24 8px, #f59e0b 8px, #f59e0b 16px)" }} />
                                    </div>
                                  </div>
                                );
                              }

                              // Synchronization messages are state, not chat content.
                              if (
                                msg.content?.startsWith("__LOOP_FRIENDSHIP_RESPONSE__:") ||
                                msg.content?.startsWith("__LOOP_COMPANION__:")
                              ) {
                                return null;
                              }

                              // Kitap paylaşımı: eski ve yeni prefix formatlarını destekle.
                              if (msg.content?.startsWith("__LOOP_BOOK_SHARE__:") || msg.content?.startsWith("_LOOP_BOOK_SHARE_:") || msg.content?.startsWith("__LOOP_BOOK_SHARE_:") ) {
                                const marker = msg.content.startsWith("_LOOP_BOOK_SHARE_:") ? "_LOOP_BOOK_SHARE_:" : msg.content.startsWith("__LOOP_BOOK_SHARE_:") ? "__LOOP_BOOK_SHARE_:" : "__LOOP_BOOK_SHARE__:";
                                const parts = msg.content.slice(marker.length).split(":");
                                const bookId = parts.shift() ?? "";
                                const title = parts.join(":") || "Kitabı görüntüle";
                                return <SharedBookCard bookId={bookId} fallbackTitle={title} isMe={isMe} onOpen={() => setLocation(`/kitap/${encodeURIComponent(bookId)}`)} />;
                              }

                              // GIF mesajı
                              if (msg.content?.startsWith("__LOOP_GIF__:")) {
                                const gifUrl = msg.content.slice("__LOOP_GIF__:".length);
                                return (
                                  <div className="overflow-hidden rounded-[16px] shadow-sm" style={{ maxWidth: 220 }}>
                                    <img src={gifUrl} alt="GIF" className="w-full h-auto block" loading="lazy" />
                                  </div>
                                );
                              }

                              if (msg.content?.startsWith("__LOOP_STICKER__:")) return null;

                              if (msg.content?.startsWith("__LOOP_FORWARD__:")) {
                                const forwarded = msg.content.slice("__LOOP_FORWARD__:\n".length);
                                return (
                                  <div className={`max-w-[260px] rounded-[16px] px-3 py-2.5 ${isMe ? "" : "bg-white shadow-[0_1px_4px_rgba(0,0,0,0.08)]"}`} style={isMe ? { background: getBubbleBg() } : undefined}>
                                    <p className="mb-1 text-[10px] font-bold text-violet-500">↪ İletilen mesaj</p>
                                    <p className="break-words whitespace-pre-wrap text-[14px] leading-[1.5] text-foreground">{forwarded}</p>
                                  </div>
                                );
                              }

                              // Loop video paylaşımı: URL yerine önizlemeli kart.
                              if (msg.content?.startsWith("__LOOP_VIDEO_SHARE__:")) {
                                try {
                                  const sharedLoop = JSON.parse(msg.content.slice("__LOOP_VIDEO_SHARE__:".length)) as { id: number; title?: string; caption?: string; videoUrl?: string; username?: string };
                                  return (
                                    <button type="button" onClick={() => setLocation(`/loops?loop=${sharedLoop.id}`)} className={`block w-full overflow-hidden rounded-[16px] text-left transition hover:opacity-90 ${isMe ? "" : "bg-white dark:bg-zinc-800/90 shadow-[0_1px_4px_rgba(0,0,0,0.08)]"}`} style={{ maxWidth: 240, ...(isMe ? { background: getBubbleBg() } : {}) }}>
                                      {sharedLoop.videoUrl && <video src={sharedLoop.videoUrl} muted playsInline preload="metadata" className="block aspect-[9/12] w-full object-cover" />}
                                      <div className="px-3 py-2.5"><p className="text-[10px] font-semibold text-primary">🎬 Loop videosu</p><p className="mt-0.5 line-clamp-2 text-[13px] font-bold text-foreground">{sharedLoop.title || "Loop videosu"}</p><p className="mt-1 text-[10px] text-muted-foreground">@{sharedLoop.username || "loop"} · Görüntülemek için dokun</p></div>
                                    </button>
                                  );
                                } catch {
                                  return <p className="text-sm text-foreground">Loop videosu</p>;
                                }
                              }

                              // Hikaye emoji tepkisi
                              if (msg.content?.startsWith("__STORY_REACTION__:")) {
                                const emoji = msg.content.split(":")[2] ?? "❤️";
                                return (
                                  <div className={`flex items-center gap-2 px-3 py-2 rounded-[16px] ${isMe ? "" : "bg-white dark:bg-zinc-800/90 shadow-[0_1px_4px_rgba(0,0,0,0.08)]"}`} style={{ maxWidth: 200, ...(isMe ? { background: getBubbleBg() } : {}) }}>
                                    <span className="text-2xl">{emoji}</span>
                                    <span className="text-xs text-muted-foreground">hikayene tepki verdi</span>
                                  </div>
                                );
                              }

                              // Hikaye metin yanıtı
                              if (msg.content?.startsWith("__STORY_REPLY__:")) {
                                const text = msg.content.split(":").slice(2).join(":");
                                return (
                                  <div className={`px-3 py-2 rounded-[16px] ${isMe ? "" : "bg-white dark:bg-zinc-800/90 shadow-[0_1px_4px_rgba(0,0,0,0.08)]"}`} style={{ maxWidth: 220, ...(isMe ? { background: getBubbleBg() } : {}) }}>
                                    <p className="text-[10px] text-muted-foreground font-medium mb-1">📖 Hikaye yanıtı</p>
                                    <p className="text-[14px] text-foreground break-words">{text}</p>
                                  </div>
                                );
                              }

                              if (msg.content?.startsWith("__LOOP_STORY_MENTION__:")) {
                                return (
                                  <button type="button" onClick={() => msg.mediaUrl && setStoryMentionPreview({ url: msg.mediaUrl, type: msg.mediaType || "image" })} className={`w-full px-3 py-2 rounded-[16px] text-left transition hover:opacity-85 ${isMe ? "" : "bg-white dark:bg-zinc-800/90 shadow-[0_1px_4px_rgba(0,0,0,0.08)]"}`} style={{ maxWidth: 220, ...(isMe ? { background: getBubbleBg() } : {}) }}>
                                    <p className="text-[12px] font-semibold text-foreground">📖 Loopda sizden bahsetti</p>
                                    {msg.mediaUrl && <p className="mt-1 text-[10px] text-muted-foreground">Hikayeyi görüntüle</p>}
                                  </button>
                                );
                              }

                              // Paylaşılan gönderi kartı — overlay açar
                              if (msg.content?.startsWith("__LOOP_POST_SHARE__:")) {
                                const parts = msg.content.split(":");
                                const postId = parseInt(parts[1]);
                                const snippet = parts.slice(2).join(":");
                                return (
                                  <button onClick={() => setLocation(`/?post=${postId}`)} className={`flex flex-col px-3 py-2.5 rounded-[16px] hover:opacity-90 transition-opacity text-left ${isMe ? "" : "bg-white dark:bg-zinc-800/90 shadow-[0_1px_4px_rgba(0,0,0,0.08)]"}`} style={{ maxWidth: 220, ...(isMe ? { background: getBubbleBg() } : {}) }}>
                                    <p className="text-[10px] text-primary font-semibold mb-0.5">📎 Gönderi</p>
                                    <p className="text-[13px] text-foreground line-clamp-3 break-words">{snippet || "Gönderiyi görüntüle"}</p>
                                    <p className="text-[10px] text-muted-foreground mt-1">Görüntülemek için dokun</p>
                                  </button>
                                );
                              }

                              return (
                                <div
                                  className={`min-w-0 max-w-full px-4 py-2.5 text-[14px] leading-[1.5] break-words whitespace-pre-wrap ${isMe ? "text-foreground" : "bg-white dark:bg-zinc-800/90 text-foreground shadow-[0_1px_4px_rgba(0,0,0,0.08)]"}`}
                                  style={{ borderRadius: "18px", overflowWrap: "anywhere", ...(isMe ? { background: getBubbleBg() } : {}) }}
                                >
                                  {(() => {
                                    const c = msg.content ?? "";
                                    if (c.startsWith("__LOOP_REPLY__:")) {
                                      const wp = c.slice("__LOOP_REPLY__:".length);
                                      const nl = wp.indexOf("\n");
                                      const header = nl !== -1 ? wp.slice(0, nl) : wp;
                                      const actual = nl !== -1 ? wp.slice(nl + 1) : "";
                                      const ci = header.indexOf(":");
                                      const refName = ci !== -1 ? header.slice(0, ci) : header;
                                      const refSnippet = ci !== -1 ? header.slice(ci + 1) : "";
                                      return (<><div className={`mb-2 min-w-0 max-w-full overflow-hidden rounded-sm border-l-2 border-primary/60 py-0.5 pl-2 ${isMe ? "bg-[#d8c8ff]/40 dark:bg-violet-700/20" : "bg-muted/50"}`}><p className="text-[10px] font-bold text-primary leading-tight truncate">{refName}</p><p className="min-w-0 text-[10px] leading-tight text-muted-foreground overflow-hidden" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflowWrap: "anywhere", wordBreak: "break-word" }}>{refSnippet}</p></div>{actual}</>);
                                    }
                                    return c;
                                  })()}
                                </div>
                              );
                            })()}
                            {msg.mediaUrl && (
                              <div className={`overflow-hidden ${msg.mediaType === "sticker" ? "max-w-[180px]" : "max-w-[220px] rounded-[16px] shadow-sm"}`}>
                                {msg.mediaType === "video"
                                  ? <video src={msg.mediaUrl} controls className="w-full block" />
                                  : <img
                                      src={msg.mediaUrl}
                                      alt={msg.mediaType === "sticker" ? (msg.content?.replace("__LOOP_STICKER__:", "") || "Sticker") : "medya"}
                                      className="w-full h-auto block"
                                    />
                                }
                              </div>
                            )}
                            {/* Sesli mesaj balonu */}
                            {msg.voiceUrl && (
                              <button
                                onClick={() => handlePlayDmVoice(msg.id, msg.voiceUrl!)}
                                className={`flex items-center gap-3 px-4 py-3 rounded-[18px] shadow-sm transition-colors text-foreground ${
                                  isMe ? "rounded-br-md hover:opacity-90" : "bg-white dark:bg-zinc-800/90 shadow-[0_1px_4px_rgba(0,0,0,0.08)] rounded-bl-md hover:bg-muted/60"
                                }`}
                                style={{ minWidth: 180, ...(isMe ? { background: getBubbleBg() } : {}) }}
                              >
                                {playingVoiceId === msg.id ? (
                                  <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
                                    <div className="w-3 h-3 rounded-sm bg-primary" />
                                  </div>
                                ) : (
                                  <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
                                    <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-primary border-b-[6px] border-b-transparent ml-0.5" />
                                  </div>
                                )}
                                <div className="flex gap-0.5 items-center h-5 flex-1">
                                  {Array(16).fill(0).map((_, i) => (
                                    <div
                                      key={i}
                                      className={`w-0.5 rounded-full transition-all ${playingVoiceId === msg.id ? "bg-primary animate-pulse" : "bg-primary/50"}`}
                                      style={{ height: `${22 + Math.sin(i * 0.9 + 1) * 65}%` }}
                                    />
                                  ))}
                                </div>
                                <span className="text-xs font-mono text-muted-foreground flex-shrink-0">
                                  {msg.voiceDuration ? `${msg.voiceDuration}s` : "🎤"}
                                </span>
                              </button>
                            )}
                            {/* Saat + tik — balonun altında */}
                            {isLastInRun && (
                              <div className="dm-message-time flex items-center gap-1 mt-1" >
                                <span className="text-[11px] text-muted-foreground/60 leading-none">{msgTime}</span>
                                {tickEl}
                                {(msg.likeCount ?? 0) > 0 && <span className={`dm-like-badge pointer-events-none inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold shadow-sm ${msg.isLiked && animatedLikeId === msg.id ? "animate-dm-heart-pop" : ""}`} onAnimationEnd={() => setAnimatedLikeId(current => current === msg.id ? null : current)}><span className="text-sm leading-none">{msg.reactionEmoji || doubleTapEmoji}</span>{(msg.likeCount ?? 0) > 1 && <span className="text-muted-foreground">{msg.likeCount}</span>}</span>}
                              </div>
                            )}
                          </div>

                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}

            </div>
          </div>

          {/* ── Input Bar ── */}
          <div
            className="absolute inset-x-0 bottom-0 z-[30] pb-[calc(0.25rem+env(safe-area-inset-bottom))]"
          >
            {/* Reply preview bar — 1:1 DM */}
            {dmReplyTo && (
              <div className="px-4 py-2 bg-muted/40 border-t border-border flex items-center gap-3">
                <div className="w-0.5 h-9 bg-primary rounded-full flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-primary truncate leading-tight">{dmReplyTo.displayName}</p>
                  <p className="text-xs text-muted-foreground truncate leading-tight">{dmReplyTo.content}</p>
                </div>
                <button onClick={() => setDmReplyTo(null)} className="text-muted-foreground p-1 hover:text-foreground transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            {/* GIF picker — 1:1 DM */}
            {gifOpen && (
              <GifPicker
                onSelect={(url) => { handleSendGif(url); setGifOpen(false); }}
                onClose={() => setGifOpen(false)}
              />
            )}

            {stickerPanelOpen && (
              <div className="absolute bottom-[calc(100%+8px)] left-3 right-3 z-30 max-h-[min(55vh,460px)] overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
                <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold">Stickerlar</p>
                    <p className="text-[11px] text-muted-foreground">Seçerek sohbette paylaş</p>
                  </div>
                  <button type="button" onClick={() => setStickerPanelOpen(false)} aria-label="Sticker panelini kapat" className="rounded-full p-1.5 hover:bg-muted">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center gap-2 px-3 pt-3">
                  <button type="button" onClick={() => setStickerTab("all")} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${stickerTab === "all" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                    Stickerlarım
                  </button>
                  <button type="button" onClick={() => setStickerTab("favorites")} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${stickerTab === "favorites" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                    Favoriler
                  </button>
                  <button type="button" onClick={() => stickerUploadRef.current?.click()} className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted">
                    <Plus className="h-3.5 w-3.5" /> Sticker ekle
                  </button>
                </div>
                <input
                  ref={stickerUploadRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={event => {
                    const file = event.target.files?.[0];
                    if (file) void handleStickerUpload(file);
                    event.target.value = "";
                  }}
                />
                <div className="grid max-h-[min(38vh,330px)] grid-cols-4 gap-2 overflow-y-auto p-3">
                  {stickersLoading ? (
                    <p className="col-span-4 py-8 text-center text-sm text-muted-foreground">Stickerlar yükleniyor…</p>
                  ) : (stickerTab === "favorites" ? stickers.filter(sticker => sticker.isFavorite) : stickers).length ? (
                    (stickerTab === "favorites" ? stickers.filter(sticker => sticker.isFavorite) : stickers).map(sticker => (
                      <div key={sticker.id} className="group relative aspect-square min-w-0">
                        <button
                          type="button"
                          disabled={stickerSendingId === sticker.id}
                          onClick={() => void sendSticker(sticker)}
                          aria-label={`${sticker.name} sticker'ını gönder`}
                          className="flex h-full w-full items-center justify-center rounded-xl p-2 hover:bg-muted disabled:opacity-50"
                        >
                          <img src={sticker.mediaUrl} alt={sticker.name} loading="lazy" className="max-h-full max-w-full object-contain" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleStickerFavorite(sticker)}
                          aria-label={sticker.isFavorite ? "Favorilerden çıkar" : "Favorilere ekle"}
                          className="absolute right-1 top-1 rounded-full bg-background/90 p-1 shadow"
                        >
                          <Heart className={`h-3.5 w-3.5 ${sticker.isFavorite ? "fill-rose-500 text-rose-500" : "text-muted-foreground"}`} />
                        </button>
                      </div>
                    ))
                  ) : (
                    <p className="col-span-4 py-8 text-center text-sm text-muted-foreground">
                      {stickerTab === "favorites" ? "Henüz favori stickerın yok." : "Henüz stickerın yok. Bir görsel ekleyebilirsin."}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* + popup menü */}
            {showPlusMenu && (
              <>
                <div className="absolute inset-x-0 bottom-full z-20" onClick={() => setShowPlusMenu(false)} />
                <div className="absolute bottom-[calc(100%+8px)] left-3 z-30 bg-card border border-border/50 rounded-2xl shadow-xl overflow-hidden w-44 animate-in slide-in-from-bottom-2">
                  <button
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium hover:bg-muted/60 transition-colors"
                    onClick={() => { setShowPlusMenu(false); fileInputRef.current?.click(); }}
                  >
                    <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                      <ImagePlus className="w-4 h-4 text-primary" />
                    </div>
                    Görüntü
                  </button>
                  <div className="h-px bg-border/40 mx-3" />
                  <button
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium hover:bg-muted/60 transition-colors"
                    onClick={openGifPicker}
                  >
                    <div className="w-8 h-8 rounded-xl bg-pink-500/10 flex items-center justify-center">
                      <span className="text-pink-500 text-[11px] font-black tracking-tight">GIF</span>
                    </div>
                    GIF
                  </button>
                  <div className="h-px bg-border/40 mx-3" />
                  <button
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium hover:bg-muted/60 transition-colors"
                    onClick={() => { setShowPlusMenu(false); setStickerPanelOpen(true); }}
                  >
                    <div className="w-8 h-8 rounded-xl bg-yellow-500/10 flex items-center justify-center">
                      <span className="text-lg">😊</span>
                    </div>
                    Sticker
                  </button>
                  <div className="h-px bg-border/40 mx-3" />
                  <button
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium hover:bg-muted/60 transition-colors"
                    onClick={handleSendFriendshipRequest}
                  >
                    <div className="w-8 h-8 rounded-xl bg-amber-400/15 flex items-center justify-center overflow-hidden">
                      <img src="/friendship-pup.png" alt="pup" className="w-full h-full object-cover scale-110" />
                    </div>
                    <span className="leading-tight">Arkadaşlık<br /><span className="text-[11px] text-muted-foreground font-normal">Serisi Teklifi</span></span>
                  </button>
                </div>
              </>
            )}

            <div
              className="relative z-[30] flex items-center gap-2 px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] bg-background border-t border-border/40"
            >
              <input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFileUpload(f); }} />

              {isRecording ? (
                /* ── Kayıt modu — tam input bar'ı kaplar ── */
                <>
                  {/* İptal */}
                  <button
                    onClick={cancelRecording}
                    className="w-10 h-10 rounded-full bg-muted flex items-center justify-center flex-shrink-0 hover:bg-muted/70 active:scale-95 transition-all"
                  >
                    <X className="w-4 h-4 text-muted-foreground" />
                  </button>

                  {/* Kayıt göstergesi */}
                  <div className="flex-1 flex items-center gap-3 bg-red-500/8 border border-red-500/25 rounded-full px-4 h-10">
                    <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0 animate-pulse" />
                    <span className="text-sm font-semibold text-red-500 tabular-nums min-w-[2.2rem]">
                      {Math.floor(recordingSeconds / 60)}:{String(recordingSeconds % 60).padStart(2, "0")}
                    </span>
                    {/* Dalga animasyonu */}
                    <div className="flex items-center gap-[3px] flex-1">
                      {[0.6,1,0.75,1,0.5,0.85,1,0.65,0.9,0.7].map((h, i) => (
                        <span key={i} className="rounded-full bg-red-400/70 flex-shrink-0 animate-pulse"
                          style={{ width: 3, height: `${h * 18}px`, animationDelay: `${i * 80}ms` }} />
                      ))}
                    </div>
                    <span className="text-xs text-muted-foreground flex-shrink-0">Kayıt yapılıyor</span>
                  </div>

                  {/* Gönder */}
                  <button
                    onClick={stopRecording}
                    className="w-10 h-10 rounded-full bg-primary flex items-center justify-center flex-shrink-0 shadow hover:bg-primary/90 active:scale-95 transition-all"
                  >
                    <Send className="w-4 h-4 text-primary-foreground" />
                  </button>
                </>
              ) : (
                /* ── Normal mod ── */
                <>
                  {/* + butonu */}
                  <button
                    onClick={() => setShowPlusMenu(v => !v)}
                    disabled={!!dmBanWarning || !!dmAccessMessage || dmRequestPending}
                    className="w-10 h-10 rounded-full bg-primary flex items-center justify-center flex-shrink-0 shadow hover:bg-primary/90 active:scale-95 transition-all"
                  >
                    <span className="text-primary-foreground text-[22px] font-light leading-none" style={{ marginTop: -2 }}>+</span>
                  </button>

                  {/* Yazı alanı */}
                  <div className="flex-1 flex items-center bg-muted/50 rounded-full px-4 h-10 border border-border/30">
                    <input
                      value={content}
                      disabled={!!dmBanWarning || !!dmAccessMessage || dmRequestPending}
                      onChange={e => { setContent(e.target.value); if (showPlusMenu) setShowPlusMenu(false); }}
                      onKeyDown={e => e.key === "Enter" && handleSend()}
                      placeholder="Mesaj yaz..."
                      className="flex-1 bg-transparent text-[14px] text-foreground placeholder:text-muted-foreground focus:outline-none"
                    />
                  </div>

                  {/* Sağ butonlar */}
                  {content.trim() ? (
                    <button
                      onClick={handleSend}
                      disabled={sending || !!dmBanWarning || !!dmAccessMessage || dmRequestPending}
                      className="w-10 h-10 rounded-full bg-primary flex items-center justify-center flex-shrink-0 shadow hover:bg-primary/90 active:scale-95 transition-all disabled:opacity-50"
                    >
                      <Send className="w-4 h-4 text-primary-foreground" />
                    </button>
                  ) : (
                    <div className="flex items-center gap-0.5 flex-shrink-0">
                      <button
                        onClick={() => setShowGamePanel(true)}
                        className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-muted transition-colors text-muted-foreground"
                        title="Oyun Alanı"
                      >
                        <Gamepad2 className="w-5 h-5" />
                      </button>
                      <button
                        onClick={startRecording}
                        className="w-9 h-9 flex items-center justify-center rounded-full transition-colors hover:bg-muted text-muted-foreground"
                      >
                        <Mic className="w-5 h-5" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          </div>{/* end relative flex-1 min-h-0 */}

        </div>

        {/* ── Oyun Paneli ─────────────────────────────────────────────── */}
        {gamePanelMe && (
          <GamePanel
            isOpen={showGamePanel}
            onClose={closeGamePanel}
            scoreScope="dm"
            me={gamePanelMe}
            other={gamePanelOther}
            initialGameId={initialXoxGameId}
          />
        )}

        {/* ── Yoldaş Seçici Overlay ── */}
        {showCompanionPicker && (
          <div className="fixed inset-0 z-[80] flex items-end justify-center">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowCompanionPicker(false)} />
            <div
              className="relative w-full max-w-md rounded-t-3xl overflow-hidden animate-in slide-in-from-bottom-4 duration-500"
              style={{ background: "linear-gradient(160deg,#1a0e2e 0%,#0f172a 60%,#0c1a2e 100%)" }}
            >
              {/* Parlayan arka plan efekti */}
              <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse at 50% -10%,rgba(139,92,246,0.25) 0%,transparent 65%)" }} />

              {/* Başlık */}
              <div className="relative pt-5 pb-2 px-6 text-center">
                <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-5" />
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-purple-300/80 mb-1">🌟 Arkadaşlık Serisi</p>
                <h2 className="text-2xl font-black text-white leading-tight">Yoldaşını Seç</h2>
                <p className="text-sm text-white/50 mt-1">Sohbette seninle birlikte olacak</p>
              </div>

              {/* Hayvan kartları — API'den dinamik */}
              <div className="relative px-5 pb-6 pt-4">
                {companions.length === 0 ? (
                  <p className="text-center text-white/40 text-sm py-6">Yükleniyor…</p>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    {companions.map(c => {
                      const isAdminMe = me?.role === "admin" || me?.role === "moderator";
                      const isDraft   = !c.published;
                      return (
                        <button
                          key={c.slug}
                          className="group relative flex flex-col items-center rounded-3xl overflow-hidden transition-all active:scale-95 duration-200"
                          style={{
                            background:  "linear-gradient(145deg,#2d1a4a,#1e1035)",
                            border:      `2px solid ${companion === c.slug ? "rgba(139,92,246,0.8)" : isDraft ? "rgba(234,179,8,0.4)" : "rgba(139,92,246,0.3)"}`,
                            boxShadow:   companion === c.slug ? "0 0 28px rgba(139,92,246,0.35)" : "0 0 16px rgba(139,92,246,0.1)",
                          }}
                          onClick={() => selectCompanion(c.slug)}
                        >
                          {/* Seçilmiş rozeti */}
                          {companion === c.slug && (
                            <div className="absolute top-2.5 right-2.5 z-10 w-6 h-6 rounded-full bg-emerald-400 flex items-center justify-center">
                              <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                            </div>
                          )}
                          {/* Taslak rozeti — yalnızca admin görür */}
                          {isDraft && isAdminMe && companion !== c.slug && (
                            <div
                              className="absolute top-2.5 left-2.5 z-10 px-1.5 py-0.5 rounded-full text-[9px] font-black"
                              style={{ background: "rgba(234,179,8,0.85)", color: "#1c1400" }}
                            >
                              TASLAK
                            </div>
                          )}
                          <div className="absolute inset-0 opacity-0 group-active:opacity-100 transition-opacity" style={{ background: "radial-gradient(circle at 50% 60%,rgba(139,92,246,0.18) 0%,transparent 70%)" }} />
                          <img
                            src={c.imageUrl}
                            alt={c.name}
                            className="w-36 h-36 object-contain drop-shadow-2xl mt-3 group-active:scale-105 transition-transform duration-200"
                            style={{
                              filter:  "drop-shadow(0 12px 20px rgba(139,92,246,0.25))",
                              opacity: isDraft && !isAdminMe ? 0 : 1,  // normal kullanıcı göremez (API zaten filtreliyor)
                            }}
                          />
                          <div className="w-full px-3 pb-3 pt-1 text-center">
                            <p className="text-sm font-black text-white">{c.name}</p>
                            {c.description && (
                              <p className="text-[10px] text-purple-300/70 font-medium">{c.description}</p>
                            )}
                            <div className="mt-1.5 px-3 py-1 rounded-full inline-block text-[10px] font-bold" style={{ background: "rgba(139,92,246,0.3)", color: "#c4b5fd" }}>
                              {companion === c.slug ? "✓ Seçili" : isDraft && isAdminMe ? "Test Et" : "Seç"}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
                <p className="text-center text-[10px] text-white/30 mt-4">Daha fazla yoldaş yakında geliyor 🐾</p>
              </div>
            </div>
          </div>
        )}

        {/* ── Mesaj Bağlam Menüsü ── */}
        {msgCtxMenu !== null && (
          <>
            <div className="fixed inset-0 z-[70]" onClick={() => setMsgCtxMenu(null)} />
            <div
              className="fixed z-[71] bg-card border border-border/60 rounded-2xl shadow-2xl overflow-hidden min-w-[180px] animate-in fade-in-0 zoom-in-95"
              style={{
                left: Math.min(msgCtxMenu.x, window.innerWidth - 196),
                top: Math.min(msgCtxMenu.y, window.innerHeight - 200),
              }}
            >
              <button
                className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium hover:bg-muted/60 transition-colors text-left"
                onClick={() => {
                  const m = msgCtxMenu.msg;
                  const dn = m.senderId === me?.id ? (me?.displayName ?? "Sen") : (m.sender?.displayName ?? "Kullanıcı");
                  const preview = m.content ? m.content.replace(/^__LOOP_REPLY__:[^\n]+\n/, "").slice(0, 100) : m.mediaUrl ? "Medya" : m.voiceUrl ? "Sesli mesaj" : "";
                  setDmReplyTo({ id: m.id, content: preview, displayName: dn });
                  setMsgCtxMenu(null);
                }}
              >
                <div className="w-7 h-7 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Reply className="w-3.5 h-3.5 text-primary" />
                </div>
                Yanıtla
              </button>
              <div className="h-px bg-border/40 mx-3" />
              <button
                className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium hover:bg-muted/60 transition-colors text-left"
                onClick={() => toggleSaveMsg(msgCtxMenu.msg)}
              >
                <div className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 ${savedMsgIds.has(msgCtxMenu.msg.id) ? "bg-primary/15" : "bg-muted"}`}>
                  <Bookmark className={`w-3.5 h-3.5 ${savedMsgIds.has(msgCtxMenu.msg.id) ? "text-primary fill-primary" : "text-muted-foreground"}`} />
                </div>
                {savedMsgIds.has(msgCtxMenu.msg.id) ? "Anlardan Çıkar" : "Ana Kaydet ✨"}
              </button>
              {msgCtxMenu.msg.content && !msgCtxMenu.msg.content.startsWith("__") && (
                <>
                  <div className="h-px bg-border/40 mx-3" />
                  <button
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium hover:bg-muted/60 transition-colors text-left"
                    onClick={() => {
                      navigator.clipboard?.writeText(msgCtxMenu.msg.content ?? "").catch(() => {});
                      setMsgCtxMenu(null);
                      toast({ title: "Kopyalandı", duration: 1500 });
                    }}
                  >
                    <div className="w-7 h-7 rounded-xl bg-muted flex items-center justify-center flex-shrink-0">
                      <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                    </div>
                    Kopyala
                  </button>
                  <div className="h-px bg-border/40 mx-3" />
                  <button
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium hover:bg-muted/60 transition-colors text-left"
                    onClick={() => openTranslateDialog(msgCtxMenu.msg.content ?? "")}
                  >
                    <div className="w-7 h-7 rounded-xl bg-sky-500/10 flex items-center justify-center flex-shrink-0"><Languages className="w-3.5 h-3.5 text-sky-500" /></div>
                    Çevir
                  </button>
                </>
              )}
              <div className="h-px bg-border/40 mx-3" />
              <button
                className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium hover:bg-muted/60 transition-colors text-left"
                onClick={() => togglePinnedMessage(msgCtxMenu.msg.id)}
              >
                <div className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 ${pinnedMessageIds.has(msgCtxMenu.msg.id) ? "bg-amber-500/15" : "bg-muted"}`}><Pin className={`w-3.5 h-3.5 ${pinnedMessageIds.has(msgCtxMenu.msg.id) ? "text-amber-500 fill-amber-500" : "text-muted-foreground"}`} /></div>
                {pinnedMessageIds.has(msgCtxMenu.msg.id) ? "Sabitlemeyi kaldır" : "Mesajı sabitle"}
              </button>
              <div className="h-px bg-border/40 mx-3" />
              <button
                className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium hover:bg-muted/60 transition-colors text-left"
                onClick={() => openForwardDialog(msgCtxMenu.msg)}
              >
                <div className="w-7 h-7 rounded-xl bg-violet-500/10 flex items-center justify-center flex-shrink-0"><Send className="w-3.5 h-3.5 text-violet-500" /></div>
                İlet
              </button>
            </div>
          </>
        )}

        {groupMsgCtxMenu !== null && (
          <>
            <div className="fixed inset-0 z-[70]" onClick={() => setGroupMsgCtxMenu(null)} />
            <div
              className="fixed z-[71] min-w-[180px] overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl"
              style={{ left: Math.min(groupMsgCtxMenu.x, window.innerWidth - 196), top: Math.min(groupMsgCtxMenu.y, window.innerHeight - 230) }}
            >
              {groupMsgCtxMenu.msg.content && (
                <>
                  <button className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium hover:bg-muted/60" onClick={() => navigator.clipboard?.writeText(groupMsgCtxMenu.msg.content ?? "").then(() => toast({ title: "Kopyalandı", duration: 1500 })).catch(() => toast({ title: "Kopyalanamadı", variant: "destructive" })).finally(() => setGroupMsgCtxMenu(null))}>
                    <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-muted"><Copy className="h-3.5 w-3.5 text-muted-foreground" /></div>
                    Kopyala
                  </button>
                  <div className="mx-3 h-px bg-border/40" />
                  <button className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium hover:bg-muted/60" onClick={() => openTranslateDialog(groupMsgCtxMenu.msg.content ?? "")}>
                    <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-sky-500/10"><Languages className="h-3.5 w-3.5 text-sky-500" /></div>
                    Çevir
                  </button>
                  <div className="mx-3 h-px bg-border/40" />
                </>
              )}
              <button className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium hover:bg-muted/60" onClick={() => togglePinnedMessage(groupMsgCtxMenu.msg.id, true)}>
                <div className={`flex h-7 w-7 items-center justify-center rounded-xl ${groupPinnedMessageIds.has(groupMsgCtxMenu.msg.id) ? "bg-amber-500/15" : "bg-muted"}`}><Pin className={`h-3.5 w-3.5 ${groupPinnedMessageIds.has(groupMsgCtxMenu.msg.id) ? "fill-amber-500 text-amber-500" : "text-muted-foreground"}`} /></div>
                {groupPinnedMessageIds.has(groupMsgCtxMenu.msg.id) ? "Sabitlemeyi kaldır" : "Mesajı sabitle"}
              </button>
              <div className="mx-3 h-px bg-border/40" />
              <button className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium hover:bg-muted/60" onClick={() => openForwardDialog(groupMsgCtxMenu.msg)}>
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-500/10"><Send className="h-3.5 w-3.5 text-violet-500" /></div>
                İlet
              </button>
            </div>
          </>
        )}

        {translateDialogOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 px-4" onClick={() => setTranslateDialogOpen(false)}>
            <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl" onClick={event => event.stopPropagation()}>
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold">Mesajı çevir</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Hedef dil seç, metni çeviri ekranında aç.</p>
                </div>
                <button type="button" className="rounded-full p-1.5 text-muted-foreground hover:bg-muted" onClick={() => setTranslateDialogOpen(false)} aria-label="Kapat"><X className="h-4 w-4" /></button>
              </div>
              <div className="mb-3 grid grid-cols-3 gap-2">
                {[["tr", "Türkçe"], ["en", "English"], ["de", "Deutsch"]].map(([value, label]) => (
                  <button type="button" key={value} onClick={() => setTranslateTarget(value)} className={`rounded-xl border px-3 py-2 text-xs font-bold ${translateTarget === value ? "border-sky-400 bg-sky-500/10 text-sky-600" : "border-border text-muted-foreground"}`}>{label}</button>
                ))}
              </div>
              <div className="max-h-28 overflow-y-auto rounded-xl bg-muted/50 p-3 text-sm leading-relaxed">{translateText}</div>
              <Button
                type="button"
                className="mt-4 w-full gap-2"
                onClick={() => {
                  const url = `https://translate.google.com/?sl=auto&tl=${encodeURIComponent(translateTarget)}&text=${encodeURIComponent(translateText)}`;
                  window.open(url, "_blank", "noopener,noreferrer");
                  setTranslateDialogOpen(false);
                }}
              >
                <Languages className="h-4 w-4" /> Çeviri ekranını aç
              </Button>
            </div>
          </div>
        )}

        {forwardDialogOpen && forwardMessage && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 px-4" onClick={() => setForwardDialogOpen(false)}>
            <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-card shadow-2xl" onClick={event => event.stopPropagation()}>
              <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
                <div><h2 className="text-base font-bold">Mesajı ilet</h2><p className="mt-1 text-xs text-muted-foreground">Bir konuşma seç</p></div>
                <button type="button" className="rounded-full p-1.5 text-muted-foreground hover:bg-muted" onClick={() => setForwardDialogOpen(false)} aria-label="Kapat"><X className="h-4 w-4" /></button>
              </div>
              <div className="p-3">
                <Input value={forwardSearch} onChange={event => setForwardSearch(event.target.value)} placeholder="Kişi ara" className="mb-3" />
                <div className="max-h-72 space-y-1 overflow-y-auto">
                  {conversations
                    .filter(conversation => (conversation.user?.displayName ?? "").toLowerCase().includes(forwardSearch.toLowerCase()) || (conversation.user?.username ?? "").toLowerCase().includes(forwardSearch.toLowerCase()))
                    .map(conversation => conversation.user ? (
                      <button type="button" key={conversation.user.id} disabled={forwardSendingId !== null} onClick={() => void forwardToContact(conversation.user!.id)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-muted disabled:opacity-50">
                        <Avatar className="h-9 w-9"><AvatarImage src={conversation.user.avatarUrl || ""} /><AvatarFallback>{conversation.user.displayName.charAt(0)}</AvatarFallback></Avatar>
                        <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{conversation.user.displayName}</p><p className="truncate text-xs text-muted-foreground">@{conversation.user.username}</p></div>
                        {forwardSendingId === conversation.user.id ? <span className="text-xs text-muted-foreground">İletiliyor…</span> : <Send className="h-4 w-4 text-violet-500" />}
                      </button>
                    ) : null)}
                  {conversations.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">İletilecek konuşma bulunamadı.</p>}
                </div>
              </div>
            </div>
          </div>
        )}

        {nameDialogOpen && otherUser && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 px-4" onClick={() => setNameDialogOpen(false)}>
            <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-5 shadow-2xl" onClick={event => event.stopPropagation()}>
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold">DM'de adlandır</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Bu isimler sadece bu konuşmada geçerlidir.</p>
                </div>
                <button type="button" className="rounded-full p-1.5 text-muted-foreground hover:bg-muted" onClick={() => setNameDialogOpen(false)} aria-label="Kapat">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold">Beni bu şekilde gör</span>
                  <Input value={nameDraft.mine} maxLength={60} onChange={event => setNameDraft(current => ({ ...current, mine: event.target.value }))} placeholder={`Karşı taraf seni nasıl görsün?`} />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold">Onu bu şekilde gör</span>
                  <Input value={nameDraft.theirs} maxLength={60} onChange={event => setNameDraft(current => ({ ...current, theirs: event.target.value }))} placeholder={`${otherUser.displayName} için bir ad yaz`} />
                </label>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <button type="button" className="rounded-xl px-4 py-2 text-sm font-medium hover:bg-muted" onClick={() => setNameDialogOpen(false)}>Vazgeç</button>
                <button type="button" disabled={savingNames} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50" onClick={() => void saveDmNames()}>{savingNames ? "Kaydediliyor..." : "Kaydet"}</button>
              </div>
            </div>
          </div>
        )}

        {/* ── Info Paneli ── */}
        {showInfoPanel && otherUser && (
          <div className="fixed inset-0 z-[60] flex">
            <div className="flex-1 bg-black/40 backdrop-blur-[2px]" onClick={() => setShowInfoPanel(false)} />
            <div className="w-[88vw] max-w-sm h-full bg-card shadow-2xl flex flex-col animate-in slide-in-from-right-4 duration-300 overflow-hidden">

              {/* Panel başlık */}
              <div className="flex items-center gap-3 px-4 pt-12 pb-4 border-b border-border/40 flex-shrink-0">
                <button
                  onClick={() => setShowInfoPanel(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-muted/60 transition-colors flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
                <p className="font-bold text-base">Kişi Detayları</p>
              </div>

              {/* Kişi kartı */}
              <div className="flex flex-col items-center px-6 pt-6 pb-4 gap-3 flex-shrink-0">
                <Avatar className="w-20 h-20 border-4 border-background shadow-md">
                  <AvatarImage src={otherUser.avatarUrl || ""} />
                  <AvatarFallback className="text-2xl font-black bg-gradient-to-br from-primary/20 to-violet-400/30 text-primary">
                    {otherUser.displayName.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1">
                    <UserNameWithDecorations user={otherUser} className="font-black text-xl leading-tight" />
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">@{otherUser.username}</p>
                </div>
                <button
                  onClick={() => { setShowInfoPanel(false); setLocation(`/profile/${otherUser.id}`); }}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-border/60 text-sm font-medium hover:bg-muted/40 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Profili Gör
                </button>
              </div>

              {/* Sekme navigasyonu */}
              <div className="flex gap-1 px-4 pb-3 flex-shrink-0 overflow-x-auto">
                {(["genel", "tema", "anlar", "medya"] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setInfoSection(tab)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex-shrink-0 ${
                      infoSection === tab
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {tab === "genel" ? "Genel" : tab === "tema" ? "Tema 🎨" : tab === "anlar" ? `Anlar ${savedMsgsCache.length > 0 ? `(${savedMsgsCache.length})` : ""}` : "Medya"}
                  </button>
                ))}
              </div>

              {/* Sekme içeriği */}
              <div className="flex-1 overflow-y-auto px-4 pb-8">

                {/* ── Genel ── */}
                {infoSection === "genel" && (
                  <div className="flex flex-col gap-2">
                    <div className="rounded-2xl border border-border/40 overflow-hidden">
                      <button
                        className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-muted/40 transition-colors text-left"
                        onClick={() => {
                          const uid = otherUser.id;
                          const isFav = favMap.has(uid);
                          if (isFav) { removeFav(uid); toast({ title: "Favorilerden çıkarıldı", duration: 1500 }); }
                          else { setShowInfoPanel(false); setFavEmojiDialogId(uid); }
                        }}
                      >
                        <div className="w-9 h-9 rounded-xl bg-rose-500/10 flex items-center justify-center flex-shrink-0">
                          <Heart className={`w-4 h-4 ${favMap.has(otherUser.id) ? "text-rose-500 fill-rose-500" : "text-rose-500"}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold">{favMap.has(otherUser.id) ? "Favorilerden Çıkar" : "Favorilere Ekle"}</p>
                          <p className="text-xs text-muted-foreground">Özel neon çerçeve ve emoji</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      </button>
                      <div className="h-px bg-border/30 mx-4" />
                      <button
                        className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-muted/40 transition-colors text-left"
                        onClick={() => { setShowInfoPanel(false); setInfoSection("tema"); setTimeout(() => setShowInfoPanel(true), 0); setInfoSection("tema"); }}
                      >
                        <div className="w-9 h-9 rounded-xl bg-violet-500/10 flex items-center justify-center flex-shrink-0">
                          <Palette className="w-4 h-4 text-violet-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold">Sohbet Temasını Düzenle</p>
                          <p className="text-xs text-muted-foreground">Balon rengi ve arka plan</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      </button>
                      <div className="h-px bg-border/30 mx-4" />
                      <button
                        className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-muted/40 transition-colors text-left"
                        onClick={() => setInfoSection("anlar")}
                      >
                        <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                          <Bookmark className="w-4 h-4 text-amber-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold">Kayıtlı Anlar</p>
                          <p className="text-xs text-muted-foreground">{savedMsgsCache.length > 0 ? `${savedMsgsCache.length} an kayıtlı` : "Henüz kaydedilen an yok"}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      </button>
                      <div className="h-px bg-border/30 mx-4" />
                      <button
                        className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-muted/40 transition-colors text-left"
                        onClick={() => { setNameDraft(dmNames); setNameDialogOpen(true); }}
                      >
                        <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Pencil className="w-4 h-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold">Adlandır</p>
                          <p className="text-xs text-muted-foreground">Bu konuşmada birbirinizi farklı adlarla görün</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      </button>
                    </div>

                    {/* Bildirim / Sessize Al */}
                    <div className="rounded-2xl border border-border/40 overflow-hidden">
                      <button
                        className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-muted/40 transition-colors text-left"
                        onClick={() => { setShowInfoPanel(false); setMuteDialogId(otherUser.id); }}
                      >
                        <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center flex-shrink-0">
                          <BellOff className="w-4 h-4 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold">
                            {mutedMap.has(otherUser.id) && mutedMap.get(otherUser.id)! > Date.now() ? "Sessize Alındı" : "Sessize Al"}
                          </p>
                          <p className="text-xs text-muted-foreground">Bildirim ayarları</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      </button>
                    </div>

                    {/* Tehlikeli Bölge */}
                    <div className="rounded-2xl border border-destructive/20 overflow-hidden mt-2">
                      <button
                        type="button"
                        className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-destructive/5 transition-colors text-left"
                        onClick={() => toast({ title: "Engelleme yakında geliyor 🔒", duration: 2000 })}
                      >
                        <div className="w-9 h-9 rounded-xl bg-destructive/10 flex items-center justify-center flex-shrink-0">
                          <ShieldOff className="w-4 h-4 text-destructive" />
                        </div>
                        <p className="text-sm font-semibold text-destructive">Engelle</p>
                      </button>
                      <div className="h-px bg-destructive/10 mx-4" />
                      <button
                        type="button"
                        className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-destructive/5 transition-colors text-left"
                        onClick={async () => {
                          const reportedUserId = otherUser?.id;
                          if (!reportedUserId) {
                            toast({ title: "Kullanıcı bilgisi bulunamadı", duration: 2000 });
                            return;
                          }
                          setReportReason("Spam");
                          setReportDialogOpen(true);
                        }}
                      >
                        <div className="w-9 h-9 rounded-xl bg-destructive/10 flex items-center justify-center flex-shrink-0">
                          <Flag className="w-4 h-4 text-destructive" />
                        </div>
                        <p className="text-sm font-semibold text-destructive">Şikayet Et</p>
                      </button>
                    </div>
                  </div>
                )}

                {reportDialogOpen && otherUser && (
                  <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
                    <div role="dialog" aria-modal="true" aria-labelledby="dm-report-title" className="w-full max-w-sm rounded-2xl border border-border bg-background p-5 shadow-2xl">
                      <h2 id="dm-report-title" className="text-base font-bold">Şikayet gönder</h2>
                      <p className="mt-1 text-xs text-muted-foreground">@{otherUser.username} için bildirim nedeni</p>
                      <textarea value={reportReason} onChange={(event) => setReportReason(event.target.value)} placeholder="Şikayet nedenini yaz" maxLength={120} autoFocus className="mt-4 min-h-24 w-full resize-none rounded-xl border border-border bg-muted/30 p-3 text-sm outline-none focus:border-primary" />
                      <div className="mt-4 flex justify-end gap-2">
                        <button type="button" onClick={() => setReportDialogOpen(false)} className="rounded-lg border border-border px-3 py-2 text-sm">İptal</button>
                        <button type="button" disabled={reportSending || !reportReason.trim()} onClick={async () => {
                          setReportSending(true);
                          try {
                            const request = { method: "POST", credentials: "include" as const, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reportedUserId: otherUser.id, targetType: "dm", reason: reportReason.trim() }) };
                            let response = await fetch("/api/reports", request);
                            if (response.status === 404 || response.status >= 500) response = await fetch("/api/admin/reports", request);
                            const data = await response.json().catch(() => ({}));
                            if (response.ok) { setReportDialogOpen(false); toast({ title: "Şikayet moderasyon merkezine iletildi", duration: 2500 }); }
                            else toast({ title: "Şikayet gönderilemedi", description: data.error || "Lütfen tekrar dene.", duration: 2500 });
                          } catch { toast({ title: "Şikayet gönderilemedi", description: "Bağlantını kontrol edip tekrar dene.", duration: 2500 }); }
                          finally { setReportSending(false); }
                        }} className="rounded-lg bg-destructive px-3 py-2 text-sm font-semibold text-destructive-foreground disabled:opacity-50">{reportSending ? "Gönderiliyor..." : "Gönder"}</button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Tema ── */}
                {infoSection === "tema" && (
                  <div className="flex flex-col gap-5">
                    {/* Balon rengi */}
                    <div>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">Mesaj Balonu Rengi</p>
                      <div className="grid grid-cols-4 gap-2.5">
                        {BUBBLE_THEMES.map(t => (
                          <button
                            key={t.id}
                            onClick={() => saveDmTheme({ ...dmTheme, bubble: t.id })}
                            className="flex flex-col items-center gap-1.5 group"
                          >
                            <div
                              className="w-12 h-12 rounded-2xl border-2 transition-all flex items-center justify-center shadow-sm"
                              style={{
                                background: t.light,
                                borderColor: dmTheme.bubble === t.id ? t.dot : "transparent",
                                boxShadow: dmTheme.bubble === t.id ? `0 0 0 3px ${t.dot}44` : undefined,
                              }}
                            >
                              {dmTheme.bubble === t.id && (
                                <div className="w-2.5 h-2.5 rounded-full" style={{ background: t.dot }} />
                              )}
                            </div>
                            <span className="text-[10px] text-muted-foreground font-medium">{t.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Arka plan */}
                    <div>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">Sohbet Arka Planı</p>
                      <div className="flex flex-col gap-2">
                        {DM_BG_STYLES.map(s => (
                          <button
                            key={s.id}
                            onClick={() => saveDmTheme({ ...dmTheme, bgStyle: s.id })}
                            className="flex items-center gap-3 px-4 py-3 rounded-2xl border-2 transition-all hover:bg-muted/30 text-left"
                            style={{ borderColor: dmTheme.bgStyle === s.id ? "hsl(var(--primary))" : "hsl(var(--border) / 0.4)" }}
                          >
                            <div
                              className="w-10 h-10 rounded-xl border border-border/30 flex-shrink-0"
                              style={s.css as React.CSSProperties}
                            />
                            <span className="text-sm font-medium">{s.label}</span>
                            {dmTheme.bgStyle === s.id && (
                              <div className="ml-auto w-5 h-5 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                                <CheckCircle2 className="w-3.5 h-3.5 text-primary-foreground" />
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Kayıtlı Anlar ── */}
                {infoSection === "anlar" && (
                  <div>
                    {savedMsgsCache.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                        <div className="w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center">
                          <Bookmark className="w-7 h-7 text-amber-500/60" />
                        </div>
                        <p className="font-semibold text-sm">Henüz kayıtlı an yok</p>
                        <p className="text-xs text-muted-foreground/70 max-w-[200px]">
                          Bir mesaja uzun bas → <strong>Ana Kaydet</strong> ile özel anları buraya ekle
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <p className="text-xs text-muted-foreground font-medium mb-1">{savedMsgsCache.length} an kayıtlı</p>
                        {savedMsgsCache.map(m => {
                          const isMe = m.senderId === me?.id;
                          const preview = m.content
                            ? m.content.replace(/^__LOOP_REPLY__:[^\n]+\n/, "").replace(/^__[A-Z_]+__(:.*)?/, "📎 Medya içeriği").slice(0, 120)
                            : m.mediaUrl ? "📷 Görsel" : m.voiceUrl ? "🎤 Sesli mesaj" : "";
                          const timeStr = format(new Date(m.createdAt), "d MMM, HH:mm", { locale: tr });
                          return (
                            <div
                              key={m.id}
                              className="relative flex flex-col gap-1.5 px-4 py-3.5 rounded-2xl border border-border/40 bg-muted/20 hover:bg-muted/30 transition-colors"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-primary">{isMe ? "Sen" : otherUser.displayName}</span>
                                <span className="text-[10px] text-muted-foreground">{timeStr}</span>
                              </div>
                              <p className="text-[13px] text-foreground/90 leading-relaxed line-clamp-3">{preview}</p>
                              <button
                                className="absolute top-2.5 right-2.5 w-7 h-7 flex items-center justify-center rounded-full hover:bg-destructive/10 transition-colors"
                                onClick={() => toggleSaveMsg(m)}
                              >
                                <X className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* ── Ortak Medya ── */}
                {infoSection === "medya" && (
                  <div>
                    {messages.filter(m => m.mediaUrl).length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                          <ImageIcon className="w-7 h-7 text-muted-foreground/40" />
                        </div>
                        <p className="font-semibold text-sm">Paylaşılan medya yok</p>
                        <p className="text-xs text-muted-foreground/70">Bu sohbette henüz görsel paylaşılmadı</p>
                      </div>
                    ) : (
                      <div>
                        <p className="text-xs text-muted-foreground font-medium mb-3">{messages.filter(m => m.mediaUrl).length} görsel</p>
                        <div className="grid grid-cols-3 gap-1 rounded-2xl overflow-hidden">
                          {messages.filter(m => m.mediaUrl).map(m => (
                            <div key={m.id} className="aspect-square overflow-hidden bg-muted">
                              {m.mediaType === "video"
                                ? <video src={m.mediaUrl!} className="w-full h-full object-cover" />
                                : <img src={m.mediaUrl!} alt="Medya" className="w-full h-full object-cover" loading="lazy" />
                              }
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>
          </div>
        )}

      </AppLayout>
    );
  }

  // ── Conversation list view ─────────────────────────────────────────────────
  const totalUnread = conversations.reduce((s, c) => s + c.unreadCount, 0);
  const unreadCount = conversations.filter(c => c.unreadCount > 0).length;

  const filteredConvs = conversations
    .filter(c => {
      if (activeTab === "requests" || activeTab === "gruplar") return false;
      const id = c.user?.id ?? -1;
      if (hiddenIds.has(id)) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          c.user?.displayName?.toLowerCase().includes(q) ||
          c.user?.username?.toLowerCase().includes(q) ||
          c.lastMessage.content?.toLowerCase().includes(q)
        );
      }
      if (activeTab === "okunmamis") return c.unreadCount > 0;
      if (activeTab === "sabitlenen") return pinnedIds.has(id);
      return true;
    })
    .sort((a, b) => {
      if (activeTab !== "tumu") {
        const rank = (id: number) => pinnedIds.has(id) ? 0 : favMap.has(id) ? 1 : 2;
        return rank(a.user?.id ?? -1) - rank(b.user?.id ?? -1);
      }
      // Tümü: zaman sırasına göre
      return new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime();
    });

  const filteredGroups = groups.filter(g => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return g.name.toLowerCase().includes(q) ||
      g.members.some(m => m.displayName.toLowerCase().includes(q));
  });

  // Tümü sekmesinde gruplar + DM'ler zamana göre birleşik liste
  type TumuItem = { kind: "conv"; data: (typeof filteredConvs)[0]; time: number } | { kind: "group"; data: (typeof filteredGroups)[0]; time: number };
  const tumuItems: TumuItem[] = activeTab === "tumu" ? [
    ...filteredConvs.map(c => ({ kind: "conv" as const, data: c, time: new Date(c.lastMessage.createdAt).getTime() })),
    ...filteredGroups.map(g => ({ kind: "group" as const, data: g, time: g.lastMessage ? new Date(g.lastMessage.createdAt).getTime() : new Date(g.createdAt).getTime() })),
  ].sort((a, b) => b.time - a.time) : [];

  const TABS: { id: FilterTab; label: string; count?: number }[] = [
    { id: "tumu", label: "Tümü", count: totalUnread > 0 ? totalUnread : undefined },
    { id: "okunmamis", label: "Okunmamış", count: unreadCount > 0 ? unreadCount : undefined },
    { id: "requests", label: "İstekler", count: incomingMessageRequests.length > 0 ? incomingMessageRequests.length : undefined },
    { id: "gruplar", label: "Gruplar", count: groups.length > 0 ? groups.length : undefined },
    { id: "sabitlenen", label: "Sabitlenen" },
    { id: "arsivlenen", label: "Arşivlenen" },
  ];

  return (
    <AppLayout>
      <div className="flex flex-col h-full pb-20">
        {/* Search bar — sticky */}
        <div className="px-4 pt-4 pb-3 bg-background sticky top-0 z-10 border-b border-border/50">
          <div className="flex items-center gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Sohbet veya kullanıcı adı ara..."
                aria-label="Sohbet veya kullanıcı adı ara"
                className="w-full pl-9 pr-4 py-2.5 rounded-2xl bg-muted/60 border border-transparent focus:border-primary/30 focus:outline-none text-sm placeholder:text-muted-foreground transition-colors"
              />
            </div>
            <button className="w-10 h-10 flex items-center justify-center rounded-2xl bg-muted/60 text-muted-foreground hover:text-foreground flex-shrink-0 transition-colors">
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {/* ── Polaroid Kamera — filtre butonunun sağına taşındı ── */}
            <button
              onClick={openLoopViewer}
              className="relative flex-shrink-0 focus:outline-none"
              style={{ width: 40, height: 40, overflow: "visible" }}
            >
              {/* Polaroid fotoğraflar — butonun üstünden dışarıya çıkıyor */}
              <div
                className="absolute left-0 w-10"
                style={{
                  bottom: "100%",
                  height: unviewedPhotos.length > 0 ? 44 : 0,
                  transition: "height 0.3s",
                  overflow: "visible",
                }}
              >
                {unviewedPhotos.slice(0, 3).map((photo, i) => {
                  const rotations = [-14, 8, -5];
                  const translateY = [0, -6, -12];
                  const gradients = ["from-violet-400 to-purple-500", "from-pink-400 to-rose-500", "from-sky-400 to-blue-500"];
                  return (
                    <div
                      key={photo.id}
                      className="absolute bottom-0 left-0 right-0"
                      style={{
                        transform: `rotate(${rotations[i % 3]}deg) translateY(${translateY[i % 3]}px)`,
                        zIndex: 3 - i,
                      }}
                    >
                      <div className="bg-white shadow-lg rounded-[3px] p-0.5 pb-2.5 w-10">
                        {photo.mediaUrl ? (
                          photo.mediaType === "video" ? (
                            <video src={photo.mediaUrl.startsWith("/api/uploads/") ? photo.mediaUrl : photo.mediaUrl.startsWith("/uploads/") ? `/api${photo.mediaUrl}` : `/${photo.mediaUrl}`} muted playsInline preload="metadata" className="w-9 h-9 object-cover rounded-[2px]" />
                          ) : (
                            <img src={photo.mediaUrl.startsWith("/api/uploads/") ? photo.mediaUrl : photo.mediaUrl.startsWith("/uploads/") ? `/api${photo.mediaUrl}` : `/${photo.mediaUrl}`} alt="" className="w-9 h-9 object-cover rounded-[2px]" />
                          )
                        ) : (
                          <div className={`w-9 h-9 bg-gradient-to-br ${gradients[i % 3]} rounded-[2px] flex items-center justify-center`}>
                            <span className="text-white font-bold text-xs drop-shadow">{photo.sender?.displayName?.charAt(0) ?? "?"}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Kamera gövdesi */}
              <div className="absolute bottom-0 left-0 w-10 overflow-hidden rounded-t-xl" style={{ height: 28 }}>
                <div className="absolute inset-0 bg-zinc-800 rounded-t-xl" />
                <div className="absolute top-0 left-1.5 right-1.5 h-1.5 bg-zinc-700 rounded-t-sm" />
                <div className="absolute inset-0 flex items-center justify-center mt-2">
                  <div className="w-4 h-4 rounded-full bg-zinc-900 border-[1.5px] border-zinc-500 flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-zinc-700 border border-zinc-500/60" />
                  </div>
                </div>
                <div className="absolute top-2 right-1.5 w-1.5 h-1 bg-amber-300/80 rounded-full" />
              </div>

              {/* Okunmamış rozet */}
              {unviewedPhotos.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full text-[8px] font-bold text-primary-foreground flex items-center justify-center shadow-sm z-20">
                  {unviewedPhotos.length}
                </span>
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setLocation("/community")}
            className="mt-3 flex w-full items-center gap-3 overflow-hidden rounded-2xl border border-violet-300/40 bg-gradient-to-r from-violet-600 via-indigo-600 to-fuchsia-600 px-4 py-3 text-left text-white shadow-[0_8px_24px_rgba(109,40,217,0.2)] transition hover:brightness-110 active:scale-[0.99]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10">
              <Users className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-extrabold">Topluluk sunucuları</span>
              <span className="mt-0.5 block truncate text-[11px] text-white/70">Kanallarını ve rollerini yönet</span>
            </span>
            <span className="shrink-0 rounded-full bg-white/15 px-3 py-1.5 text-[11px] font-bold">Aç</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {(searchQuery.trim().length >= 2 && activeTab !== "arsivlenen") && (
            <section className="border-b border-border bg-background px-4 py-3">
              <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Kullanıcılar</h2>
              {userSearchLoading ? (
                <p className="py-3 text-center text-sm text-muted-foreground">Kullanıcılar aranıyor...</p>
              ) : userSearchError ? (
                <p role="alert" className="py-3 text-center text-sm text-destructive">{userSearchError}</p>
              ) : userSearchResults.length > 0 ? (
                <div className="space-y-1">
                  {userSearchResults.map(candidate => (
                    <button
                      key={candidate.id}
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setLocation(`/dm/${candidate.id}`);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-muted/70"
                    >
                      <Avatar data-story-user-id={candidate.id} className={`h-10 w-10 ${storyUserIds.has(candidate.id) ? "story-avatar-ring" : ""}`}>
                        <AvatarImage src={candidate.avatarUrl || ""} />
                        <AvatarFallback>{candidate.displayName?.charAt(0) || candidate.username.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-foreground">{candidate.displayName}</span>
                        <span className="block truncate text-xs text-muted-foreground">@{candidate.username}</span>
                      </span>
                      <MessageCircle className="h-4 w-4 shrink-0 text-primary" />
                    </button>
                  ))}
                </div>
              ) : !userSearchLoading ? (
                <p className="py-3 text-center text-sm text-muted-foreground">
                  {searchQuery.trim().length < 2 ? "Aramak için en az 2 karakter yaz." : "Eşleşen başka kullanıcı bulunamadı."}
                </p>
              ) : null}
            </section>
          )}

          {/* Friend profile cards — horizontal scroll, square card style */}
          <div className="dm-profile-strip relative overflow-hidden border-b border-slate-200/80 bg-white pb-4 pt-5 text-slate-900 shadow-[inset_0_-1px_0_rgba(148,163,184,0.16)]">
            <div className="pointer-events-none absolute -left-16 -top-20 h-44 w-44 rounded-full bg-violet-100/70 blur-3xl" />
            <div className="pointer-events-none absolute -right-16 bottom-0 h-40 w-40 rounded-full bg-sky-100/70 blur-3xl" />

            <div className="flex gap-3 px-4 overflow-x-auto hide-scrollbar pb-1">

              {/* ── My own card ── */}
              <div className="flex-shrink-0 flex flex-col items-center" style={{ width: 88 }}>
                {/* Bubble slot */}
                <div className="relative mb-1 flex h-[48px] w-full items-end">
                  <button onClick={openThought} className="w-full group text-left">
                    <ThoughtBubble text={thought || thoughtPlaceholder} isEmpty={!thought} color="primary" />
                  </button>
                  {/* Beni beğenenler — kalp avatarın sol köşesine bitişik */}
                  {myThoughtLikers.length > 0 && (
                    <div className="absolute bottom-0 left-[4px] flex items-center z-10 pointer-events-none">
                      <Heart className="w-2.5 h-2.5 fill-rose-500 text-rose-500 flex-shrink-0 z-10" style={{ marginRight: -4 }} />
                      {myThoughtLikers.slice(0, 3).map(l => (
                        <Avatar key={l.id} className="ring-1 ring-white flex-shrink-0" style={{ width: 13, height: 13 }}>
                          <AvatarImage src={l.avatarUrl || ""} />
                          <AvatarFallback className="bg-primary text-white text-[5px] font-bold">{l.displayName.charAt(0)}</AvatarFallback>
                        </Avatar>
                      ))}
                    </div>
                  )}
                </div>
                {/* Kart — kamera butonu relative sarmalında */}
                <div className="relative w-full">
                  <button onClick={openThought} className="dm-profile-card group relative w-full overflow-hidden rounded-[22px] border border-violet-200 bg-white pb-2 pt-2 text-slate-900 shadow-[0_8px_22px_rgba(124,58,237,0.14)] transition-all hover:-translate-y-1 hover:border-violet-400 active:scale-95 flex flex-col items-center gap-1">
                    <span className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-violet-600 to-fuchsia-400" />
                    <div className="relative">
                      <Avatar data-story-user-id={me?.id} className={`rounded-[18px] ring-2 ring-violet-300 ring-offset-2 ring-offset-white shadow-[0_8px_18px_rgba(124,58,237,0.2)] ${me?.id && storyUserIds.has(me.id) ? "story-avatar-ring" : ""}`} style={{ width: 56, height: 56, marginTop: 5 }}>
                        <AvatarImage src={me?.avatarUrl || ""} />
                        <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm">{me?.displayName?.charAt(0) ?? "?"}</AvatarFallback>
                      </Avatar>
                      <span className="absolute bottom-0.5 right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-card shadow-sm" />
                    </div>
                    <p className="text-[10px] font-bold text-slate-900">Sen</p>
                    <span className="text-[8px] font-medium text-slate-400">Kendi profilin</span>
                  </button>
                  <button
                    onClick={e => { e.stopPropagation(); setLoopShareOpen(true); }}
                      className="absolute -right-1.5 -top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-violet-600 shadow-[0_4px_12px_rgba(124,58,237,0.32)] transition-all hover:bg-violet-500 active:scale-90"
                  >
                    <Camera className="w-2.5 h-2.5 text-primary-foreground" />
                  </button>
                </div>
              </div>

              {conversations.map((c, idx) => {
                const isOnline = idx < 4;
                const friendThought = c.user?.thought;
                const fid = c.user?.id ?? -1;
                const likers = friendThoughtLikers.get(fid) ?? [];
                const iLiked = myLikes.has(fid);
                const palettes = [
                  { border: "border-violet-200 hover:border-violet-400", ring: "ring-violet-400/55", color: "violet" as const, glow: "rgba(139,92,246,.16)", band: "from-violet-500 to-indigo-400" },
                  { border: "border-pink-200 hover:border-pink-400",     ring: "ring-pink-400/55",   color: "pink" as const, glow: "rgba(236,72,153,.14)", band: "from-pink-500 to-rose-400" },
                  { border: "border-sky-200 hover:border-sky-400",       ring: "ring-sky-400/55",    color: "sky" as const, glow: "rgba(14,165,233,.14)", band: "from-sky-500 to-cyan-400" },
                  { border: "border-emerald-200 hover:border-emerald-400", ring: "ring-emerald-400/55", color: "emerald" as const, glow: "rgba(16,185,129,.14)", band: "from-emerald-500 to-teal-400" },
                  { border: "border-orange-200 hover:border-orange-400", ring: "ring-orange-400/55", color: "orange" as const, glow: "rgba(249,115,22,.14)", band: "from-orange-500 to-amber-400" },
                ];
                const p = palettes[idx % palettes.length];
                return (
                  <div key={fid} className="flex-shrink-0 flex flex-col items-center" style={{ width: 88 }}>
                    {/* Bubble slot — tıklanabilir + liker avatarları */}
                    <div className="relative mb-1 flex h-[48px] w-full items-end">
                      {friendThought ? (
                        <button
                          className="w-full text-left"
                          onClick={() => setThoughtSheet({ userId: fid, displayName: c.user?.displayName ?? "", thought: friendThought, avatarUrl: c.user?.avatarUrl ?? null })}
                        >
                          <ThoughtBubble text={friendThought} color={p.color} />
                        </button>
                      ) : null}
                      {/* Beğenenler — kalp avatarın sol köşesine bitişik */}
                      {likers.length > 0 && (
                        <div className="absolute bottom-0 left-[4px] flex items-center z-10 pointer-events-none">
                          <Heart className="w-2.5 h-2.5 fill-rose-500 text-rose-500 flex-shrink-0 z-10" style={{ marginRight: -4 }} />
                          {likers.slice(0, 3).map(l => (
                            <Avatar key={l.id} className="ring-1 ring-white flex-shrink-0" style={{ width: 13, height: 13 }}>
                              <AvatarImage src={l.avatarUrl || ""} />
                              <AvatarFallback className="bg-violet-500 text-white text-[5px] font-bold">{l.displayName.charAt(0)}</AvatarFallback>
                            </Avatar>
                          ))}
                        </div>
                      )}
                    </div>
                    {/* Kart */}
                    <button
                      onClick={() => setLocation(`/dm/${c.user?.id}`)}
                      className={`dm-profile-card group relative w-full overflow-hidden rounded-[22px] border bg-white pb-2 pt-2 text-slate-900 transition-all hover:-translate-y-1 active:scale-95 flex flex-col items-center gap-1 ${p.border}`}
                      style={{ boxShadow: `0 8px 22px ${p.glow}` }}
                    >
                      <span className={`absolute inset-x-0 top-0 h-2 bg-gradient-to-r ${p.band}`} />
                      <div className="relative">
                        <Avatar data-story-user-id={c.user?.id} className={`rounded-[18px] ring-2 ring-offset-2 ring-offset-white shadow-[0_6px_16px_rgba(15,23,42,0.1)] ${p.ring} ${c.user?.id && storyUserIds.has(c.user.id) ? "story-avatar-ring" : ""}`} style={{ width: 56, height: 56, marginTop: 5 }}>
                          <AvatarImage src={c.user?.avatarUrl || ""} />
                          <AvatarFallback className="bg-muted text-foreground font-bold text-sm">{c.user?.displayName?.charAt(0) ?? "?"}</AvatarFallback>
                        </Avatar>
                        {isOnline && <span className="absolute bottom-0.5 right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-card shadow-sm" />}
                        {c.unreadCount > 0 && (
                          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-primary rounded-full border-2 border-card text-[8px] font-bold text-primary-foreground flex items-center justify-center px-1 shadow-sm">
                            {c.unreadCount > 9 ? "9+" : c.unreadCount}
                          </span>
                        )}
                      </div>
                      <UserNameWithDecorations user={c.user} showLabel={false} className="w-full max-w-[84px] justify-center px-1 text-[10px] font-bold text-slate-900 [&>img]:h-3 [&>img]:w-3" />
                      <span className="text-[8px] font-medium text-slate-400">{isOnline ? "Şimdi aktif" : "DM kutusu"}</span>
                    </button>
                    {/* Beğen butonu — balon varsa balonun sağ alt köşesi */}
                    {friendThought && (
                      <button
                        className={`mt-1 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-semibold transition-colors ${iLiked ? "bg-rose-100 text-rose-500 dark:bg-rose-950" : "bg-muted/60 text-muted-foreground hover:bg-rose-50 hover:text-rose-400"}`}
                        onClick={() => toggleThoughtLike(fid)}
                      >
                        <Heart className={`w-2.5 h-2.5 ${iLiked ? "fill-rose-500 text-rose-500" : ""}`} />
                        {likers.length > 0 ? likers.length : ""}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Filter tabs — above conversation list */}
          <div className="flex gap-2 px-4 py-3 overflow-x-auto hide-scrollbar border-b border-border/40 bg-background/80">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap flex-shrink-0 transition-all ${
                  activeTab === tab.id
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
                {tab.count !== undefined && (
                  <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${
                    activeTab === tab.id ? "bg-white/20" : "bg-primary/10 text-primary"
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Gelen mesaj istekleri */}
          {activeTab === "requests" ? (
            <div className="space-y-3 p-4">
              {messageRequestsLoading && incomingMessageRequests.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">Mesaj istekleri yükleniyor...</p>
              ) : messageRequestError ? (
                <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-center">
                  <p role="alert" className="text-sm text-destructive">{messageRequestError}</p>
                  <Button variant="outline" size="sm" className="mt-3" onClick={() => void fetchIncomingMessageRequests()}>
                    Yeniden dene
                  </Button>
                </div>
              ) : incomingMessageRequests.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-16 text-center text-muted-foreground">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                    <MessageCircle className="h-8 w-8 text-primary/40" />
                  </div>
                  <p className="text-sm font-semibold">Bekleyen mesaj isteği yok</p>
                  <p className="text-xs">Yeni mesaj istekleri burada görünecek.</p>
                </div>
              ) : incomingMessageRequests.map(request => (
                <article key={request.id} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-11 w-11">
                      <AvatarImage src={request.avatarUrl || ""} />
                      <AvatarFallback>{request.displayName?.charAt(0) || request.username.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{request.displayName}</p>
                      <p className="truncate text-xs text-muted-foreground">@{request.username}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {formatDistanceToNow(new Date(request.createdAt), { locale: tr, addSuffix: true })}
                    </span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-muted/60 px-3 py-2.5 text-sm text-foreground">
                    {request.content}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Kabul ettiğinde mesaj sohbetine eklenir ve yanıt verebilirsin.
                  </p>
                  <div className="mt-3 flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={respondingRequestId !== null}
                      onClick={() => void respondToIncomingMessageRequest(request, "rejected")}
                    >
                      Reddet
                    </Button>
                    <Button
                      size="sm"
                      disabled={respondingRequestId !== null}
                      onClick={() => void respondToIncomingMessageRequest(request, "accepted")}
                    >
                      {respondingRequestId === request.id ? "İşleniyor..." : "Kabul et"}
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          ) : activeTab === "gruplar" ? (
            <div>
              {/* Yeni Grup butonu */}
              <div className="px-4 py-3 border-b border-border/30">
                <button
                  onClick={openGroupPanel}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-primary/10 hover:bg-primary/15 text-primary transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <Users className="w-5 h-5 text-primary" />
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-sm">Yeni Grup Oluştur</p>
                    <p className="text-xs text-primary/70">Arkadaşlarınla grup sohbeti başlat</p>
                  </div>
                </button>
              </div>
              {filteredGroups.length === 0 ? (
                <div className="flex flex-col items-center py-16 gap-3 text-muted-foreground px-4">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <Users className="w-8 h-8 text-primary/30" />
                  </div>
                  <p className="font-medium text-sm">Henüz grup yok</p>
                  <p className="text-xs text-center opacity-70">Yeni grup oluşturarak arkadaşlarınla sohbet et</p>
                </div>
              ) : (
                filteredGroups.map(g => (
                  <GroupRow key={g.id} g={g} onClick={() => setLocation(`/dm/group/${g.id}`)} />
                ))
              )}
            </div>
          ) : filteredConvs.length === 0 && filteredGroups.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-4 py-16 text-muted-foreground">
              {dmBanWarning && (
                <div role="alert" className="mb-2 w-full rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-center">
                  <p className="text-sm font-bold text-destructive">DM erişimi kısıtlandı</p>
                  <p className="mt-1 text-xs text-muted-foreground">{dmBanWarning}</p>
                </div>
              )}
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <MessageCircle className="w-8 h-8 text-primary/30" />
              </div>
              <p className="font-medium text-sm">
                {dmBanWarning ? "DM mesajlaşması kullanılamıyor" : searchQuery ? "Sonuç bulunamadı" : "Henüz mesajlaşma yok"}
              </p>
              <p className="text-xs text-center opacity-70">
                {dmBanWarning ? "Bu alan için uygulanan yasağın kaldırılmasını bekleyin." : searchQuery ? "Farklı bir arama dene" : "Bir kullanıcının profiline gidip mesaj gönder!"}
              </p>
            </div>
          ) : (
            <div>
              {/* Tümü: gruplar + DM'ler, zaman sırasına göre interleaved */}
              {activeTab === "tumu" ? (
                tumuItems.map((item, idx) => {
                  if (item.kind === "group") {
                    return <GroupRow key={`g-${item.data.id}`} g={item.data} onClick={() => setLocation(`/dm/group/${item.data.id}`)} />;
                  }
                  const c = item.data;
                  const uid = c.user?.id ?? 0;
                  const visibleName = conversationNames[uid]?.theirs || c.user?.displayName || "Bilinmiyor";
                  const time = formatMsgTime(c.lastMessage.createdAt);
                  const preview = lastMsgPreview(c.lastMessage);
                  const isOnline = idx < 4;
                  const isPinned = pinnedIds.has(uid);
                  const favEntry = favMap.get(uid);
                  const isFav = !!favEntry;
                  const favColor = favEntry?.color ?? DEFAULT_FAV.color;
                  const favGlow = favEntry?.glow ?? DEFAULT_FAV.glow;
                  const isMuted = !!mutedMap.get(uid) && mutedMap.get(uid)! > Date.now();
                  return (
                    <div
                      key={uid}
                      className={`relative flex items-center gap-3 px-4 py-3.5 transition-colors cursor-pointer ${isFav ? "mx-3 my-1.5 rounded-2xl overflow-hidden" : "border-b border-border/30 hover:bg-muted/40 active:bg-muted/60"}`}
                      style={isFav ? { boxShadow: `0 0 0 1.5px ${favColor}55, 0 0 18px ${favGlow}28, 0 4px 16px ${favGlow}14` } : undefined}
                      onClick={() => {
                        if (menuId !== null) { setMenuId(null); return; }
                        if (isSelecting) { toggleSelect(uid); return; }
                        setLocation(`/dm/${c.user?.id}`);
                      }}
                      onTouchStart={() => !isSelecting && startLongPress(uid)}
                      onTouchEnd={cancelLongPress}
                      onTouchMove={cancelLongPress}
                      onMouseDown={() => !isSelecting && startLongPress(uid)}
                      onMouseUp={cancelLongPress}
                      onMouseLeave={cancelLongPress}
                    >
                      {isFav && <div className="absolute inset-0 rounded-2xl pointer-events-none" style={{ background: `linear-gradient(135deg, ${favColor}0d 0%, transparent 60%, ${favColor}08 100%)` }} />}
                      {isFav && favEntry?.emoji && <div className="absolute top-1.5 right-10 z-10 flex h-7 w-7 items-center justify-center rounded-full" style={{ background: `${favColor}22`, boxShadow: `0 0 10px ${favGlow}99` }}><span className="text-[13px]">{favEntry.emoji}</span></div>}
                      {isFav && !favEntry?.emoji && <div className="absolute top-1.5 right-10 z-10 flex h-[22px] w-[22px] items-center justify-center rounded-full" style={{ background: `radial-gradient(circle at 40% 35%, ${favColor}cc, ${favColor}66)`, boxShadow: `0 0 8px ${favGlow}cc` }}><Heart className="h-2.5 w-2.5 fill-white text-white" /></div>}
                      {isSelecting && (
                        <div className="flex-shrink-0 mr-1">
                          {selectedIds.has(uid) ? <CheckCircle2 className="w-5 h-5 text-primary" /> : <Circle className="w-5 h-5 text-muted-foreground/50" />}
                        </div>
                      )}
                      <div className="relative flex-shrink-0"><Avatar data-story-user-id={c.user?.id} className={`border-2 border-background shadow-sm ${c.user?.id && storyUserIds.has(c.user.id) ? "story-avatar-ring" : ""}`} style={{ width: 52, height: 52, borderColor: isFav ? `${favColor}88` : "hsl(var(--background))" }}>
                        <AvatarImage src={c.user?.avatarUrl || ""} />
                        <AvatarFallback className="bg-gradient-to-br from-primary/20 to-violet-400/30 text-primary font-bold text-base">
                          {c.user?.displayName?.charAt(0) ?? "?"}
                        </AvatarFallback>
                      </Avatar>{isOnline && <span className="absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-background bg-green-500" />}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span style={isFav ? { color: favColor } : undefined}><UserNameWithDecorations user={c.user ? { ...c.user, displayName: visibleName } : null} showLabel={false} className="font-bold text-[15px] truncate" /></span>
                          {isPinned && <Pin className="h-3 w-3 flex-shrink-0 text-primary/60" />}
                          {isMuted && <BellOff className="h-3 w-3 flex-shrink-0 text-muted-foreground" />}
                          <span className="text-[11px] text-muted-foreground flex-shrink-0">{time}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm text-muted-foreground truncate">{preview}</p>
                          {c.unreadCount > 0 && !isMuted && (
                            <span className="min-w-[20px] h-5 px-1 rounded-full text-[10px] font-bold flex items-center justify-center bg-primary text-primary-foreground flex-shrink-0">
                              {c.unreadCount > 9 ? "9+" : c.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                      {/* Üç nokta menü */}
                      {!isSelecting && <button
                        className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full hover:bg-muted transition-colors -mr-1"
                        onMouseDown={e => e.stopPropagation()}
                        onTouchStart={e => e.stopPropagation()}
                        onClick={e => {
                          e.stopPropagation();
                          if (menuId === uid) { setMenuId(null); setMenuPos(null); return; }
                          const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
                          setMenuPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
                          setMenuId(uid);
                        }}
                      >
                        <MoreVertical className="w-4 h-4 text-muted-foreground" />
                      </button>}
                    </div>
                  );
                })
              ) : null}
              {filteredConvs.filter(() => activeTab !== "tumu").map((c, idx) => {
                const uid = c.user?.id ?? idx;
                const preview = lastMsgPreview(c.lastMessage);
                const isSpecial = isSpecialPreview(c.lastMessage);
                const isAudio = c.lastMessage.mediaType === "audio";
                const time = formatMsgTime(c.lastMessage.createdAt);
                const isOnline = idx < 3;
                const isPinned = pinnedIds.has(uid);
                const favEntry = favMap.get(uid);
                const isFav = !!favEntry;
                const favColor = favEntry?.color ?? DEFAULT_FAV.color;
                const favGlow  = favEntry?.glow  ?? DEFAULT_FAV.glow;
                const mutedUntil = mutedMap.get(uid);
                const isMuted = !!mutedUntil && mutedUntil > Date.now();
                const isSelected = selectedIds.has(uid);
                const visibleName = conversationNames[uid]?.theirs || c.user?.displayName || "Bilinmiyor";

                return (
                  <div
                    key={uid}
                    className={`relative transition-all duration-300 ${isFav ? "mx-3 my-1.5 rounded-2xl overflow-hidden" : "border-b border-border/30 last:border-0"}`}
                    style={isFav ? {
                      boxShadow: `0 0 0 1.5px ${favColor}55, 0 0 18px ${favGlow}28, 0 4px 16px ${favGlow}14`,
                    } : undefined}
                  >
                    {/* Favori neon arka plan */}
                    {isFav && (
                      <div
                        className="absolute inset-0 rounded-2xl pointer-events-none"
                        style={{ background: `linear-gradient(135deg, ${favColor}0d 0%, transparent 60%, ${favColor}08 100%)` }}
                      />
                    )}

                    {/* Favori emoji rozeti */}
                    {isFav && favEntry?.emoji && (
                      <div
                        className="absolute top-1.5 right-10 z-10 flex items-center justify-center"
                        style={{ width: 28, height: 28 }}
                      >
                        {/* Dış parlama halkası */}
                        <div
                          className="absolute inset-0 rounded-full animate-pulse"
                          style={{ boxShadow: `0 0 10px ${favGlow}cc, 0 0 20px ${favGlow}55`, background: `${favColor}22` }}
                        />
                        {/* İç zemin */}
                        <div
                          className="absolute inset-[3px] rounded-full"
                          style={{ background: `radial-gradient(circle at 40% 35%, ${favColor}88, ${favColor}33)`, backdropFilter: "blur(4px)" }}
                        />
                        {/* Emoji */}
                        <span className="relative z-10 text-[13px] leading-none select-none drop-shadow-sm">{favEntry.emoji}</span>
                      </div>
                    )}
                    {/* Emoji olmayan favori: neon kalp rozeti */}
                    {isFav && !favEntry?.emoji && (
                      <div
                        className="absolute top-1.5 right-10 z-10 w-[22px] h-[22px] rounded-full flex items-center justify-center"
                        style={{ background: `radial-gradient(circle at 40% 35%, ${favColor}cc, ${favColor}66)`, boxShadow: `0 0 8px ${favGlow}cc` }}
                      >
                        <Heart className="w-2.5 h-2.5 text-white fill-white" />
                      </div>
                    )}

                    {/* Kart içeriği */}
                    <div
                      className={`w-full flex items-center gap-3 px-4 py-3.5 transition-colors text-left select-none ${isSelected ? "bg-primary/8" : "hover:bg-white/[0.03] active:bg-white/[0.06]"} ${isSelecting ? "cursor-pointer" : ""}`}
                      onClick={() => {
                        if (menuId !== null) { setMenuId(null); return; }
                        if (isSelecting) { toggleSelect(uid); return; }
                        setLocation(`/dm/${c.user?.id}`);
                      }}
                      onTouchStart={() => !isSelecting && startLongPress(uid)}
                      onTouchEnd={cancelLongPress}
                      onTouchMove={cancelLongPress}
                      onMouseDown={() => !isSelecting && startLongPress(uid)}
                      onMouseUp={cancelLongPress}
                      onMouseLeave={cancelLongPress}
                    >
                      {/* Seçim checkbox */}
                      {isSelecting && (
                        <div className="flex-shrink-0 mr-1">
                          {isSelected
                            ? <CheckCircle2 className="w-5 h-5 text-primary" />
                            : <Circle className="w-5 h-5 text-muted-foreground/50" />}
                        </div>
                      )}

                      {/* Avatar */}
                      <div className="relative flex-shrink-0">
                        <Avatar
                          data-story-user-id={c.user?.id}
                          className={`shadow-sm border-2 ${c.user?.id && storyUserIds.has(c.user.id) ? "story-avatar-ring" : ""}`}
                          style={{ width: 52, height: 52, borderColor: isFav ? `${favColor}88` : "hsl(var(--background))" }}
                        >
                          <AvatarImage src={c.user?.avatarUrl || ""} />
                          <AvatarFallback className="font-bold text-base bg-gradient-to-br from-primary/20 to-violet-400/30 text-primary">
                            {c.user?.displayName?.charAt(0) ?? "?"}
                          </AvatarFallback>
                        </Avatar>
                        {isOnline && (
                          <span className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                        )}
                      </div>

                      {/* İçerik */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="font-bold text-[15px] truncate"
                              style={isFav ? { color: favColor } : undefined}
                            >
                              {visibleName}
                            </span>
                            {isPinned && <Pin className="w-3 h-3 text-primary/60 flex-shrink-0" />}
                            {isMuted && <BellOff className="w-3 h-3 text-muted-foreground flex-shrink-0" />}
                          </div>
                          <span
                            className="text-[11px] flex-shrink-0"
                            style={isFav ? { color: `${favColor}bb` } : { color: "hsl(var(--muted-foreground))" }}
                          >{time}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <p className={`text-sm truncate ${c.unreadCount > 0 ? "font-medium text-foreground" : isSpecial ? "text-muted-foreground italic" : "text-muted-foreground"}`}>
                            {preview}
                          </p>
                          <div className="flex-shrink-0 flex items-center gap-1.5">
                            {c.unreadCount > 0 && !isMuted && (
                              <span
                                className="min-w-[20px] h-5 px-1 rounded-full text-[10px] font-bold flex items-center justify-center text-white"
                                style={isFav
                                  ? { background: `linear-gradient(135deg, ${favColor}, ${favColor}bb)`, boxShadow: `0 0 8px ${favGlow}88` }
                                  : { background: "hsl(var(--primary))", color: "hsl(var(--primary-foreground))" }
                                }
                              >
                                {c.unreadCount > 9 ? "9+" : c.unreadCount}
                              </span>
                            )}
                            {isAudio && <Mic className="w-3.5 h-3.5 text-muted-foreground" />}
                          </div>
                        </div>
                      </div>

                      {/* Üç nokta butonu */}
                      {!isSelecting && (
                        <button
                          className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full transition-colors -mr-1 hover:bg-muted/60"
                          onMouseDown={e => e.stopPropagation()}
                          onTouchStart={e => e.stopPropagation()}
                          onClick={e => {
                            e.stopPropagation();
                            if (menuId === uid) { setMenuId(null); setMenuPos(null); return; }
                            const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
                            setMenuPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
                            setMenuId(uid);
                          }}
                        >
                          <MoreVertical className="w-4 h-4 text-muted-foreground" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Fixed açılır menü (liste overflow'undan kaçmak için dışarıda) */}
          {menuId !== null && menuPos !== null && (() => {
            const uid = menuId;
            const isPinned = pinnedIds.has(uid);
            const isFav    = favMap.has(uid);
            const mutedUntil = mutedMap.get(uid);
            const isMuted  = !!mutedUntil && mutedUntil > Date.now();
            return (
              <div
                className="fixed z-50 bg-card border border-border rounded-2xl shadow-2xl overflow-hidden min-w-[200px]"
                style={{ top: menuPos.top, right: menuPos.right }}
              >
                <button
                  className="w-full flex items-center gap-2.5 px-4 py-3.5 text-sm hover:bg-muted/60 transition-colors text-left"
                  onClick={() => togglePin(uid)}
                >
                  <Pin className="w-4 h-4 text-primary" />
                  {isPinned ? "Sabitlemeyi kaldır" : "Sabitle"}
                </button>
                <button
                  className="w-full flex items-center gap-2.5 px-4 py-3.5 text-sm hover:bg-muted/60 transition-colors text-left border-t border-border/40"
                  onClick={() => {
                    if (isFav) { removeFav(uid); }
                    else { setMenuId(null); setMenuPos(null); setFavEmojiDialogId(uid); }
                  }}
                >
                  <Heart className={`w-4 h-4 ${isFav ? "text-rose-400 fill-rose-400" : "text-rose-400"}`} />
                  {isFav ? "Favoriden çıkar" : "Favori ekle"}
                </button>
                <button
                  className="w-full flex items-center gap-2.5 px-4 py-3.5 text-sm hover:bg-muted/60 transition-colors text-left border-t border-border/40"
                  onClick={() => { setMuteDialogId(uid); setMenuId(null); setMenuPos(null); }}
                >
                  <BellOff className="w-4 h-4 text-muted-foreground" />
                  {isMuted ? "Sesi aç" : "Sessize al"}
                </button>
                <button
                  className="w-full flex items-center gap-2.5 px-4 py-3.5 text-sm hover:bg-muted/60 transition-colors text-left border-t border-border/40 text-destructive"
                  onClick={() => hideConvs(new Set([uid]))}
                >
                  <Trash2 className="w-4 h-4" />
                  Sohbeti temizle
                </button>
              </div>
            );
          })()}

          {/* ── Favori Emoji Seçici Dialog ── */}
          {favEmojiDialogId !== null && (
            <div className="fixed inset-0 z-[60] flex flex-col justify-end">
              <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={() => setFavEmojiDialogId(null)}
              />
              <div className="relative flex max-h-[92vh] flex-col overflow-hidden bg-card rounded-t-3xl shadow-2xl px-5 pt-5 pb-10 animate-in slide-in-from-bottom-4">
                {/* Tutamaç */}
                <div className="w-10 h-1 rounded-full bg-border mx-auto mb-5" />

                {/* Başlık */}
                <div className="flex items-center gap-3 mb-1">
                  <div className="w-10 h-10 rounded-2xl bg-rose-500/10 flex items-center justify-center flex-shrink-0">
                    <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
                  </div>
                  <div>
                    <p className="font-bold text-base leading-tight">Favori Ekle</p>
                    <p className="text-xs text-muted-foreground">Bir emoji seç (isteğe bağlı)</p>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground/70 mb-5 ml-[52px]">
                  Seçtiğin emoji bu kişiyi yansıtır ve kart çerçevesi o emojinin rengine göre parlar.
                </p>

                {/* Emoji grid */}
                <div className="mb-5 min-h-0 overflow-y-auto overscroll-contain pr-1">
                  <div className="grid grid-cols-4 gap-3">
                  {FAV_EMOJIS.map(({ emoji, color, glow, label }) => (
                    <button
                      key={emoji}
                      aria-label={label}
                      className="relative flex flex-col items-center gap-1.5 py-3 rounded-2xl transition-all active:scale-95 group"
                      style={{ background: `${color}14` }}
                      onClick={() => addFav(favEmojiDialogId, { emoji, color, glow })}
                    >
                      {/* Dış parlama halkası */}
                      <div
                        className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 group-active:opacity-100 transition-opacity"
                        style={{ boxShadow: `0 0 0 1.5px ${color}88, 0 0 14px ${glow}44` }}
                      />
                      {/* Emoji kabı */}
                      <div
                        className="relative w-12 h-12 rounded-xl flex items-center justify-center"
                        style={{
                          background: `radial-gradient(circle at 38% 32%, ${color}55, ${color}22)`,
                          boxShadow: `0 0 12px ${glow}55, inset 0 1px 0 ${color}44`,
                        }}
                      >
                        {/* İnce iç halka */}
                        <div
                          className="absolute inset-0 rounded-xl"
                          style={{ boxShadow: `inset 0 0 0 1px ${color}44` }}
                        />
                        <span className="text-2xl leading-none select-none drop-shadow">{emoji}</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground font-medium truncate w-full text-center px-1">{label}</span>
                    </button>
                  ))}
                  </div>
                </div>

                {/* Emojisiz favori / vazgeç */}
                <div className="flex gap-2">
                  <button
                    className="flex-1 py-3 rounded-2xl text-sm font-semibold border border-border/60 text-muted-foreground hover:bg-muted/40 transition-colors"
                    onClick={() => setFavEmojiDialogId(null)}
                  >
                    Vazgeç
                  </button>
                  <button
                    className="flex-1 py-3 rounded-2xl text-sm font-semibold bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 transition-colors"
                    onClick={() => addFav(favEmojiDialogId, DEFAULT_FAV)}
                  >
                    Emojisiz Ekle
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Çoklu seçim alt çubuğu — nav barının üstünde (bottom-16 = 64px) */}
          {isSelecting && (
            <div className="fixed bottom-16 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-border px-4 py-3 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <button
                  className="text-sm text-muted-foreground font-medium px-2 py-1"
                  onClick={() => { setIsSelecting(false); setSelectedIds(new Set()); }}
                >
                  İptal
                </button>
                <span className="text-sm font-semibold text-foreground">
                  {selectedIds.size} kişi seçildi
                </span>
                <button
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-destructive text-destructive-foreground text-sm font-semibold disabled:opacity-40"
                  disabled={selectedIds.size === 0}
                  onClick={() => hideConvs(selectedIds)}
                >
                  <Trash2 className="w-4 h-4" />
                  Temizle
                </button>
              </div>
              {/* Grup sohbeti butonu — en az 2 kişi seçilince görünür */}
              {selectedIds.size >= 2 && (
                <button
                  className="mt-2 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
                  onClick={() => {
                    openGroupPanel();
                    setIsSelecting(false);
                    setSelectedIds(new Set());
                  }}
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  Grup Sohbeti Oluştur ({selectedIds.size} kişi)
                </button>
              )}
            </div>
          )}

          {/* ── Yeni Grup Oluştur Bottom Sheet ── */}
          {newGroupOpen && (
            <div className="fixed inset-0 z-[55] flex flex-col justify-end">
              <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={closeGroupPanel} />
              <div className="relative bg-card rounded-t-3xl shadow-2xl px-5 pt-5 pb-10 animate-in slide-in-from-bottom-4 max-h-[85vh] flex flex-col">
                <div className="w-10 h-1 rounded-full bg-border mx-auto mb-4 flex-shrink-0" />
                <div className="flex items-center gap-2.5 mb-4 flex-shrink-0">
                  <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Users className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-bold text-base leading-tight">Yeni Grup Oluştur</p>
                    <p className="text-xs text-muted-foreground">Arkadaşlarınla grup sohbeti başlat</p>
                  </div>
                </div>

                {/* Grup adı */}
                <input
                  value={newGroupName}
                  onChange={e => setNewGroupName(e.target.value)}
                  placeholder="Grup adı…"
                  maxLength={50}
                  className="w-full px-4 py-3 rounded-2xl bg-muted/60 border border-transparent focus:border-primary/30 focus:outline-none text-sm mb-3 flex-shrink-0"
                />

                {/* Seçilen üyeler — chips */}
                {newGroupSelectedUsers.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pb-2 mb-2 flex-shrink-0 hide-scrollbar">
                    {newGroupSelectedUsers.map(u => (
                      <button
                        key={u.id}
                        onClick={() => toggleGroupMember(u)}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-primary/15 text-primary text-xs font-semibold flex-shrink-0"
                      >
                        {u.displayName}
                        <span className="text-[10px] opacity-70">✕</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Üye seçimi başlığı */}
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex-shrink-0">
                  Üye Ara & Seç
                </p>

                {/* Arama kutusu */}
                <div className="relative mb-2 flex-shrink-0">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    value={groupMemberSearch}
                    onChange={e => searchGroupMembers(e.target.value)}
                    placeholder="İsim veya kullanıcı adı ara…"
                    autoComplete="off"
                    className="w-full pl-9 pr-4 py-2.5 rounded-2xl bg-muted/60 border border-transparent focus:border-primary/30 focus:outline-none text-sm"
                  />
                </div>

                {/* Kullanıcı listesi */}
                <div className="flex-1 overflow-y-auto min-h-0 mb-4">
                  {groupSearchLoading ? (
                    <p className="text-sm text-muted-foreground text-center py-4">Aranıyor…</p>
                  ) : !groupMemberSearch.trim() ? (
                    /* Mevcut konuşmalar veya hint */
                    conversations.length > 0 ? (
                      <div className="space-y-0.5">
                        {conversations.map(c => {
                          if (!c.user) return null;
                          const isSelected = newGroupMemberIds.has(c.user.id);
                          return (
                            <button key={c.user.id} onClick={() => toggleGroupMember(c.user)}
                              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-colors text-left ${isSelected ? "bg-primary/10 border border-primary/20" : "hover:bg-muted/60"}`}
                            >
                              <Avatar style={{ width: 38, height: 38 }}>
                                <AvatarImage src={c.user.avatarUrl || ""} />
                                <AvatarFallback className="bg-muted text-foreground font-bold text-sm">{c.user.displayName.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <UserNameWithDecorations user={c.user} className="font-semibold text-sm truncate" />
                                <p className="text-xs text-muted-foreground truncate">@{c.user.username}</p>
                              </div>
                              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${isSelected ? "bg-primary border-primary" : "border-border"}`}>
                                {isSelected && <span className="text-primary-foreground text-[10px] font-bold">✓</span>}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <p className="text-sm text-muted-foreground">Üye eklemek için yukarıdan ara</p>
                        <p className="text-xs text-muted-foreground/60 mt-1">Herhangi bir kullanıcıyı arayabilirsin</p>
                      </div>
                    )
                  ) : groupSearchResults.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-6">Kullanıcı bulunamadı</p>
                  ) : (
                    <div className="space-y-0.5">
                      {groupSearchResults.map(u => {
                        const isSelected = newGroupMemberIds.has(u.id);
                        return (
                          <button key={u.id} onClick={() => toggleGroupMember(u)}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-colors text-left ${isSelected ? "bg-primary/10 border border-primary/20" : "hover:bg-muted/60"}`}
                          >
                            <Avatar style={{ width: 38, height: 38 }}>
                              <AvatarImage src={u.avatarUrl || ""} />
                              <AvatarFallback className="bg-muted text-foreground font-bold text-sm">{u.displayName?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-sm truncate">{u.displayName}</p>
                              <p className="text-xs text-muted-foreground truncate">@{u.username}</p>
                            </div>
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${isSelected ? "bg-primary border-primary" : "border-border"}`}>
                              {isSelected && <span className="text-primary-foreground text-[10px] font-bold">✓</span>}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex gap-3 flex-shrink-0">
                  <button className="flex-1 py-3 rounded-2xl border border-border text-sm font-semibold hover:bg-muted transition-colors" onClick={closeGroupPanel}>
                    İptal
                  </button>
                  <button
                    onClick={handleCreateGroup}
                    disabled={!newGroupName.trim() || newGroupMemberIds.size === 0 || creatingGroup}
                    className="flex-1 py-3 rounded-2xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-40 hover:bg-primary/90 transition-colors"
                  >
                    {creatingGroup ? "Oluşturuluyor…" : newGroupMemberIds.size > 0 ? `Grup Oluştur (${newGroupMemberIds.size} üye)` : "Grup Oluştur"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Sessize al süresi seçici */}
          {muteDialogId !== null && (
            <div className="fixed inset-0 z-50 flex items-end justify-center">
              <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMuteDialogId(null)} />
              <div className="relative w-full max-w-sm bg-card rounded-t-3xl shadow-2xl px-4 pt-5 pb-10">
                <div className="w-10 h-1 rounded-full bg-border mx-auto mb-5" />
                <p className="text-base font-bold text-center mb-4">Sessiz Süresi</p>
                {[
                  { label: "1 saat",  hours: 1 },
                  { label: "8 saat",  hours: 8 },
                  { label: "24 saat", hours: 24 },
                  { label: "1 hafta", hours: 168 },
                ].map(opt => (
                  <button
                    key={opt.hours}
                    className="w-full py-3.5 text-sm font-semibold text-center rounded-2xl hover:bg-muted/60 transition-colors border-b border-border/30 last:border-0"
                    onClick={() => muteFor(muteDialogId, opt.hours)}
                  >
                    {opt.label}
                  </button>
                ))}
                <button
                  className="w-full mt-3 py-3 text-sm text-muted-foreground font-medium"
                  onClick={() => setMuteDialogId(null)}
                >
                  İptal
                </button>
              </div>
            </div>
          )}

          {/* Menü kapatma backdrop */}
          {menuId !== null && (
            <div className="fixed inset-0 z-40" onClick={() => { setMenuId(null); setMenuPos(null); }} />
          )}
        </div>

        {/* ── Loop Anlık Fotoğraf Görüntüleyici ── */}
        {loopViewerOpen && (() => {
          const photo = unviewedPhotos[loopViewIdx];
          if (!photo) return null;
          const minAgo = Math.max(0, Math.round((Date.now() - new Date(photo.createdAt).getTime()) / 60000));
          return (
            <div className="fixed inset-0 z-[60] flex flex-col bg-black/95 backdrop-blur-md">
              {/* Üst bar */}
              <div className="flex items-center justify-between px-4 pt-10 pb-3">
                <div className="flex items-center gap-2">
                  <Avatar style={{ width: 28, height: 28 }}>
                    <AvatarImage src={photo.sender?.avatarUrl || ""} />
                    <AvatarFallback className="bg-violet-600 text-white text-[10px] font-bold">
                      {photo.sender?.displayName?.charAt(0) ?? "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-white text-xs font-semibold leading-tight">{photo.sender?.displayName ?? "Biri"}</p>
                    <p className="text-white/50 text-[10px]">{minAgo < 1 ? "Az önce" : `${minAgo} dk önce`}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  {unviewedPhotos.map((_, i) => (
                    <div key={i} className={`h-1 w-6 rounded-full ${i === loopViewIdx ? "bg-white" : "bg-white/30"}`} />
                  ))}
                </div>
                {photo.sender?.id === me?.id && (
                  <button type="button" onClick={() => void toggleInstantShareArchive(photo)} aria-label={photo.archived ? "Arşivden çıkar" : "Arşivle"} className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20">
                    <Archive className={`h-4 w-4 ${photo.archived ? "fill-current" : ""}`} />
                  </button>
                )}
              </div>

              {/* Polaroid fotoğraf */}
              <div className="flex-1 flex items-center justify-center px-8">
                <div className="bg-white rounded-sm shadow-2xl p-3 pb-10 w-full max-w-xs" style={{ transform: "rotate(-1.5deg)" }}>
                  {photo.mediaUrl ? (
                    photo.mediaType === "video" ? (
                      <video src={photo.mediaUrl.startsWith("/api/uploads/") ? photo.mediaUrl : photo.mediaUrl.startsWith("/uploads/") ? `/api${photo.mediaUrl}` : `/${photo.mediaUrl}`} autoPlay muted playsInline controls className="w-full aspect-square object-cover rounded-[2px]" />
                    ) : (
                      <img src={photo.mediaUrl.startsWith("/api/uploads/") ? photo.mediaUrl : photo.mediaUrl.startsWith("/uploads/") ? `/api${photo.mediaUrl}` : `/${photo.mediaUrl}`} alt="" className="w-full aspect-square object-cover rounded-[2px]" />
                    )
                  ) : (
                    <div className="w-full aspect-square bg-gradient-to-br from-violet-400 to-fuchsia-500 rounded-[2px] flex items-center justify-center">
                      <span className="text-white font-bold text-5xl drop-shadow-lg">
                        {photo.sender?.displayName?.charAt(0) ?? "?"}
                      </span>
                    </div>
                  )}
                  {/* Daha önce gelen tepkiler */}
                  {loopViewDetail && loopViewDetail.reactions.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2 justify-center">
                      {loopViewDetail.reactions.map((r, i) => (
                        <span key={i} className="text-lg">{r.emoji}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Alt — tepki + yanıt */}
              <div className="px-4 pb-10 space-y-3" onClick={e => e.stopPropagation()}>
                {/* Emoji tepki row */}
                <div className="flex justify-center gap-3">
                  {["❤️","😂","😮","🔥","👏"].map(emoji => (
                    <button
                      key={emoji}
                      className="text-2xl active:scale-125 transition-transform"
                      onClick={() => sendLoopReact(emoji)}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                {/* Yanıt yazma */}
                <div className="flex gap-2">
                  <input
                    value={loopViewReply}
                    onChange={e => setLoopViewReply(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") sendLoopReply(); }}
                    placeholder="Yanıtla…"
                    className="flex-1 px-4 py-2.5 rounded-2xl bg-white/10 text-white placeholder:text-white/40 text-sm focus:outline-none focus:ring-1 focus:ring-white/30"
                  />
                  <button
                    onClick={sendLoopReply}
                    disabled={!loopViewReply.trim()}
                    className="w-10 h-10 rounded-2xl bg-primary flex items-center justify-center disabled:opacity-40"
                  >
                    <Send className="w-4 h-4 text-white" />
                  </button>
                </div>
                {/* İlerle butonu */}
                <button
                  className="w-full py-2.5 rounded-2xl bg-white/10 text-white/80 text-sm font-semibold"
                  onClick={markAndAdvance}
                >
                  {loopViewIdx < unviewedPhotos.length - 1 ? "Sonraki →" : "Kapat"}
                </button>
              </div>
            </div>
          );
        })()}

        {storyMentionPreview && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4" onClick={() => setStoryMentionPreview(null)}>
            <button type="button" onClick={() => setStoryMentionPreview(null)} aria-label="Hikayeyi kapat" className="absolute right-4 top-8 z-10 rounded-full bg-white/10 p-2 text-white"><X className="h-5 w-5" /></button>
            {storyMentionPreview.type === "video" ? (
              <video src={storyMentionPreview.url} controls autoPlay playsInline className="max-h-full max-w-full object-contain" onClick={(event) => event.stopPropagation()} />
            ) : (
              <img src={storyMentionPreview.url} alt="Etiketlenen hikaye" className="max-h-full max-w-full object-contain" onClick={(event) => event.stopPropagation()} />
            )}
          </div>
        )}

        {/* ── Loop Anlık Paylaş Bottom Sheet ── */}
        {loopShareOpen && (
          <div className="fixed inset-0 z-[60] flex flex-col justify-end">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => { setLoopShareOpen(false); setLoopSharePreview(null); setLoopShareFile(null); }} />
            <div className="relative bg-card rounded-t-3xl shadow-2xl px-5 pt-5 pb-10 animate-in slide-in-from-bottom-4">
              <div className="w-10 h-1 rounded-full bg-border mx-auto mb-5" />
              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <Camera className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-bold text-base leading-tight">DM anlık paylaşımı</p>
                  <p className="text-xs text-muted-foreground">Sohbet alanında paylaşılır; Loops akışına eklenmez</p>
                </div>
              </div>

              {loopSharePreview ? (
                <div className="flex flex-col items-center gap-4 mb-5">
                  <div className="bg-white rounded-sm shadow-xl p-3 pb-10 w-52" style={{ transform: "rotate(-1.5deg)" }}>
                    <img src={loopSharePreview} alt="Preview" className="w-full aspect-square object-cover rounded-[2px]" />
                  </div>
                  <button className="text-xs text-muted-foreground underline underline-offset-2"
                    onClick={() => { setLoopSharePreview(null); setLoopShareFile(null); loopCamRef.current?.click(); }}>
                    Başka fotoğraf seç
                  </button>
                </div>
              ) : (
                <button
                  className="w-full h-36 rounded-2xl border-2 border-dashed border-border hover:border-primary/40 bg-muted/30 flex flex-col items-center justify-center gap-2 mb-5 transition-colors"
                  onClick={() => loopCamRef.current?.click()}
                >
                  <Camera className="w-8 h-8 text-muted-foreground/50" />
                  <span className="text-sm text-muted-foreground">Fotoğraf seç veya çek</span>
                </button>
              )}

              <input ref={loopCamRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleLoopShareFile} />

              <div className="flex gap-3">
                <button className="flex-1 py-3 rounded-2xl border border-border text-sm font-semibold hover:bg-muted transition-colors"
                  onClick={() => { setLoopShareOpen(false); setLoopSharePreview(null); setLoopShareFile(null); }}>
                  İptal
                </button>
                <button
                  disabled={!loopShareFile || loopSharing}
                  className="flex-1 py-3 rounded-2xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-40 hover:bg-primary/90 transition-colors"
                  onClick={submitLoopShare}
                >
                  {loopSharing ? "Paylaşılıyor…" : "Paylaş ✨"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Düşünce Balonu Yanıt / Beğeni Sheet ── */}
        {thoughtSheet && (
          <div className="fixed inset-0 z-[60] flex flex-col justify-end">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => { setThoughtSheet(null); setThoughtReply(""); }} />
            <div className="relative bg-card rounded-t-3xl shadow-2xl px-5 pt-5 pb-10 animate-in slide-in-from-bottom-4">
              <div className="w-10 h-1 rounded-full bg-border mx-auto mb-4" />

              {/* Kimin düşüncesi */}
              <div className="flex items-center gap-2.5 mb-4">
                <Avatar className="ring-2 ring-primary/20" style={{ width: 36, height: 36 }}>
                  <AvatarImage src={thoughtSheet.avatarUrl || ""} />
                  <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm">
                    {thoughtSheet.displayName.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold leading-tight">{thoughtSheet.displayName}</p>
                  <p className="text-xs text-muted-foreground italic truncate">"{thoughtSheet.thought}"</p>
                </div>
                {/* Beğen butonu */}
                <button
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-semibold transition-all ${
                    myLikes.has(thoughtSheet.userId)
                      ? "bg-rose-100 text-rose-500 dark:bg-rose-950"
                      : "bg-muted text-muted-foreground hover:bg-rose-50 hover:text-rose-400"
                  }`}
                  onClick={() => toggleThoughtLike(thoughtSheet.userId)}
                >
                  <Heart className={`w-4 h-4 ${myLikes.has(thoughtSheet.userId) ? "fill-rose-500 text-rose-500" : ""}`} />
                  {myLikes.has(thoughtSheet.userId) ? "Beğenildi" : "Beğen"}
                </button>
              </div>

              {/* Beğenenler listesi */}
              {(friendThoughtLikers.get(thoughtSheet.userId) ?? []).length > 0 && (
                <div className="flex items-center gap-1.5 mb-4 flex-wrap">
                  <p className="text-xs text-muted-foreground">Beğenenler:</p>
                  {(friendThoughtLikers.get(thoughtSheet.userId) ?? []).map(l => (
                    <div key={l.id} className="flex items-center gap-1">
                      <Avatar style={{ width: 20, height: 20 }}>
                        <AvatarImage src={l.avatarUrl || ""} />
                        <AvatarFallback className="bg-violet-500 text-white text-[8px]">{l.displayName.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className="text-xs text-muted-foreground">{l.displayName.split(" ")[0]}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Yanıt yaz */}
              <p className="text-xs text-muted-foreground mb-2">DM olarak yanıtla:</p>
              <div className="flex gap-2">
                <input
                  value={thoughtReply}
                  onChange={e => setThoughtReply(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") sendThoughtReply(); }}
                  placeholder={`${thoughtSheet.displayName.split(" ")[0]}'e yanıt yaz…`}
                  className="flex-1 px-4 py-2.5 rounded-2xl bg-muted/60 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
                <button
                  onClick={sendThoughtReply}
                  disabled={!thoughtReply.trim()}
                  className="w-10 h-10 rounded-2xl bg-primary flex items-center justify-center disabled:opacity-40"
                >
                  <Send className="w-4 h-4 text-white" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Thought input bottom sheet ── */}
        {thoughtOpen && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setThoughtOpen(false)} />

            {/* Sheet */}
            <div className="relative bg-background rounded-t-3xl shadow-2xl px-4 pt-5 pb-8 animate-in slide-in-from-bottom-4">
              {/* Handle */}
              <div className="w-10 h-1 rounded-full bg-border mx-auto mb-5" />

              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <Avatar data-story-user-id={me?.id} className={`border-2 border-primary/20 ${me?.id && storyUserIds.has(me.id) ? "story-avatar-ring" : ""}`} style={{ width: 36, height: 36 }}>
                    <AvatarImage src={me?.avatarUrl || ""} />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm">
                      {me?.displayName?.charAt(0) ?? "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-bold leading-tight">{me?.displayName ?? "Sen"}</p>
                    <p className="text-[11px] text-muted-foreground">Düşünceni paylaş</p>
                  </div>
                </div>
                <button onClick={() => setThoughtOpen(false)} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors">
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              {/* Textarea */}
              <textarea
                ref={thoughtInputRef}
                value={thoughtDraft}
                onChange={e => setThoughtDraft(e.target.value)}
                placeholder="Aklından ne geçiyor?"
                maxLength={120}
                rows={3}
                className="w-full resize-none rounded-2xl bg-muted/60 border border-transparent focus:border-primary/30 focus:outline-none px-4 py-3 text-sm placeholder:text-muted-foreground leading-relaxed"
                onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) saveThought(); }}
              />
              <p className="text-[10px] text-muted-foreground text-right mt-1 mb-4">{thoughtDraft.length}/120</p>

              {/* Actions */}
              <div className="flex gap-2">
                {thought && (
                  <button
                    onClick={clearThought}
                    className="px-4 py-2.5 rounded-2xl border border-destructive/30 text-destructive text-sm font-semibold hover:bg-destructive/5 transition-colors"
                  >
                    Kaldır
                  </button>
                )}
                <button
                  onClick={() => setThoughtOpen(false)}
                  className="flex-1 py-2.5 rounded-2xl border border-border text-sm font-semibold hover:bg-muted transition-colors"
                >
                  İptal
                </button>
                <button
                  onClick={saveThought}
                  disabled={!thoughtDraft.trim()}
                  className="flex-1 py-2.5 rounded-2xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-40"
                >
                  Paylaş
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

    </AppLayout>
  );
}
