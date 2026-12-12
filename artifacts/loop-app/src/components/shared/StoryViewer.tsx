import { useEffect, useRef, useState, useCallback } from "react";
import { X, ChevronLeft, ChevronRight, Send, Eye, MessageCircle, Pin, Music2, Volume2, VolumeX, Heart, Share2, Bookmark, Play, Video, Repeat2, ArrowUpRight, BarChart3 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import { tr } from "date-fns/locale";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { UserNameWithDecorations } from "@/components/shared/UserNameWithDecorations";
import { getStoryDurationFromUrl, isVideoStory, STORY_VIDEO_LIMIT } from "@/lib/storyVideo";

interface Story {
  id: number;
  mediaUrl: string;
  mediaType?: string;
  storyText?: string | null;
  storyTextColor?: string | null;
  storyTextBackground?: "none" | "solid" | "white" | "translucent" | null;
  createdAt: string;
  user?: { id: number; displayName: string; username: string; avatarUrl?: string | null };
}

interface StoryGroup {
  user: { id: number; displayName: string; username: string; avatarUrl?: string | null; badgeAssetUrl?: string | null; emblemAssetUrl?: string | null; badgeLabel?: string | null };
  stories: Story[];
}

interface StoryViewerProps {
  groups: StoryGroup[];
  startGroupIndex: number;
  startStoryIndex?: number;
  onClose: () => void;
  onView?: (storyId: number) => void;
}

type SharedStoryMeta = {
  kind: "post" | "loop";
  title: string;
  audio?: string | null;
  caption?: string | null;
  reactionsCount?: number;
  repliesCount?: number;
  viewsCount?: number;
  content?: string | null;
  postType?: string | null;
  pollOptions?: string[] | null;
  likeCount?: number;
  commentCount?: number;
  repostCount?: number;
  bookmarkCount?: number;
  shareCount?: number;
  createdAt?: string;
  mediaUrl?: string;
  mediaType?: string;
  user?: {
    id?: number;
    displayName?: string;
    username?: string;
    avatarUrl?: string | null;
    badgeAssetUrl?: string | null;
    emblemAssetUrl?: string | null;
    badgeLabel?: string | null;
  } | null;
};

const IMAGE_STORY_DURATION = 5000;
const EMOJI_REACTIONS = ["❤️", "😂", "😮", "🙌", "🔥", "😍", "👏", "💯"];

function getVideoProgress(video: HTMLVideoElement, storyMediaUrl?: string | null) {
  const durationHint = getStoryDurationFromUrl(video.src) ??
    getStoryDurationFromUrl(storyMediaUrl);
  const hasMediaDuration = Number.isFinite(video.duration) && video.duration > 0;
  const seekableDuration = video.seekable.length > 0
    ? video.seekable.end(video.seekable.length - 1)
    : undefined;
  const hasSeekableDuration = typeof seekableDuration === "number" &&
    Number.isFinite(seekableDuration) && seekableDuration > 0;
  const duration = hasMediaDuration
    ? video.duration
    : durationHint ?? (hasSeekableDuration ? seekableDuration : STORY_VIDEO_LIMIT);
  const durationIsKnown = hasMediaDuration || durationHint !== undefined || hasSeekableDuration;
  return Math.min((video.currentTime / duration) * 100, durationIsKnown ? 100 : 99);
}

function decodeStoryShareMetadata(mediaUrl?: string | null): { kind: "post" | "loop"; id: number } | null {
  if (!mediaUrl) return null;

  try {
    const direct = mediaUrl.match(/[?&]story-share=(post|loop):(\d+)/i);
    if (direct) {
      return { kind: direct[1].toLowerCase() as "post" | "loop", id: Number(direct[2]) };
    }

    if (mediaUrl.startsWith("data:image/svg+xml")) {
      const decoded = decodeURIComponent(mediaUrl.replace(/^data:image\/svg\+xml(?:;charset=utf-8)?[,;]/i, ""));
      const match = decoded.match(/story-share:(post|loop):(\d+)/i);
      if (match) {
        return { kind: match[1].toLowerCase() as "post" | "loop", id: Number(match[2]) };
      }
    }

    const match = mediaUrl.match(/story-share:(post|loop):(\d+)/i);
    if (match) {
      return { kind: match[1].toLowerCase() as "post" | "loop", id: Number(match[2]) };
    }
  } catch {
    return null;
  }

  return null;
}

function getSharedPostMediaUrl(mediaUrl?: string | null): string | undefined {
  if (!mediaUrl) return undefined;
  try {
    const parsed: unknown = JSON.parse(mediaUrl);
    if (Array.isArray(parsed)) {
      const firstUrl = parsed.find((item): item is string => typeof item === "string" && item.trim().length > 0);
      if (firstUrl) return firstUrl;
    }
  } catch {
    // Older posts store one media URL as plain text.
  }
  return mediaUrl;
}

function getSharedPostText(content?: string | null): string {
  return (content || "")
    .replace(/^\[\[(?:book-meta|column-style):.*?\]\]/s, "")
    .trim();
}

function getSharedPostStoryContent(post: SharedStoryMeta): { label: string; title: string; body: string; byline: string } {
  const raw = post.content || post.title || "";

  if (post.postType === "book") {
    const metaMatch = raw.match(/^\[\[book-meta:(.*?)\]\]/s);
    if (metaMatch) {
      try {
        const book = JSON.parse(metaMatch[1]) as { title?: string; author?: string; text?: string };
        return {
          label: "Kitap önerisi",
          title: book.title?.trim() || "Kitap paylaşımı",
          body: book.text?.trim() || "",
          byline: book.author?.trim() || "",
        };
      } catch {
        // Fall through to the legacy book-post format.
      }
    }
    return {
      label: "Kitap önerisi",
      title: raw.replace(/^Kitap paylaşımı:\s*/i, "").trim() || "Kitap paylaşımı",
      body: "",
      byline: "",
    };
  }

  const text = getSharedPostText(raw).replace(/^Fragman paylaşımı:\s*/i, "").trim();
  const paragraphs = text.split(/\n+/).map((part) => part.trim()).filter(Boolean);

  if (post.postType === "trailer") {
    return { label: "Fragman", title: paragraphs[0] || "Yeni fragman", body: paragraphs.slice(1).join(" "), byline: "" };
  }
  if (post.postType === "poll") {
    return { label: "Anket", title: paragraphs[0] || "Soru", body: paragraphs.slice(1).join(" "), byline: "" };
  }
  if (post.postType === "column") {
    return { label: "Loop editoryal", title: paragraphs[0] || "Editoryal", body: paragraphs.slice(1).join(" "), byline: "" };
  }
  if (post.postType === "micro") {
    return { label: "Mikro kurgu", title: paragraphs[0] || "Kısa bir hikâye", body: paragraphs.slice(1).join(" "), byline: "" };
  }
  if (post.mediaType?.toLowerCase().includes("video")) {
    return { label: "Video gönderisi", title: paragraphs[0] || "Video", body: paragraphs.slice(1).join(" "), byline: "" };
  }
  return { label: "Gönderi", title: paragraphs[0] || "Gönderi", body: paragraphs.slice(1).join(" "), byline: "" };
}

// Module-level cache — component unmount/remount'tan bağımsız kalır.
// key: storyId → pinned reply dizisi
const _pinnedCache: Record<number, any[]> = {};

export function StoryViewer({ groups, startGroupIndex, startStoryIndex = 0, onClose, onView }: StoryViewerProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const [groupIdx, setGroupIdx] = useState(startGroupIndex);
  const [storyIdx, setStoryIdx] = useState(startStoryIndex);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [videoMuted, setVideoMuted] = useState(false);
  const [videoPlaybackError, setVideoPlaybackError] = useState(false);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const storyVideoRef = useRef<HTMLVideoElement | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const pausedAtRef = useRef<number>(0);
  const holdPausedRef = useRef(false);

  // Reply state
  const [replyText, setReplyText] = useState("");
  const [replySending, setReplySending] = useState(false);
  const [sentEmoji, setSentEmoji] = useState<string | null>(null);

  // Story owner replies panel
  const [showReplies, setShowReplies] = useState(false);
  const [replies, setReplies] = useState<any[]>([]);
  const [repliesLoading, setRepliesLoading] = useState(false);
  // Pinned replies per story — module-level cache'den başlatılır; unmount/remount'a dirençli
  const [pinnedByStory, setPinnedByStory] = useState<Record<number, any[]>>(() => ({ ..._pinnedCache }));

  // Story owner viewers panel
  const [showViewers, setShowViewers] = useState(false);
  const [viewers, setViewers] = useState<any[]>([]);
  const [viewersLoading, setViewersLoading] = useState(false);
  const [sharedStoryMeta, setSharedStoryMeta] = useState<SharedStoryMeta | null>(null);

  const currentGroup = groups[groupIdx];
  const currentStory = currentGroup?.stories[storyIdx];
  const isOwnStory = !!user && currentGroup?.user?.id === user.id;
  const activePinnedReplies = currentStory
    ? (pinnedByStory[currentStory.id] ?? []).filter((r: any) => {
        const replyStoryId = Number(r.storyId ?? r.highlightId ?? r.story_id ?? currentStory.id);
        return replyStoryId === currentStory.id && (r.pinned === true || r.is_pinned === true);
      }).slice(0, 2)
    : [];
  useEffect(() => {
    const share = currentStory ? decodeStoryShareMetadata(currentStory.mediaUrl) : null;
    if (!share) {
      setSharedStoryMeta(null);
      return;
    }

    let active = true;
    const endpoint = share.kind === "post" ? `/api/posts/${share.id}` : `/api/loop/photos/${share.id}`;

    fetch(endpoint, { credentials: "include", cache: "no-store" })
      .then(async (response): Promise<void> => {
        if (!response.ok) {
          return;
        }

        const data = await response.json();
        if (!active) {
          return;
        }

        const postMediaUrl = share.kind === "post" ? getSharedPostMediaUrl(data?.mediaUrl) : undefined;
        const resolvedMediaUrl = share.kind === "post"
          ? postMediaUrl
          : (data?.mediaUrl || currentStory.mediaUrl);
        const resolvedMediaType = share.kind === "post" ? (data?.mediaType || currentStory.mediaType) : (data?.mediaType || currentStory.mediaType);
        const resolvedUser = share.kind === "post" ? data?.user : data?.sender;
        const sourceTitle = share.kind === "post" ? (data?.content || "Gönderi") : (data?.title || "Loop");

        setSharedStoryMeta({
          kind: share.kind,
          title: sourceTitle,
          audio: share.kind === "loop" ? data?.audio : null,
          caption: share.kind === "loop" ? data?.caption : null,
          reactionsCount: share.kind === "loop" && Array.isArray(data?.reactions) ? data.reactions.length : 0,
          repliesCount: share.kind === "loop" && Array.isArray(data?.replies) ? data.replies.length : 0,
          viewsCount: share.kind === "loop" && Number.isFinite(Number(data?.views)) ? Number(data.views) : undefined,
          content: share.kind === "post" ? data?.content : null,
          postType: share.kind === "post" ? data?.postType : null,
          pollOptions: share.kind === "post" && Array.isArray(data?.pollOptions) ? data.pollOptions : null,
          likeCount: share.kind === "post" ? Number(data?.likeCount) || 0 : undefined,
          commentCount: share.kind === "post" ? Number(data?.commentCount) || 0 : undefined,
          repostCount: share.kind === "post" ? Number(data?.repostCount) || 0 : undefined,
          bookmarkCount: share.kind === "post" ? Number(data?.bookmarkCount) || 0 : undefined,
          shareCount: share.kind === "post" ? Number(data?.shareCount) || 0 : undefined,
          createdAt: share.kind === "post" ? data?.createdAt : undefined,
          mediaUrl: resolvedMediaUrl,
          mediaType: resolvedMediaType,
          user: resolvedUser || currentGroup?.user,
        });
      })
      .catch((): void => {
        if (!active) {
          return;
        }

        setSharedStoryMeta({
          kind: share.kind,
          title: share.kind === "post" ? "Gönderi" : "Loop",
          audio: null,
          caption: null,
          reactionsCount: 0,
          repliesCount: 0,
          viewsCount: undefined,
          content: null,
          postType: null,
          pollOptions: null,
          likeCount: 0,
          commentCount: 0,
          repostCount: 0,
          bookmarkCount: 0,
          shareCount: 0,
          createdAt: undefined,
          mediaUrl: currentStory.mediaUrl,
          mediaType: currentStory.mediaType,
          user: currentGroup?.user,
        });
      });

    return () => { active = false; };
  }, [currentStory?.id, currentStory?.mediaUrl, currentStory?.mediaType, currentGroup?.user]);

  const handleSharedStoryOpen = useCallback(() => {
    const share = currentStory ? decodeStoryShareMetadata(currentStory.mediaUrl) : null;
    if (!share) {
      toast({ title: "Gönderi açılamadı", description: "Paylaşılan içeriğin bağlantısı bulunamadı.", variant: "destructive" });
      return;
    }
    setLocation(share.kind === "post" ? `/?post=${share.id}` : `/loops?loop=${share.id}`);
    onClose();
  }, [currentStory, onClose, setLocation, toast]);

  const pauseForHold = useCallback(() => {
    if (holdPausedRef.current || showReplies || showViewers) return;
    holdPausedRef.current = true;
    if (!isVideoStory(currentStory?.mediaType, currentStory?.mediaUrl)) {
      pausedAtRef.current = Date.now() - startTimeRef.current;
    }
    setPaused(true);
  }, [currentStory?.mediaType, currentStory?.mediaUrl, showReplies, showViewers]);

  const resumeFromHold = useCallback(() => {
    if (!holdPausedRef.current) return;
    holdPausedRef.current = false;
    setPaused(false);
  }, []);

  const playStoryVideo = useCallback(async () => {
    const video = storyVideoRef.current;
    if (!video) return;
    setVideoPlaybackError(false);
    try {
      await video.play();
    } catch {
      video.muted = true;
      setVideoMuted(true);
      try {
        await video.play();
      } catch {
        setVideoPlaybackError(true);
      }
    }
  }, []);

  useEffect(() => {
    const video = storyVideoRef.current;
    if (!video) return;
    if (paused) video.pause();
    else void playStoryVideo();
  }, [paused, currentStory?.id, sharedStoryMeta?.mediaUrl, playStoryVideo]);

  const toggleVideoMute = useCallback(() => {
    const muted = !videoMuted;
    setVideoMuted(muted);
    if (storyVideoRef.current) storyVideoRef.current.muted = muted;
  }, [videoMuted]);

  // Lock the page behind the full-screen story viewer without losing scroll position.
  useEffect(() => {
    const scrollY = window.scrollY;
    const body = document.body;
    const previous = {
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
      overflow: body.style.overflow,
      overscrollBehavior: body.style.overscrollBehavior,
    };
    document.body.classList.add("story-viewer-open");
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    return () => {
      document.body.classList.remove("story-viewer-open");
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.width = previous.width;
      body.style.overflow = previous.overflow;
      body.style.overscrollBehavior = previous.overscrollBehavior;
      window.scrollTo(0, scrollY);
    };
  }, []);

  // Hikaye değiştiğinde sabitlenmiş yanıtları public endpoint'ten yükle + cache'e yaz
  // (tüm kullanıcılar için — owner olmak gerekmez)
  useEffect(() => {
    if (!currentStory) return;
    const sid = currentStory.id;
    fetch(`/api/stories/${sid}/pinned-replies`)
      .then(r => r.ok ? r.json() : null)
      .then((arr: any[]) => {
        if (!Array.isArray(arr)) return;
        _pinnedCache[sid] = arr;
        setPinnedByStory(prev => ({ ...prev, [sid]: arr }));
      })
      .catch(() => {});
  }, [currentStory?.id]);

  const goNext = useCallback(() => {
    if (!currentGroup) return;
    if (storyIdx < currentGroup.stories.length - 1) {
      setStoryIdx((i) => i + 1);
      setProgress(0);
      setPaused(false);
      setShowReplies(false);
      setShowViewers(false);
    } else if (groupIdx < groups.length - 1) {
      setGroupIdx((i) => i + 1);
      setStoryIdx(0);
      setProgress(0);
      setPaused(false);
      setShowReplies(false);
      setShowViewers(false);
    } else {
      onClose();
    }
  }, [currentGroup, storyIdx, groupIdx, groups.length, onClose]);

  const goPrev = useCallback(() => {
    if (storyIdx > 0) {
      setStoryIdx((i) => i - 1);
      setProgress(0);
      setPaused(false);
      setShowReplies(false);
      setShowViewers(false);
    } else if (groupIdx > 0) {
      setGroupIdx((i) => i - 1);
      setStoryIdx(0);
      setProgress(0);
      setPaused(false);
      setShowReplies(false);
      setShowViewers(false);
    }
  }, [storyIdx, groupIdx]);

  // Progress timer
  useEffect(() => {
    if (!currentStory || paused) return;
    if (onView) onView(currentStory.id);

    if (isVideoStory(currentStory.mediaType, currentStory.mediaUrl)) return;

    startTimeRef.current = Date.now() - (pausedAtRef.current || 0);
    pausedAtRef.current = 0;

    if (progressRef.current) clearInterval(progressRef.current);

    progressRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const p = Math.min((elapsed / IMAGE_STORY_DURATION) * 100, 100);
      setProgress(p);
      if (p >= 100) {
        clearInterval(progressRef.current!);
        goNext();
      }
    }, 50);

    return () => { if (progressRef.current) clearInterval(progressRef.current); };
  }, [groupIdx, storyIdx, paused]);

  useEffect(() => {
    if (
      !currentStory ||
      paused ||
      !isVideoStory(currentStory.mediaType, currentStory.mediaUrl)
    ) return;

    let frameId = 0;
    let lastUpdate = 0;
    const updateProgress = (timestamp: number) => {
      if (timestamp - lastUpdate >= 1000 / 30) {
        const video = storyVideoRef.current;
        if (video && !video.paused) setProgress(getVideoProgress(video, currentStory.mediaUrl));
        lastUpdate = timestamp;
      }
      frameId = requestAnimationFrame(updateProgress);
    };

    frameId = requestAnimationFrame(updateProgress);
    return () => cancelAnimationFrame(frameId);
  }, [currentStory?.id, currentStory?.mediaType, currentStory?.mediaUrl, paused, sharedStoryMeta?.mediaUrl]);

  // Pause when input is focused
  const handleInputFocus = () => {
    if (!paused) {
      pausedAtRef.current = Date.now() - startTimeRef.current;
      setPaused(true);
    }
  };
  const handleInputBlur = () => {
    if (paused && !showReplies && !showViewers) setPaused(false);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose, goNext, goPrev]);

  // Send reply
  const sendReply = async (content: string, isEmoji = false) => {
    if (!currentStory || !content.trim()) return;
    setReplySending(true);
    try {
      const r = await fetch(`/api/stories/${currentStory.id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim(), isEmoji }),
      });
      if (r.ok) {
        if (isEmoji) {
          setSentEmoji(content);
          setTimeout(() => setSentEmoji(null), 2000);
        } else {
          setReplyText("");
          toast({ title: "Yanıt gönderildi 💌" });
        }
        setPaused(false);
      } else {
        const data = await r.json();
        toast({ title: "Hata", description: data.error, variant: "destructive" });
      }
    } finally {
      setReplySending(false);
    }
  };

  // Load replies (story owner)
  const loadReplies = async () => {
    if (!currentStory) return;
    setRepliesLoading(true);
    try {
      const r = await fetch(`/api/stories/${currentStory.id}/replies`);
      const data = await r.json();
      const arr = Array.isArray(data) ? data : [];
      setReplies(arr);
      // pinnedByStory: sadece bu hikaye parçasına ait sabitler
      setPinnedByStory(prev => ({ ...prev, [currentStory.id]: arr.filter((r: any) => r.pinned) }));
    } finally {
      setRepliesLoading(false);
    }
  };

  const togglePin = async (replyId: number) => {
    if (!currentStory) return;
    const storyId = currentStory.id;
    try {
      const r = await fetch(`/api/stories/${storyId}/replies/${replyId}/pin`, { method: "POST" });
      if (r.ok) {
        const updated = await r.json();
        setReplies(prev => prev.map(rep => rep.id === replyId ? { ...rep, pinned: updated.pinned } : rep));
        setPinnedByStory(prev => {
          const current = prev[storyId] ?? [];
          let next: any[];
          if (updated.pinned) {
            const rep = replies.find(x => x.id === replyId);
            next = rep ? [...current.filter(x => x.id !== replyId), { ...rep, pinned: true }] : current;
          } else {
            next = current.filter(x => x.id !== replyId);
          }
          _pinnedCache[storyId] = next; // module cache güncelle
          return { ...prev, [storyId]: next };
        });
      }
    } catch { /* sessiz */ }
  };

  const toggleReplies = async () => {
    if (!showReplies) {
      setPaused(true);
      setShowViewers(false);
      setShowReplies(true);
      await loadReplies();
    } else {
      setShowReplies(false);
      setPaused(false);
    }
  };

  // Load viewers (story owner)
  const loadViewers = async () => {
    if (!currentStory) return;
    setViewersLoading(true);
    try {
      const r = await fetch(`/api/stories/${currentStory.id}/viewers`);
      const data = await r.json();
      setViewers(Array.isArray(data) ? data : []);
    } finally {
      setViewersLoading(false);
    }
  };

  const toggleViewers = async () => {
    if (!showViewers) {
      setPaused(true);
      setShowReplies(false);
      setShowViewers(true);
      await loadViewers();
    } else {
      setShowViewers(false);
      setPaused(false);
    }
  };

  if (!currentGroup || !currentStory) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center" onClick={onClose}>
      {/* Main story container */}
      <div
        className="relative w-full max-w-sm h-full max-h-[100dvh] md:max-h-[90vh] md:rounded-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={pauseForHold}
        onPointerUp={resumeFromHold}
        onPointerCancel={resumeFromHold}
        onPointerLeave={resumeFromHold}
        onContextMenu={(event) => event.preventDefault()}
      >
        {/* Progress bars */}
        <div className="absolute top-0 left-0 right-0 z-20 flex gap-1 p-2">
          {currentGroup.stories.map((_, i) => (
            <div key={i} className="h-[3px] min-w-0 flex-1 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full"
                style={{
                  width: i < storyIdx ? "100%" : i === storyIdx ? `${progress}%` : "0%",
                  background: "linear-gradient(90deg, #a855f7, #7c3aed, #c026d3)",
                  boxShadow: i === storyIdx ? "0 0 8px 2px #a855f7aa" : undefined,
                  transition: "width 34ms linear",
                }}
              />
            </div>
          ))}
        </div>

        {/* User header */}
        <div className="absolute top-6 left-0 right-0 z-20 flex items-center gap-3 px-4 py-2">
          <button
            onClick={() => { onClose(); setLocation(`/profile/${currentGroup.user.id}`); }}
            className="flex-shrink-0 focus:outline-none"
          >
            <Avatar className="w-9 h-9 border-2 border-white/70">
              <AvatarImage src={currentGroup.user.avatarUrl || ""} />
              <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                {currentGroup.user.displayName.charAt(0)}
              </AvatarFallback>
            </Avatar>
          </button>
          <div className="flex-1 min-w-0">
            <button
              onClick={() => { onClose(); setLocation(`/profile/${currentGroup.user.id}`); }}
              className="block min-w-0 text-left"
            >
              <UserNameWithDecorations user={currentGroup.user} showLabel className="text-white font-semibold text-sm drop-shadow [&>img]:h-4 [&>img]:w-4" />
              <p className="text-white/70 text-xs drop-shadow">
                {formatDistanceToNow(new Date(currentStory.createdAt), { locale: tr, addSuffix: true })}
              </p>
            </button>
            {decodeStoryShareMetadata(currentStory.mediaUrl) && (
              <button
                type="button"
                onClick={handleSharedStoryOpen}
                className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-white drop-shadow"
              >
                {decodeStoryShareMetadata(currentStory.mediaUrl)?.kind === "loop"
                  ? <Video className="h-4 w-4 fill-white/20" />
                  : <ArrowUpRight className="h-4 w-4" />}
                <span>{decodeStoryShareMetadata(currentStory.mediaUrl)?.kind === "loop" ? "Loop’ta izle" : "Gönderiyi görüntüle"}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={toggleVideoMute}
            aria-label={videoMuted ? "Hikaye sesini aç" : "Hikaye sesini kapat"}
            className={`w-8 h-8 items-center justify-center text-white/80 hover:text-white transition-colors ${isVideoStory(currentStory.mediaType, currentStory.mediaUrl) ? "flex" : "hidden"}`}
          >
            {videoMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-white/80 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Media */}
        <div
          className="w-full h-full bg-black flex items-center justify-center relative select-none"
          onContextMenu={(event) => event.preventDefault()}
          onDragStart={(event) => event.preventDefault()}
        >
          {(() => {
            const share = decodeStoryShareMetadata(currentStory.mediaUrl);
            const isTextOnlyPost = share?.kind === "post" &&
              sharedStoryMeta?.kind === "post" &&
              (!sharedStoryMeta.mediaUrl || sharedStoryMeta.mediaUrl.startsWith("data:image/svg+xml"));
            if (isTextOnlyPost) {
              return (
                <div
                  className="absolute inset-0 overflow-hidden bg-[#05020d]"
                  style={{
                    backgroundImage: "radial-gradient(ellipse at 74% 27%, rgba(91, 24, 178, 0.34), transparent 38%), radial-gradient(ellipse at 14% 64%, rgba(71, 20, 130, 0.32), transparent 42%), linear-gradient(160deg, #090411 8%, #05020d 54%, #10051d 100%)",
                  }}
                  aria-hidden="true"
                >
                  <div className="absolute -left-[38%] -top-[22%] h-[54%] w-[150%] rotate-[-19deg] rounded-[50%] border border-violet-500/25 shadow-[0_0_28px_rgba(147,51,234,0.2)]" />
                  <div className="absolute -left-[32%] -top-[18%] h-[51%] w-[145%] rotate-[-19deg] rounded-[50%] border-t-2 border-fuchsia-500/45 blur-[1px]" />
                  <div className="absolute -bottom-[17%] -left-[28%] h-[38%] w-[145%] rotate-[-12deg] rounded-[50%] border border-violet-500/30 shadow-[0_0_32px_rgba(147,51,234,0.22)]" />
                  <div className="absolute -bottom-[20%] -left-[30%] h-[35%] w-[140%] rotate-[-12deg] rounded-[50%] border-t-2 border-fuchsia-500/50 blur-[1px]" />
                  <div className="absolute inset-0 opacity-35 [background-image:radial-gradient(rgba(216,180,254,0.75)_0.7px,transparent_0.8px)] [background-size:41px_41px] [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_80%,transparent)]" />
                </div>
              );
            }
            const mediaUrl = share ? (sharedStoryMeta?.mediaUrl || currentStory.mediaUrl) : currentStory.mediaUrl;
            const mediaType = share ? (sharedStoryMeta?.mediaType || currentStory.mediaType) : currentStory.mediaType;

            if (isVideoStory(mediaType, mediaUrl)) {
              return (
                <video
                  ref={storyVideoRef}
                  key={`${currentStory.id}-${mediaUrl}`}
                  src={mediaUrl}
                  muted={videoMuted}
                  playsInline
                  preload="auto"
                  controls={false}
                  controlsList="nodownload noplaybackrate noremoteplayback"
                  disablePictureInPicture
                  draggable={false}
                  onContextMenu={(event) => event.preventDefault()}
                  onLoadedMetadata={(event) => {
                    const video = event.currentTarget;
                    setVideoPlaybackError(false);
                    setProgress(getVideoProgress(video, currentStory.mediaUrl));
                  }}
                  onError={() => setVideoPlaybackError(true)}
                  onTimeUpdate={(event) => {
                    setProgress(getVideoProgress(event.currentTarget, currentStory.mediaUrl));
                  }}
                  onEnded={() => {
                    setProgress(100);
                    goNext();
                  }}
                  className={`w-full h-full ${decodeStoryShareMetadata(currentStory.mediaUrl) ? "object-cover" : "object-contain"}`}
                />
              );
            }

            return (
              <img
                key={`${currentStory.id}-${mediaUrl}`}
                src={mediaUrl}
                alt="Story"
                className={`w-full h-full ${decodeStoryShareMetadata(currentStory.mediaUrl)?.kind === "post" ? "object-cover" : "object-contain"}`}
              />
            );
          })()}

          {isVideoStory(currentStory.mediaType, currentStory.mediaUrl) && videoPlaybackError && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/75 px-8 text-center text-white" role="alert">
              <p className="text-sm">Video oynatılamadı.</p>
              <button type="button" onClick={() => void playStoryVideo()} className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-black">Tekrar dene</button>
            </div>
          )}

          {currentStory.storyText && isVideoStory(currentStory.mediaType, currentStory.mediaUrl) && decodeStoryShareMetadata(currentStory.mediaUrl)?.kind !== "loop" && (
            <div
              className="pointer-events-none absolute left-1/2 top-[38%] z-10 max-w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-[0.35em] px-[0.55em] py-[0.35em] text-center text-[clamp(1.1rem,5vw,2rem)] font-bold leading-tight drop-shadow-lg"
              style={{
                color: currentStory.storyTextBackground === "white" ? "#111111" : currentStory.storyTextColor || "#ffffff",
                backgroundColor: currentStory.storyTextBackground === "solid" ? "rgba(0,0,0,.88)" : currentStory.storyTextBackground === "white" ? "rgba(255,255,255,.94)" : currentStory.storyTextBackground === "translucent" ? "rgba(0,0,0,.52)" : "transparent",
              }}
            >
              {currentStory.storyText}
            </div>
          )}

          {sharedStoryMeta?.kind === "post" && (
            <>
              {(() => {
                const isTextOnlyPost = !sharedStoryMeta.mediaUrl ||
                  sharedStoryMeta.mediaUrl.startsWith("data:image/svg+xml");
                const postCopy = getSharedPostStoryContent(sharedStoryMeta);
                const isBook = sharedStoryMeta.postType === "book";
                const isEditorial = sharedStoryMeta.postType === "column";
                const isMicro = sharedStoryMeta.postType === "micro";
                const isTrailer = sharedStoryMeta.postType === "trailer";
                const isPoll = sharedStoryMeta.postType === "poll";
                const isVideoPost = !isTrailer && !isBook && isVideoStory(sharedStoryMeta.mediaType, sharedStoryMeta.mediaUrl);
                const authorName = sharedStoryMeta.user?.displayName || sharedStoryMeta.user?.username || "Loop kullanıcısı";
                const createdAt = sharedStoryMeta.createdAt ? new Date(sharedStoryMeta.createdAt) : null;
                const postAge = createdAt && !Number.isNaN(createdAt.getTime())
                  ? formatDistanceToNow(createdAt, { locale: tr, addSuffix: true })
                  : "";
                const accent = isBook
                  ? "text-amber-100"
                  : isEditorial
                    ? "text-amber-900"
                    : isMicro
                      ? "text-teal-100"
                      : isPoll
                        ? "text-indigo-100"
                        : isTrailer
                          ? "text-sky-100"
                          : isVideoPost
                            ? "text-violet-100"
                            : "text-white";
                const authorSize = isTextOnlyPost ? "h-12 w-12" : "h-10 w-10";
                const bodyText = postCopy.body;
                const placement = isEditorial || isMicro || isPoll
                  ? "left-4 right-4 top-1/2 bottom-auto -translate-y-1/2"
                  : isBook
                    ? "left-1/2 right-auto bottom-[8.75rem] w-[min(86%,340px)] -translate-x-1/2"
                    : "left-4 right-4 bottom-[8.75rem]";

                return (
                  <>
                    {!isTextOnlyPost && (
                      <div className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 ${isEditorial ? "h-[76%]" : "h-[68%]"} bg-gradient-to-t from-black/95 via-black/70 to-transparent`} />
                    )}
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleSharedStoryOpen();
                      }}
                      aria-label="Orijinal gönderiyi görüntüle"
                      className={`pointer-events-auto absolute ${placement} z-20 max-h-[calc(100%-12rem)] cursor-pointer overflow-y-auto overscroll-contain rounded-2xl text-left drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] ${isEditorial ? "border border-amber-900/10 bg-[#f3ecdf] px-5 py-5 text-stone-950 shadow-2xl" : isMicro ? "border border-teal-100/20 bg-teal-950/65 px-5 py-5 text-white shadow-[0_18px_70px_rgba(0,0,0,0.55)] backdrop-blur-md" : isPoll ? "border border-indigo-200/30 bg-[radial-gradient(ellipse_at_top,#4338ca_0%,#1e1b4b_56%,#09090b_100%)] px-5 py-5 text-white shadow-[0_18px_70px_rgba(49,46,129,0.5)]" : isBook ? "border border-amber-200/40 bg-gradient-to-br from-amber-950/95 via-stone-950/90 to-black/95 px-5 py-5 text-white shadow-[0_20px_70px_rgba(0,0,0,0.65)]" : isTrailer ? "border-l-4 border-sky-300 bg-gradient-to-r from-black/90 via-black/70 to-transparent px-5 py-4 text-white" : isTextOnlyPost ? "bg-black/10 px-4 py-4 text-white" : "px-2 py-3 text-white"}`}
                    >
                      <span className={`mb-3 flex min-w-0 items-center gap-3 ${isMicro ? "justify-center text-center" : ""}`}>
                        <span className={`${authorSize} shrink-0 overflow-hidden rounded-full border border-white/80 bg-black/35 shadow-lg ${isTextOnlyPost ? "ring-1 ring-fuchsia-400/70" : ""}`}>
                          {sharedStoryMeta.user?.avatarUrl ? (
                            <img src={sharedStoryMeta.user.avatarUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-base font-bold">
                              {authorName.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline gap-2">
                            <span className={`truncate text-base font-bold ${isEditorial ? "text-stone-950" : ""}`}>{authorName}</span>
                            {postAge && <span className={`shrink-0 text-xs ${isEditorial ? "text-stone-500" : "text-white/65"}`}>{postAge}</span>}
                          </span>
                          {sharedStoryMeta.user?.username && (
                            <span className={`mt-0.5 block truncate text-sm ${isEditorial ? "text-stone-500" : "text-white/65"}`}>@{sharedStoryMeta.user.username}</span>
                          )}
                        </span>
                      </span>

                      <span className={`mb-2 block h-[2px] w-20 rounded-full bg-gradient-to-r ${isBook ? "from-amber-300 to-transparent" : isEditorial ? "from-amber-800 to-transparent" : isMicro ? "from-teal-300 to-transparent" : isPoll ? "from-indigo-300 to-transparent" : isTrailer ? "from-sky-300 to-transparent" : "from-fuchsia-500 to-transparent"}`} />
                      <span className={`mb-1.5 block text-[10px] font-bold uppercase tracking-[0.18em] ${accent} ${isMicro ? "text-center" : ""}`}>
                        {postCopy.label}
                      </span>

                      {isBook ? (
                        <span className="relative block min-w-0 overflow-hidden rounded-r-xl border-y border-r border-amber-100/30 bg-gradient-to-br from-amber-900/60 via-stone-950/45 to-black/30 py-4 pl-5 pr-4 shadow-inner">
                          <span className="absolute inset-y-0 left-0 w-2 bg-gradient-to-b from-amber-300 via-amber-700 to-amber-950" />
                          <span className="mb-3 block text-[9px] font-semibold uppercase tracking-[0.24em] text-amber-200/75">LOOP · OKUMA KULÜBÜ</span>
                          <span className="block max-h-20 overflow-hidden break-words font-serif text-[clamp(1.3rem,5vw,1.85rem)] font-semibold leading-tight [overflow-wrap:anywhere]">
                            {postCopy.title}
                          </span>
                          {postCopy.byline && <span className="mt-1.5 block truncate text-xs font-medium text-amber-100/80">{postCopy.byline}</span>}
                          {bodyText && <span className="mt-3 line-clamp-3 block break-words border-t border-amber-100/20 pt-2 text-xs leading-5 text-white/85 [overflow-wrap:anywhere]">{bodyText}</span>}
                        </span>
                      ) : isEditorial ? (
                        <span className="block min-w-0 border-y border-stone-300 py-3">
                          <span className="mb-2 flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.2em] text-amber-800"><span className="h-px w-5 bg-amber-800" /> FİKİR · KÜLTÜR · YAŞAM</span>
                          <span className="line-clamp-3 block break-words font-serif text-[clamp(1.45rem,5.5vw,2rem)] font-semibold leading-[1.08] [overflow-wrap:anywhere]">
                            {postCopy.title}
                          </span>
                          {bodyText && <span className="mt-3 line-clamp-5 block break-words font-serif text-sm leading-6 text-stone-700 [overflow-wrap:anywhere]">{bodyText}</span>}
                          <span className="mt-3 block text-[9px] font-semibold uppercase tracking-[0.18em] text-stone-500">LOOP DERGİ · EDİTORYAL</span>
                        </span>
                      ) : isMicro ? (
                        <span className="block min-w-0 text-center">
                          <span aria-hidden="true" className="mb-1 block font-serif text-5xl leading-[0.7] text-teal-200/70">“</span>
                          <span className="line-clamp-5 block break-words font-serif text-[clamp(1.45rem,5.8vw,2rem)] italic leading-[1.3] [overflow-wrap:anywhere]">
                            {postCopy.title}
                          </span>
                          {bodyText && <span className="mx-auto mt-3 block max-w-[30ch] line-clamp-5 break-words font-serif text-sm leading-6 text-teal-50/80 [overflow-wrap:anywhere]">{bodyText}</span>}
                          <span className="mx-auto mt-4 block h-px w-10 bg-teal-200/70" />
                        </span>
                      ) : isPoll ? (
                        <span className="block min-w-0">
                          <span className="mb-3 flex items-center justify-between gap-3 text-indigo-200">
                            <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em]"><BarChart3 className="h-4 w-4" /> TOPLULUK OYLAMASI</span>
                            <span className="rounded-full border border-indigo-200/30 px-2 py-1 text-[9px] font-semibold">ANKET</span>
                          </span>
                          <span className="line-clamp-3 block break-words text-[clamp(1.35rem,5.2vw,1.8rem)] font-bold leading-tight [overflow-wrap:anywhere]">
                            {postCopy.title}
                          </span>
                          {sharedStoryMeta.pollOptions?.length ? (
                            <span className="mt-4 grid min-w-0 gap-2.5">
                              {sharedStoryMeta.pollOptions.slice(0, 3).map((option, index) => (
                                <span key={`${index}-${option}`} className="flex min-w-0 items-center gap-3 rounded-xl border border-white/15 bg-white/[0.07] px-3 py-3">
                                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-300/15 text-xs font-bold text-indigo-100">{String.fromCharCode(65 + index)}</span>
                                  <span className="line-clamp-2 min-w-0 break-words text-sm font-medium leading-5 text-white/95 [overflow-wrap:anywhere]">{option}</span>
                                </span>
                              ))}
                            </span>
                          ) : (
                            <span className="mt-2 block text-xs text-white/65">Seçenekleri görmek için ankete dokun</span>
                          )}
                        </span>
                      ) : isTrailer ? (
                        <span className="block min-w-0">
                          <span className="mb-2 block text-[9px] font-bold uppercase tracking-[0.24em] text-sky-200">YAKINDA · RESMÎ FRAGMAN</span>
                          <span className="line-clamp-2 block break-words text-[clamp(1.5rem,5.8vw,2.1rem)] font-black uppercase leading-[0.98] tracking-tight [overflow-wrap:anywhere]">{postCopy.title}</span>
                          {bodyText && <span className="mt-2 line-clamp-2 block break-words text-xs leading-5 text-white/75 [overflow-wrap:anywhere]">{bodyText}</span>}
                          <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-sky-300 px-4 py-2 text-xs font-bold text-slate-950 shadow-[0_0_24px_rgba(125,211,252,0.35)]">
                            <Play className="h-3.5 w-3.5 fill-current" /> Fragmanı görüntüle
                          </span>
                        </span>
                      ) : isVideoPost ? (
                        <span className="block min-w-0">
                          <span className="line-clamp-2 block break-words text-[clamp(1.2rem,4.7vw,1.7rem)] font-bold leading-tight [overflow-wrap:anywhere]">{postCopy.title}</span>
                          {bodyText && <span className="mt-1.5 line-clamp-3 block break-words text-sm leading-5 text-white/85 [overflow-wrap:anywhere]">{bodyText}</span>}
                          <span className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-violet-100">
                            <Video className="h-3.5 w-3.5" /> Video paylaşımı
                          </span>
                        </span>
                      ) : (
                        <span className="block min-w-0">
                          <span className={`block break-words [overflow-wrap:anywhere] ${isTextOnlyPost ? "line-clamp-5 text-[clamp(1.15rem,4.8vw,1.65rem)] font-medium leading-[1.4]" : "line-clamp-3 text-[clamp(1.2rem,4.8vw,1.8rem)] font-semibold leading-tight"}`}>
                            {postCopy.title}
                          </span>
                          {bodyText && <span className="mt-2 line-clamp-3 block break-words text-sm leading-5 text-white/85 [overflow-wrap:anywhere]">{bodyText}</span>}
                        </span>
                      )}

                      <span className={`my-3 block h-px w-full bg-gradient-to-r ${isBook ? "from-amber-300/70" : isEditorial ? "from-amber-800/50" : isMicro ? "from-teal-300/70" : isPoll ? "from-indigo-300/70" : isTrailer ? "from-sky-300/70" : "from-fuchsia-500/70"} via-white/20 to-transparent`} />
                      <span className={`flex min-w-0 items-center justify-between gap-2 ${accent}`}>
                        <span className="flex min-w-0 items-center gap-1.5"><MessageCircle className="h-4 w-4 shrink-0" /><span className="text-[11px]">{(sharedStoryMeta.commentCount ?? 0).toLocaleString()}</span></span>
                        <span className="flex min-w-0 items-center gap-1.5"><Repeat2 className="h-4 w-4 shrink-0" /><span className="text-[11px]">{(sharedStoryMeta.repostCount ?? 0).toLocaleString()}</span></span>
                        <span className="flex min-w-0 items-center gap-1.5"><Heart className="h-4 w-4 shrink-0" /><span className="text-[11px]">{(sharedStoryMeta.likeCount ?? 0).toLocaleString()}</span></span>
                        <Bookmark className="h-4 w-4 shrink-0" />
                        <span className="flex min-w-0 items-center gap-1.5"><Send className="h-4 w-4 shrink-0" /><span className="text-[11px]">{(sharedStoryMeta.shareCount ?? 0).toLocaleString()}</span></span>
                      </span>
                      <span className={`mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-center text-[10px] font-semibold ${isEditorial ? "border-amber-900/20 bg-amber-900/5 text-stone-600" : "border-white/25 bg-black/20 text-white/85"}`}>
                        <ArrowUpRight className="h-3.5 w-3.5" /> Görüntülemek için dokun
                      </span>
                    </button>
                  </>
                );
              })()}
            </>
          )}

          {sharedStoryMeta?.kind === "loop" && (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleSharedStoryOpen();
                }}
                aria-label="Loop etkileşimlerini görüntüle"
                className="pointer-events-auto absolute right-3 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-5 text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
              >
                <span className="flex flex-col items-center gap-1">
                  <Heart className="h-7 w-7" />
                  <span className="text-[11px] font-semibold">{(sharedStoryMeta.reactionsCount ?? 0).toLocaleString()}</span>
                </span>
                <span className="flex flex-col items-center gap-1">
                  <MessageCircle className="h-7 w-7" />
                  <span className="text-[11px] font-semibold">{(sharedStoryMeta.repliesCount ?? 0).toLocaleString()}</span>
                </span>
                <span className="flex flex-col items-center gap-1">
                  <Share2 className="h-7 w-7" />
                </span>
                <span className="flex flex-col items-center gap-1">
                  <Bookmark className="h-7 w-7" />
                </span>
              </button>

              {paused && isVideoStory(sharedStoryMeta.mediaType, sharedStoryMeta.mediaUrl) && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setPaused(false);
                  }}
                  aria-label="Loop videosunu oynat"
                  className="pointer-events-auto absolute left-1/2 top-1/2 z-20 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-violet-500 bg-black/35 text-white shadow-[0_0_24px_rgba(168,85,247,0.65)] backdrop-blur-sm"
                >
                  <Play className="ml-1 h-8 w-8 fill-white" />
                </button>
              )}

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleSharedStoryOpen();
                }}
                aria-label="Loop videosunu Loop'ta aç"
                className="pointer-events-auto absolute bottom-[8.75rem] left-4 z-20 max-w-[calc(100%-5rem)] text-left text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]"
              >
                <span className="mb-1 flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/80 bg-black/30">
                    {sharedStoryMeta.user?.avatarUrl ? (
                      <img src={sharedStoryMeta.user.avatarUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-xs font-bold">{(sharedStoryMeta.user?.displayName || sharedStoryMeta.user?.username || "L").charAt(0).toUpperCase()}</span>
                    )}
                  </span>
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate text-sm font-bold">{sharedStoryMeta.user?.displayName || sharedStoryMeta.user?.username || "Loop kullanıcısı"}</span>
                    {sharedStoryMeta.user?.username && <span className="text-xs text-white/75">@{sharedStoryMeta.user.username}</span>}
                  </span>
                </span>
                {(sharedStoryMeta.caption || sharedStoryMeta.title) && (
                  <span className="line-clamp-2 block pl-10 text-[13px] leading-5">
                    {sharedStoryMeta.caption || sharedStoryMeta.title}
                  </span>
                )}
              </button>
            </>
          )}

        </div>

        {/* Tap zones */}
        <button
          className="absolute left-0 top-0 w-1/3 z-10"
          style={{ height: "calc(100% - 100px)" }}
          onClick={goPrev}
          aria-label="Önceki"
        />
        <button
          className="absolute right-0 top-0 w-1/3 z-10"
          style={{ height: "calc(100% - 100px)" }}
          onClick={goNext}
          aria-label="Sonraki"
        />

        {/* Sent emoji animation */}
        {sentEmoji && (
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center" aria-hidden="true">
            <div className="story-reaction-burst relative flex h-36 w-36 items-center justify-center">
              <span className="story-reaction-ring absolute inset-4 rounded-full border border-white/50" />
              <span className="story-reaction-glow absolute h-20 w-20 rounded-full bg-white/20 blur-xl" />
              <span className="story-reaction-spark story-reaction-spark-1 absolute h-2 w-2 rounded-full bg-white" />
              <span className="story-reaction-spark story-reaction-spark-2 absolute h-1.5 w-1.5 rounded-full bg-yellow-200" />
              <span className="story-reaction-spark story-reaction-spark-3 absolute h-2 w-2 rounded-full bg-pink-200" />
              <span className="story-reaction-spark story-reaction-spark-4 absolute h-1.5 w-1.5 rounded-full bg-cyan-200" />
              <span className="story-reaction-emoji relative text-7xl drop-shadow-[0_8px_18px_rgba(0,0,0,0.35)]">{sentEmoji}</span>
            </div>
          </div>
        )}

        {/* ── Bottom bar ── */}
        <div className="absolute bottom-0 left-0 right-0 z-20 pb-safe">
          {/* Others' stories: emoji reactions + text reply */}
          {!isOwnStory && (
            <div className="pb-4 px-3">
              <div className="flex gap-2 justify-center mb-2">
                {EMOJI_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => sendReply(emoji, true)}
                    disabled={replySending}
                    className="text-xl hover:scale-125 active:scale-110 transition-transform"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md rounded-full px-4 py-2 border border-white/20">
                <input
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendReply(replyText); } }}
                  placeholder={`@${currentGroup.user.username}'e yanıt ver…`}
                  className="flex-1 bg-transparent text-white placeholder:text-white/50 text-sm focus:outline-none"
                />
                <button
                  onClick={() => sendReply(replyText)}
                  disabled={!replyText.trim() || replySending}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-primary disabled:opacity-40"
                >
                  <Send className="w-3.5 h-3.5 text-white" />
                </button>
              </div>
            </div>
          )}

          {/* Own stories: İzleyenleri Gör (left) + Yanıtları Gör (right) */}
          {isOwnStory && (
            <div className="mx-3 mb-5 flex items-center gap-2 rounded-[20px] border border-white/10 bg-black/35 p-1.5 shadow-lg backdrop-blur-xl">
              <button
                onClick={toggleViewers}
                aria-expanded={showViewers}
                className={`flex min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-semibold transition-colors ${
                  showViewers ? "bg-white/20 text-white shadow-inner" : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-400/15 text-violet-200">
                  <Eye className="h-4 w-4" />
                </span>
                İzleyenler
              </button>
              <button
                onClick={toggleReplies}
                aria-expanded={showReplies}
                className={`flex min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-semibold transition-colors ${
                  showReplies ? "bg-white/20 text-white shadow-inner" : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-fuchsia-400/15 text-fuchsia-200">
                  <MessageCircle className="h-4 w-4" />
                </span>
                Yanıtlar
              </button>
            </div>
          )}
        </div>

        {isOwnStory && (showViewers || showReplies) && (
          <button
            type="button"
            className="absolute inset-0 z-[35] cursor-default bg-black/30 backdrop-blur-[2px]"
            onClick={() => {
              setShowViewers(false);
              setShowReplies(false);
              setPaused(false);
            }}
            aria-label="Hikaye panelini kapat"
          />
        )}

        {/* Viewers panel (story owner) */}
        {isOwnStory && showViewers && (
          <section
            role="dialog"
            aria-labelledby="story-viewers-title"
            aria-busy={viewersLoading}
            className="absolute inset-x-0 bottom-0 z-40 flex max-h-[76dvh] flex-col overflow-hidden rounded-t-[28px] border border-white/10 border-b-0 bg-[linear-gradient(180deg,rgba(26,21,40,0.98),rgba(8,9,16,0.99))] pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-24px_70px_rgba(0,0,0,0.55)] backdrop-blur-2xl md:inset-y-0 md:inset-x-auto md:left-0 md:max-h-none md:w-[min(340px,88%)] md:rounded-l-none md:rounded-r-[28px] md:border-b md:border-l-0 md:pb-3"
          >
            <div className="px-5 pb-4 pt-3">
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/25 md:hidden" />
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-violet-200/20 bg-gradient-to-br from-violet-400/25 to-fuchsia-400/10 text-violet-100 shadow-inner">
                  <Eye className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 id="story-viewers-title" className="truncate text-sm font-bold text-white">İzleyenler</h2>
                    <span className="rounded-full border border-white/10 bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-white/80">
                      {viewers.length}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-white/45">Hikâyeni görüntüleyen hesaplar</p>
                </div>
                <button
                  type="button"
                  onClick={() => { setShowViewers(false); setPaused(false); }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/65 transition hover:bg-white/15 hover:text-white"
                  aria-label="İzleyenler panelini kapat"
                >
                  <X className="h-4 w-4" />
              </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-2">
              {viewersLoading ? (
                <div className="space-y-2.5" aria-label="İzleyenler yükleniyor">
                  {Array.from({ length: 4 }, (_, index) => (
                    <div key={index} className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.035] p-3">
                      <div className="h-11 w-11 animate-pulse rounded-full bg-white/10" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="h-3 w-2/5 animate-pulse rounded-full bg-white/10" />
                        <div className="h-2.5 w-1/3 animate-pulse rounded-full bg-white/[0.06]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : viewers.length === 0 ? (
                <div className="flex min-h-44 flex-col items-center justify-center rounded-3xl border border-dashed border-white/10 bg-white/[0.025] px-6 text-center">
                  <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-200/10 bg-violet-400/10 text-violet-200">
                    <Eye className="h-5 w-5" />
                  </span>
                  <p className="text-sm font-semibold text-white/85">İlk izlenmeyi bekliyor</p>
                  <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-white/45">Hikâyeni gören kişiler burada listelenecek.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {viewers.map((v: any) => {
                    const viewedAt = v.viewedAt ? new Date(v.viewedAt) : null;
                    const viewedLabel = viewedAt && Number.isFinite(viewedAt.getTime())
                      ? formatDistanceToNow(viewedAt, { locale: tr, addSuffix: true })
                      : null;

                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => { onClose(); setLocation(`/profile/${v.userId}`); }}
                        aria-label={`@${v.username} profilini aç`}
                        className="group flex w-full items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.035] p-3 text-left transition hover:border-violet-200/20 hover:bg-white/[0.075] active:scale-[0.99]"
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-300/70 via-fuchsia-300/60 to-cyan-200/70 p-[1.5px] shadow-[0_0_18px_rgba(167,139,250,0.14)]">
                          <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#171521] text-sm font-bold text-white">
                            {v.avatarUrl
                              ? <img src={v.avatarUrl} className="h-full w-full object-cover" alt="" />
                              : (v.displayName?.charAt(0) || v.username?.charAt(0) || "?").toUpperCase()}
                          </span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-white">{v.displayName || v.username || "Kullanıcı"}</span>
                          <span className="mt-0.5 block truncate text-[11px] text-white/45">@{v.username || "kullanıcı"}</span>
                          {viewedLabel && <span className="mt-1 block text-[10px] text-white/35">{viewedLabel} görüntüledi</span>}
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-white/25 transition group-hover:translate-x-0.5 group-hover:text-white/70" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* ── Pinned replies overlay — yalnızca aktif story için görünür ── */}
        {currentStory && activePinnedReplies.length > 0 && !showReplies && !showViewers && (
          <div className="absolute bottom-20 right-3 z-20 flex flex-col gap-2 items-end pointer-events-none">
            {activePinnedReplies.map((r: any) => (
              <div key={r.id} className="flex items-center gap-2 bg-black/60 backdrop-blur-sm rounded-2xl px-3 py-1.5 max-w-[190px]">
                <div className="w-6 h-6 rounded-full overflow-hidden flex-shrink-0 bg-white/20">
                  {r.avatar_url
                    ? <img src={r.avatar_url} className="w-full h-full object-cover" alt="" />
                    : <span className="w-full h-full flex items-center justify-center text-white text-[9px] font-bold">{r.display_name?.charAt(0)}</span>}
                </div>
                <div className={`flex-1 min-w-0 ${r.is_emoji ? "text-xl" : "text-white text-xs truncate"}`}>
                  {r.content}
                </div>
                <Pin className="w-3 h-3 text-amber-400 flex-shrink-0 fill-amber-400" />
              </div>
            ))}
          </div>
        )}

        {/* Replies panel (story owner) */}
        {isOwnStory && showReplies && (
          <section
            role="dialog"
            aria-labelledby="story-replies-title"
            aria-busy={repliesLoading}
            className="absolute inset-x-0 bottom-0 z-40 flex max-h-[76dvh] flex-col overflow-hidden rounded-t-[28px] border border-white/10 border-b-0 bg-[linear-gradient(180deg,rgba(26,21,40,0.98),rgba(8,9,16,0.99))] pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-24px_70px_rgba(0,0,0,0.55)] backdrop-blur-2xl md:inset-y-0 md:inset-x-auto md:right-0 md:max-h-none md:w-[min(340px,88%)] md:rounded-l-[28px] md:rounded-r-none md:border-b md:border-r-0 md:pb-3"
          >
            <div className="px-5 pb-4 pt-3">
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/25 md:hidden" />
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-fuchsia-200/20 bg-gradient-to-br from-fuchsia-400/25 to-violet-400/10 text-fuchsia-100 shadow-inner">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 id="story-replies-title" className="truncate text-sm font-bold text-white">Hikâye yanıtları</h2>
                    <span className="rounded-full border border-white/10 bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-white/80">
                      {replies.length}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-white/45">Hikâyene gelen mesajlar</p>
                </div>
                <button
                  type="button"
                  onClick={() => { setShowReplies(false); setPaused(false); }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/65 transition hover:bg-white/15 hover:text-white"
                  aria-label="Yanıtlar panelini kapat"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-2">
              {repliesLoading ? (
                <div className="space-y-2.5" aria-label="Yanıtlar yükleniyor">
                  {Array.from({ length: 3 }, (_, index) => (
                    <div key={index} className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.035] p-3">
                      <div className="h-10 w-10 animate-pulse rounded-full bg-white/10" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="h-3 w-2/5 animate-pulse rounded-full bg-white/10" />
                        <div className="h-8 w-4/5 animate-pulse rounded-2xl bg-white/[0.06]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : replies.length === 0 ? (
                <div className="flex min-h-44 flex-col items-center justify-center rounded-3xl border border-dashed border-white/10 bg-white/[0.025] px-6 text-center">
                  <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-fuchsia-200/10 bg-fuchsia-400/10 text-fuchsia-200">
                    <MessageCircle className="h-5 w-5" />
                  </span>
                  <p className="text-sm font-semibold text-white/85">Henüz yanıt yok</p>
                  <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-white/45">Hikâyene gelen yanıtlar burada görünecek.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {replies.map((r: any) => {
                    const repliedAt = r.created_at ? new Date(r.created_at) : null;
                    const repliedLabel = repliedAt && Number.isFinite(repliedAt.getTime())
                      ? formatDistanceToNow(repliedAt, { locale: tr, addSuffix: true })
                      : null;

                    return (
                      <article key={r.id} className="flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.035] p-3 transition hover:border-white/10 hover:bg-white/[0.055]">
                        <button
                          type="button"
                          onClick={() => { onClose(); setLocation(`/profile/${r.user_id}`); }}
                          className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-fuchsia-300/60 to-violet-300/60 p-[1.5px]"
                          aria-label={`@${r.username} profilini aç`}
                        >
                          <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#171521] text-xs font-bold text-white">
                            {r.avatar_url
                              ? <img src={r.avatar_url} className="h-full w-full object-cover" alt="" />
                              : (r.display_name?.charAt(0) || r.username?.charAt(0) || "?").toUpperCase()}
                          </span>
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="mb-2 flex min-w-0 items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-white/90">{r.display_name || r.username || "Kullanıcı"}</p>
                              <p className="truncate text-[10px] text-white/40">@{r.username || "kullanıcı"}</p>
                            </div>
                            {repliedLabel && <span className="shrink-0 text-[10px] text-white/35">{repliedLabel}</span>}
                          </div>
                          <div className="flex items-end gap-2">
                            <div className={`min-w-0 flex-1 break-words ${
                              r.is_emoji
                                ? "px-1 text-3xl leading-tight"
                                : "rounded-2xl rounded-tl-md border border-white/[0.06] bg-white/[0.07] px-3 py-2 text-[13px] leading-relaxed text-white/90"
                            }`}>
                              {r.content}
                            </div>
                            <button
                              type="button"
                              onClick={() => togglePin(r.id)}
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition ${
                                r.pinned
                                  ? "border-amber-300/20 bg-amber-300/10 text-amber-200"
                                  : "border-white/[0.06] bg-white/[0.04] text-white/35 hover:bg-white/10 hover:text-white/80"
                              }`}
                              title={r.pinned ? "Sabitlemeden kaldır" : "Öne çıkart"}
                              aria-label={r.pinned ? "Yanıt sabitlemesini kaldır" : "Yanıtı öne çıkart"}
                            >
                              <Pin className={`h-3.5 w-3.5 ${r.pinned ? "fill-amber-200" : ""}`} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Arrow hints on desktop */}
        {groupIdx > 0 && (
          <button
            onClick={goPrev}
            className="absolute left-[-48px] top-1/2 -translate-y-1/2 w-10 h-10 hidden md:flex items-center justify-center text-white bg-white/20 rounded-full hover:bg-white/30 transition-colors z-20"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}
        {groupIdx < groups.length - 1 && (
          <button
            onClick={goNext}
            className="absolute right-[-48px] top-1/2 -translate-y-1/2 w-10 h-10 hidden md:flex items-center justify-center text-white bg-white/20 rounded-full hover:bg-white/30 transition-colors z-20"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
