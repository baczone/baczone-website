// =====================================================================
// video.js — تشغيل لينك الفيديو جوه الصفحة نفسها
//
// يوتيوب وفيميو وجوجل درايف بيتحوّلوا لـ iframe، وملفات mp4/webm لـ <video>،
// وأي لينك تاني بيفضل لينك يفتح في تاب جديد.
// =====================================================================

export function videoEmbed(url) {
  const value = String(url || "").trim();
  if (!value) return null;

  const youtube = value.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i);
  if (youtube) {
    return { kind: "iframe", src: "https://www.youtube.com/embed/" + youtube[1] + "?rel=0", label: "YouTube" };
  }

  const playlist = value.match(/[?&]list=([A-Za-z0-9_-]+)/i);
  if (/youtube\.com\/playlist/i.test(value) && playlist) {
    return { kind: "iframe", src: "https://www.youtube.com/embed/videoseries?list=" + playlist[1], label: "YouTube playlist" };
  }

  const vimeo = value.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeo) {
    return { kind: "iframe", src: "https://player.vimeo.com/video/" + vimeo[1], label: "Vimeo" };
  }

  const drive = value.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([A-Za-z0-9_-]{10,})/i);
  if (drive) {
    return { kind: "iframe", src: "https://drive.google.com/file/d/" + drive[1] + "/preview", label: "Google Drive" };
  }

  if (/\.(mp4|m4v|webm|ogg|ogv)(\?|#|$)/i.test(value)) {
    return { kind: "video", src: value, label: "Video" };
  }

  return { kind: "link", src: value, label: "Video" };
}
