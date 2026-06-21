const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
const ALLOWED_DOMAINS = [
  'raw.githubusercontent.com',
  'githubusercontent.com',
  'images.unsplash.com',
  'res.cloudinary.com',
  'i.imgur.com',
];

function extractYouTubeId(url) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.slice(1).split('/')[0];
    }
    if (parsed.hostname.includes('youtube.com')) {
      return parsed.searchParams.get('v') || parsed.pathname.split('/').pop();
    }
  } catch {
    return null;
  }
  return null;
}

function isGitHubRaw(url) {
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname === 'raw.githubusercontent.com' ||
      (parsed.hostname.includes('github.com') && parsed.pathname.includes('/raw/'))
    );
  } catch {
    return false;
  }
}

function hasAllowedExtension(pathname) {
  const lower = pathname.toLowerCase();
  return ALLOWED_IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function normalizeMediaUrl(originalUrl) {
  const trimmed = (originalUrl || '').trim();
  if (!trimmed) {
    return {
      sourceType: 'image',
      originalUrl: trimmed,
      thumbnailUrl: null,
      validationStatus: 'invalid',
    };
  }

  const youtubeId = extractYouTubeId(trimmed);
  if (youtubeId) {
    return {
      sourceType: 'youtube',
      originalUrl: trimmed,
      thumbnailUrl: `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`,
      validationStatus: 'valid',
    };
  }

  if (isGitHubRaw(trimmed)) {
    return {
      sourceType: 'github_raw',
      originalUrl: trimmed,
      thumbnailUrl: trimmed,
      validationStatus: 'valid',
    };
  }

  try {
    const parsed = new URL(trimmed);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return {
        sourceType: 'image',
        originalUrl: trimmed,
        thumbnailUrl: null,
        validationStatus: 'invalid',
      };
    }

    const domainAllowed =
      ALLOWED_DOMAINS.some((d) => parsed.hostname === d || parsed.hostname.endsWith(`.${d}`)) ||
      hasAllowedExtension(parsed.pathname);

    if (!domainAllowed && !hasAllowedExtension(parsed.pathname)) {
      return {
        sourceType: 'cdn',
        originalUrl: trimmed,
        thumbnailUrl: trimmed,
        validationStatus: 'pending',
      };
    }

    return {
      sourceType: parsed.hostname.includes('cloudinary') ? 'cdn' : 'image',
      originalUrl: trimmed,
      thumbnailUrl: trimmed,
      validationStatus: 'valid',
    };
  } catch {
    return {
      sourceType: 'image',
      originalUrl: trimmed,
      thumbnailUrl: null,
      validationStatus: 'invalid',
    };
  }
}

export const PLACEHOLDER_THUMBNAIL =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23e2e8f0" width="400" height="300"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%2394a3b8" font-family="sans-serif"%3ENo preview%3C/text%3E%3C/svg%3E';
