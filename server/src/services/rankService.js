export function computeRankScore(ad, pkg) {
  const weight = pkg?.weight ?? 1;
  const featuredBoost = ad.isFeatured ? 50 : 0;
  const adminBoost = ad.rankBoost || 0;
  const freshnessBoost = ad.publishAt
    ? Math.max(0, 20 - Math.floor((Date.now() - new Date(ad.publishAt).getTime()) / 86400000))
    : 0;

  return weight * 10 + featuredBoost + adminBoost + freshnessBoost;
}
