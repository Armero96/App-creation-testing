// Preset bundles. Each provider lists its main site plus the domains it uses
// for video, images and short links, so a block can't be dodged by following a
// search result, a short link or an embed.

export const PRESET_GROUPS = [
  {
    id: 'video',
    name: 'Video',
    providers: [
      { id: 'youtube', name: 'YouTube', domains: ['youtube.com', 'youtu.be', 'youtube-nocookie.com', 'youtubekids.com', 'googlevideo.com', 'ytimg.com', 'youtubei.googleapis.com'] },
      { id: 'twitch', name: 'Twitch', domains: ['twitch.tv', 'ttvnw.net', 'jtvnw.net', 'twitchcdn.net'] },
      { id: 'kick', name: 'Kick', domains: ['kick.com'] },
      { id: 'netflix', name: 'Netflix', domains: ['netflix.com', 'nflxvideo.net', 'nflximg.net', 'nflxext.com', 'nflxso.net'] },
      { id: 'primevideo', name: 'Prime Video', domains: ['primevideo.com'] },
      { id: 'disneyplus', name: 'Disney+', domains: ['disneyplus.com', 'disney-plus.net', 'dssott.com', 'bamgrid.com'] },
      { id: 'max', name: 'Max', domains: ['max.com', 'hbomax.com'] },
      { id: 'hulu', name: 'Hulu', domains: ['hulu.com', 'hulustream.com'] },
      { id: 'vimeo', name: 'Vimeo', domains: ['vimeo.com', 'vimeocdn.com'] },
      { id: 'dailymotion', name: 'Dailymotion', domains: ['dailymotion.com', 'dmcdn.net', 'dai.ly'] },
    ],
  },
  {
    id: 'social',
    name: 'Social media',
    providers: [
      { id: 'facebook', name: 'Facebook', domains: ['facebook.com', 'fb.com', 'fb.watch', 'fbcdn.net', 'facebook.net', 'messenger.com'] },
      { id: 'instagram', name: 'Instagram', domains: ['instagram.com', 'cdninstagram.com', 'ig.me'] },
      { id: 'x', name: 'X / Twitter', domains: ['x.com', 'twitter.com', 'twimg.com', 't.co'] },
      { id: 'tiktok', name: 'TikTok', domains: ['tiktok.com', 'tiktokcdn.com', 'tiktokcdn-us.com', 'tiktokv.com'] },
      { id: 'reddit', name: 'Reddit', domains: ['reddit.com', 'redd.it', 'redditmedia.com', 'redditstatic.com'] },
      { id: 'linkedin', name: 'LinkedIn', domains: ['linkedin.com', 'licdn.com', 'lnkd.in'] },
      { id: 'threads', name: 'Threads', domains: ['threads.net', 'threads.com'] },
      { id: 'bluesky', name: 'Bluesky', domains: ['bsky.app', 'bsky.social'] },
      { id: 'pinterest', name: 'Pinterest', domains: ['pinterest.com', 'pinimg.com', 'pin.it'] },
      { id: 'snapchat', name: 'Snapchat', domains: ['snapchat.com'] },
      { id: 'tumblr', name: 'Tumblr', domains: ['tumblr.com'] },
    ],
  },
  {
    id: 'news',
    name: 'News',
    providers: [
      { id: 'googlenews', name: 'Google News', domains: ['news.google.com'] },
      { id: 'yahoonews', name: 'Yahoo News', domains: ['news.yahoo.com'] },
      { id: 'bbc', name: 'BBC', domains: ['bbc.com', 'bbc.co.uk'] },
      { id: 'cnn', name: 'CNN', domains: ['cnn.com'] },
      { id: 'nytimes', name: 'The New York Times', domains: ['nytimes.com', 'nyt.com'] },
      { id: 'guardian', name: 'The Guardian', domains: ['theguardian.com'] },
      { id: 'washingtonpost', name: 'The Washington Post', domains: ['washingtonpost.com'] },
      { id: 'foxnews', name: 'Fox News', domains: ['foxnews.com'] },
      { id: 'nbcnews', name: 'NBC News', domains: ['nbcnews.com'] },
      { id: 'reuters', name: 'Reuters', domains: ['reuters.com'] },
      { id: 'apnews', name: 'AP News', domains: ['apnews.com'] },
      { id: 'bloomberg', name: 'Bloomberg', domains: ['bloomberg.com'] },
      { id: 'aljazeera', name: 'Al Jazeera', domains: ['aljazeera.com'] },
      { id: 'hackernews', name: 'Hacker News', domains: ['news.ycombinator.com'] },
    ],
  },
];

export const PROVIDERS_BY_ID = new Map(
  PRESET_GROUPS.flatMap((group) => group.providers.map((p) => [p.id, p])),
);

export function providerDomains(ids) {
  return ids.flatMap((id) => PROVIDERS_BY_ID.get(id)?.domains ?? []);
}

/** Finds the provider whose domain list contains `domain` (for friendly names). */
export function providerForDomain(domain) {
  for (const provider of PROVIDERS_BY_ID.values()) {
    if (provider.domains.includes(domain)) return provider;
  }
  return null;
}
